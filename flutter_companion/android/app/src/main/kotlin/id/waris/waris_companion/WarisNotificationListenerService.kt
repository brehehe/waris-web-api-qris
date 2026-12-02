package id.waris.waris_companion

import android.app.Notification
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import io.flutter.plugin.common.EventChannel
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.OutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors

class WarisNotificationListenerService : NotificationListenerService() {

    companion object {
        private const val TAG = "WARIS_FlutterListener"
        const val PREFS_NAME = "WARIS_LISTENER_PREFS"
        const val KEY_DEVICE_TOKEN = "device_token"
        const val KEY_SERVER_URL = "server_url"
        const val KEY_IS_ENABLED = "listener_enabled"
        const val KEY_PENDING_QUEUE = "pending_notification_queue"
        private const val MAX_QUEUE_SIZE = 50

        private val queueLock = Any()

        @Volatile
        var eventSink: EventChannel.EventSink? = null

        private val amountRegex = Regex("""(?:rp|idr)\.?\s*[0-9]+(?:[.,][0-9]{1,3})*""")

        private val allowedPackagePrefixes = listOf(
            // Shopee Partner & ShopeePay
            "com.shopee.sz.partner",
            "com.shopee.partner",
            "com.shopeepay",
            "com.shopee.id",
            // GoBiz & GoPay Merchant
            "com.gojek.gobiz",
            "com.gopay.merchant",
            // DANA & DANA Bisnis
            "id.dana",
            // OVO & OVO Merchant
            "ovo.id",
            "com.ovo.merchant",
            // BCA & Merchant BCA
            "com.bca",
            "id.co.bca",
            // Mandiri Livin' & Livin' Merchant
            "com.bankmandiri",
            "id.co.bankmandiri",
            // BRI, BRImo & BRImerchant
            "id.co.bri",
            "bri.delivery",
            // BNI & Wondr
            "src.com.bni",
            "id.co.bni",
            "com.bni",
            // Bank Digital & Syariah lainnya
            "id.co.seabank",
            "com.bsm.activity2",
            "id.co.bankbsi",
            "com.jago.digitalBanking",
            "id.co.cimbniaga",
            "net.myinfosys.PermataMobileX",
            "com.btpn.dc",
            "com.telkom.mwallet",
            "com.astrapay"
        )

        private val incomingKeywords = listOf(
            "diterima",
            "uang masuk",
            "transfer masuk",
            "dana masuk",
            "pembayaran qris",
            "terima pembayaran",
            "menerima pembayaran",
            "saldo bertambah",
            "transaksi masuk",
            "kredit",
            "telah masuk",
            "berhasil masuk"
        )

        private val excludedKeywords = listOf(
            "otp",
            "kode verifikasi",
            "jangan berikan",
            "promo",
            "diskon",
            "cashback",
            "voucher",
            "gratis",
            "klik di sini",
            "klik disini",
            "tagihan",
            "jatuh tempo",
            "transfer ke ",
            "berhasil transfer ke",
            "pembayaran ke ",
            "kirim uang ke",
            "topup berhasil",
            "isi saldo berhasil"
        )

        fun getPendingQueueCount(context: Context): Int {
            synchronized(queueLock) {
                val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                val raw = prefs.getString(KEY_PENDING_QUEUE, "[]") ?: "[]"
                return try {
                    JSONArray(raw).length()
                } catch (_: Exception) {
                    0
                }
            }
        }

        private fun enqueuePending(context: Context, packageName: String, rawText: String, timestamp: Long) {
            synchronized(queueLock) {
                val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                val raw = prefs.getString(KEY_PENDING_QUEUE, "[]") ?: "[]"
                val arr = try {
                    JSONArray(raw)
                } catch (_: Exception) {
                    JSONArray()
                }

                // Cap queue size by dropping oldest if full
                while (arr.length() >= MAX_QUEUE_SIZE) {
                    arr.remove(0)
                }

                val item = JSONObject().apply {
                    put("package_name", packageName)
                    put("raw_notification_text", rawText)
                    put("notification_timestamp", timestamp)
                }
                arr.put(item)
                prefs.edit().putString(KEY_PENDING_QUEUE, arr.toString()).apply()
                Log.w(TAG, "Notifikasi disimpan ke offline queue (total: ${arr.length()})")
            }
        }

        fun flushPendingQueue(context: Context): Int {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val token = prefs.getString(KEY_DEVICE_TOKEN, null)
            val baseUrl = prefs.getString(KEY_SERVER_URL, "https://webapiqris.biz.id")?.trimEnd('/')

            if (token.isNullOrEmpty() || baseUrl.isNullOrEmpty()) return 0

            val snapshot: List<JSONObject>
            synchronized(queueLock) {
                val raw = prefs.getString(KEY_PENDING_QUEUE, "[]") ?: "[]"
                val arr = try {
                    JSONArray(raw)
                } catch (_: Exception) {
                    JSONArray()
                }
                if (arr.length() == 0) return 0
                snapshot = (0 until arr.length()).mapNotNull { arr.optJSONObject(it) }
            }

            var flushedCount = 0
            val remaining = JSONArray()
            var networkFailed = false

            for (item in snapshot) {
                if (networkFailed) {
                    remaining.put(item)
                    continue
                }

                val pkg = item.optString("package_name")
                val txt = item.optString("raw_notification_text")
                val ts = item.optLong("notification_timestamp", System.currentTimeMillis())

                val (code, body) = sendHttpNotify(baseUrl, token, pkg, txt, ts)
                if (code in 200..299) {
                    flushedCount++
                    emitEvent(pkg, txt, ts, code, body)
                } else if (code in 400..499) {
                    // Client/validation error (e.g. unparsed amount) - drop from queue
                    Log.w(TAG, "Drop item offline queue karena HTTP $code: $body")
                } else {
                    // Network (-1) or 5xx: keep this and subsequent items
                    networkFailed = true
                    remaining.put(item)
                }
            }

            synchronized(queueLock) {
                prefs.edit().putString(KEY_PENDING_QUEUE, remaining.toString()).apply()
            }

            return flushedCount
        }

        private fun sendHttpNotify(
            baseUrl: String,
            token: String,
            packageName: String,
            rawText: String,
            timestamp: Long
        ): Pair<Int, String> {
            val endpoint = "$baseUrl/api/v1/listener/notify"
            var conn: HttpURLConnection? = null
            return try {
                val url = URL(endpoint)
                conn = (url.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    setRequestProperty("Content-Type", "application/json")
                    setRequestProperty("Accept", "application/json")
                    setRequestProperty("X-DEVICE-TOKEN", token)
                    doOutput = true
                    connectTimeout = 10000
                    readTimeout = 10000
                }

                val payload = JSONObject().apply {
                    put("package_name", packageName)
                    put("raw_notification_text", rawText)
                    put("notification_timestamp", timestamp)
                }

                conn.outputStream.use { os: OutputStream ->
                    os.write(payload.toString().toByteArray(Charsets.UTF_8))
                    os.flush()
                }

                val responseCode = conn.responseCode
                val stream = if (responseCode in 200..299) conn.inputStream else conn.errorStream
                val responseBody = stream?.bufferedReader()?.use(BufferedReader::readText) ?: ""
                Pair(responseCode, responseBody)
            } catch (e: Exception) {
                Log.e(TAG, "Gagal mengirim notifikasi ke $endpoint: ${e.message}")
                Pair(-1, e.message ?: "Network error")
            } finally {
                conn?.disconnect()
            }
        }

        private fun emitEvent(
            packageName: String,
            rawText: String,
            timestamp: Long,
            responseCode: Int,
            responseBody: String
        ) {
            val eventMap = hashMapOf<String, Any?>(
                "package_name" to packageName,
                "raw_text" to rawText,
                "timestamp" to timestamp,
                "http_status" to responseCode,
                "response" to responseBody
            )
            Handler(Looper.getMainLooper()).post {
                eventSink?.success(eventMap)
            }
        }
    }

