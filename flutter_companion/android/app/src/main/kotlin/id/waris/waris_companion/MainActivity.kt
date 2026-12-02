package id.waris.waris_companion

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.EventChannel
import io.flutter.plugin.common.MethodChannel
import java.util.concurrent.Executors

class MainActivity : FlutterActivity() {
    private val methodChannelName = "id.waris.waris_companion/listener"
    private val eventChannelName = "id.waris.waris_companion/events"

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)

        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, methodChannelName)
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "isNotificationPermissionGranted" -> {
                        result.success(isNotificationServiceEnabled())
                    }
                    "openNotificationSettings" -> {
                        val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).apply {
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        startActivity(intent)
                        result.success(true)
                    }
                    "openAppDetailsSettings" -> {
                        val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                            data = Uri.fromParts("package", packageName, null)
                            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        }
                        startActivity(intent)
                        result.success(true)
                    }
                    "saveCredentials" -> {
                        val serverUrl = call.argument<String>("server_url") ?: ""
                        val deviceToken = call.argument<String>("device_token") ?: ""
                        val enabled = call.argument<Boolean>("enabled") ?: true

                        val prefs = getSharedPreferences(
                            WarisNotificationListenerService.PREFS_NAME,
                            Context.MODE_PRIVATE
                        )
                        prefs.edit()
                            .putString(WarisNotificationListenerService.KEY_SERVER_URL, serverUrl)
                            .putString(WarisNotificationListenerService.KEY_DEVICE_TOKEN, deviceToken)
                            .putBoolean(WarisNotificationListenerService.KEY_IS_ENABLED, enabled)
                            .apply()

                        result.success(true)
                    }
                    "clearCredentials" -> {
                        val prefs = getSharedPreferences(
                            WarisNotificationListenerService.PREFS_NAME,
                            Context.MODE_PRIVATE
                        )
                        prefs.edit().clear().apply()
                        result.success(true)
                    }
                    "getPendingQueueCount" -> {
                        result.success(WarisNotificationListenerService.getPendingQueueCount(this))
                    }
                    "flushPendingQueue" -> {
                        Executors.newSingleThreadExecutor().execute {
                            val flushed = WarisNotificationListenerService.flushPendingQueue(applicationContext)
                            Handler(Looper.getMainLooper()).post {
                                result.success(flushed)
                            }
                        }
                    }
                    else -> result.notImplemented()
                }
            }

        EventChannel(flutterEngine.dartExecutor.binaryMessenger, eventChannelName)
            .setStreamHandler(object : EventChannel.StreamHandler {
                override fun onListen(arguments: Any?, events: EventChannel.EventSink?) {
                    WarisNotificationListenerService.eventSink = events
                }

                override fun onCancel(arguments: Any?) {
                    WarisNotificationListenerService.eventSink = null
                }
            })
    }

    private fun isNotificationServiceEnabled(): Boolean {
        val cn = ComponentName(this, WarisNotificationListenerService::class.java)
        val flat = Settings.Secure.getString(contentResolver, "enabled_notification_listeners")
        return flat != null && flat.contains(cn.flattenToString())
    }
}
