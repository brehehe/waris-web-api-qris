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
import java.io.InputStreamReader
import java.io.OutputStream
import java.net.HttpURLConnection
import java.net.URL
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
    }

    private val executor = Executors.newSingleThreadExecutor()
    private val mainHandler = Handler(Looper.getMainLooper())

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

        if (!isFinancialNotification(packageName, fullNotification)) return

        Log.d(TAG, "Captured financial notification from $packageName: $fullNotification")
        val timestamp = sbn.postTime

        executor.execute {
            postNotificationToServer(packageName, fullNotification, timestamp)
        }
    }

    private fun isFinancialNotification(packageName: String, text: String): Boolean {
        val pkg = packageName.lowercase()
        val lower = text.lowercase()

        val supportedPackages = listOf(
            "shopee", "gobiz", "gojek", "dana", "ovo", "bca", "bri",
            "mandiri", "bni", "seabank", "bsm", "bsi", "cimb", "jago",
            "permata", "jenius", "linkaja", "astrapay"
        )

        if (supportedPackages.any { pkg.contains(it) }) {
            return lower.contains("rp") ||
                lower.contains("idr") ||
                lower.contains("pembayaran") ||
                lower.contains("transfer") ||
                lower.contains("qris") ||
                lower.contains("diterima") ||
                lower.contains("masuk") ||
                lower.contains("berhasil")
        }

        val financialKeywords = listOf(
            "rp", "idr", "pembayaran qris", "uang masuk", "transfer masuk",
            "dana masuk", "terima pembayaran", "berhasil diterima"
        )
        return financialKeywords.any { lower.contains(it) }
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