    private val executor = Executors.newSingleThreadExecutor()
    private val recentHashes = ConcurrentHashMap<String, Long>()

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        if (sbn == null || sbn.notification == null) return

        val packageName = sbn.packageName ?: return
        if (packageName == applicationContext.packageName) return

        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        if (!prefs.getBoolean(KEY_IS_ENABLED, true)) return

        val extras = sbn.notification.extras ?: return
        val title = extras.getString(Notification.EXTRA_TITLE, "") ?: ""
        val textSeq = extras.getCharSequence(Notification.EXTRA_TEXT)
        val bigTextSeq = extras.getCharSequence(Notification.EXTRA_BIG_TEXT)

        val bodyText = (bigTextSeq ?: textSeq ?: "").toString()
        val fullNotification = "$title $bodyText".trim()
        if (fullNotification.isEmpty()) return

        if (!isIncomingPaymentNotification(packageName, fullNotification)) return

        // Deduplicate identical notifications within 10 seconds
        val now = System.currentTimeMillis()
        val hashKey = "$packageName|$fullNotification"
        val prevTime = recentHashes[hashKey]
        if (prevTime != null && (now - prevTime) < 10_000L) {
            return
        }
        recentHashes[hashKey] = now
        if (recentHashes.size > 100) {
            recentHashes.entries.removeIf { (now - it.value) > 30_000L }
        }

        Log.d(TAG, "Captured incoming payment notification from $packageName: $fullNotification")
        val timestamp = sbn.postTime

        executor.execute {
            flushPendingQueue(applicationContext)
            postNotificationToServer(packageName, fullNotification, timestamp)
        }
    }

    private fun isIncomingPaymentNotification(packageName: String, text: String): Boolean {
        val pkg = packageName.lowercase()
        val lower = text.lowercase()

        val isAllowedApp = allowedPackagePrefixes.any { pkg.startsWith(it) || pkg.contains(it) }
        if (!isAllowedApp) return false

        if (excludedKeywords.any { lower.contains(it) }) return false

        if (!amountRegex.containsMatchIn(lower)) return false

        return incomingKeywords.any { lower.contains(it) }
    }

    private fun postNotificationToServer(packageName: String, rawText: String, timestamp: Long) {
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val token = prefs.getString(KEY_DEVICE_TOKEN, null)
        val baseUrl = prefs.getString(KEY_SERVER_URL, "https://webapiqris.biz.id")?.trimEnd('/') ?: return

        if (token.isNullOrEmpty()) {
            Log.w(TAG, "Device token belum diatur, notifikasi diabaikan.")
            return
        }

        val (responseCode, responseBody) = sendHttpNotify(baseUrl, token, packageName, rawText, timestamp)
        Log.d(TAG, "Server response ($responseCode): $responseBody")

        if (responseCode in 200..299) {
            emitEvent(packageName, rawText, timestamp, responseCode, responseBody)
        } else if (responseCode == -1 || responseCode >= 500) {
            enqueuePending(applicationContext, packageName, rawText, timestamp)
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        executor.shutdown()
    }
}
