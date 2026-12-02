package id.waris.waris_companion

import android.app.Notification
import android.content.Context
import android.os.Handler
import android.os.Looper
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import io.flutter.plugin.common.EventChannel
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
    }

    private val executor = Executors.newSingleThreadExecutor()
    private val mainHandler = Handler(Looper.getMainLooper())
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
            postNotificationToServer(packageName, fullNotification, timestamp)
        }
    }

    private fun isIncomingPaymentNotification(packageName: String, text: String): Boolean {
        val pkg = packageName.lowercase()
        val lower = text.lowercase()

        // 1. Strict whitelist: ONLY official bank, e-wallet & merchant apps
        val isAllowedApp = allowedPackagePrefixes.any { pkg.startsWith(it) || pkg.contains(it) }
        if (!isAllowedApp) return false

        // 2. Reject promos, OTPs, outgoing transfers, and reminders
        if (excludedKeywords.any { lower.contains(it) }) return false

        // 3. Must contain a valid Rupiah/IDR amount
        if (!amountRegex.containsMatchIn(lower)) return false

        // 4. Must indicate incoming payment / credit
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

        val endpoint = "$baseUrl/api/v1/listener/notify"
        var conn: HttpURLConnection? = null

        try {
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

            Log.d(TAG, "Server response ($responseCode): $responseBody")

            val eventMap = hashMapOf<String, Any?>(
                "package_name" to packageName,
                "raw_text" to rawText,
                "timestamp" to timestamp,
                "http_status" to responseCode,
                "response" to responseBody
            )

            mainHandler.post {
                eventSink?.success(eventMap)
            }
        } catch (e: Exception) {
            Log.e(TAG, "Gagal mengirim notifikasi ke $endpoint: ${e.message}", e)
        } finally {
            conn?.disconnect()
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        executor.shutdown()
    }
}
