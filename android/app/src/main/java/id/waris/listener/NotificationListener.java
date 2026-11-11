package id.waris.listener;

import android.app.Notification;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.util.Log;

import org.json.JSONObject;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class NotificationListener extends NotificationListenerService {
    private static final String TAG = "WARIS_Listener";
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null || sbn.getNotification() == null) return;

        String packageName = sbn.getPackageName();
        if (packageName == null) return;

        // Skip WARIS self notifications
        if (packageName.equals("id.waris.listener")) return;

        Notification notification = sbn.getNotification();
        Bundle extras = notification.extras;
        if (extras == null) return;

        String title = extras.getString(Notification.EXTRA_TITLE, "");
        CharSequence textSeq = extras.getCharSequence(Notification.EXTRA_TEXT);
        CharSequence bigTextSeq = extras.getCharSequence(Notification.EXTRA_BIG_TEXT);

        String text = (bigTextSeq != null) ? bigTextSeq.toString() : (textSeq != null ? textSeq.toString() : "");
        String fullNotification = (title + " " + text).trim();

        if (fullNotification.isEmpty()) return;

        Log.d(TAG, "Notification from " + packageName + ": " + fullNotification);

        String lower = fullNotification.toLowerCase();
        boolean isFinancial = lower.contains("rp") ||
                              lower.contains("pembayaran") ||
                              lower.contains("uang masuk") ||
                              lower.contains("transfer masuk") ||
                              lower.contains("dana masuk") ||
                              lower.contains("qris") ||
                              lower.contains("diterima") ||
                              packageName.contains("shopee") ||
                              packageName.contains("bca") ||
                              packageName.contains("bri") ||
                              packageName.contains("mandiri") ||
                              packageName.contains("bni") ||
                              packageName.contains("dana") ||
                              packageName.contains("gojek") ||
                              packageName.contains("ovo");

        if (!isFinancial) return;

        executor.execute(() -> postNotificationToServer(packageName, fullNotification, System.currentTimeMillis()));
    }

    private void postNotificationToServer(String packageName, String rawText, long timestamp) {
        try {
            SharedPreferences prefs = getSharedPreferences("WARIS_PREFS", Context.MODE_PRIVATE);
            String token = prefs.getString("device_token", null);

            if (token == null || token.isEmpty()) {
                Log.w(TAG, "No device_token configured in SharedPreferences yet.");
                return;
            }

            String serverUrl = prefs.getString("server_url", "https://webapiqris.biz.id/api/v1/listener/notify");
            URL url = new URL(serverUrl);
            HttpURLConnection conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("POST");
            conn.setRequestProperty("Content-Type", "application/json");
            conn.setRequestProperty("Accept", "application/json");
            conn.setRequestProperty("X-DEVICE-TOKEN", token);
            conn.setDoOutput(true);
            conn.setConnectTimeout(8000);
            conn.setReadTimeout(8000);

            JSONObject payload = new JSONObject();
            payload.put("package_name", packageName);
            payload.put("raw_notification_text", rawText);
            payload.put("notification_timestamp", timestamp);

            byte[] input = payload.toString().getBytes("utf-8");
            try (OutputStream os = conn.getOutputStream()) {
                os.write(input, 0, input.length);
            }

            int code = conn.getResponseCode();
            Log.d(TAG, "Notification pushed to server, response code: " + code);
            conn.disconnect();
        } catch (Exception e) {
            Log.e(TAG, "Failed to push notification to server: " + e.getMessage());
        }
    }
}

