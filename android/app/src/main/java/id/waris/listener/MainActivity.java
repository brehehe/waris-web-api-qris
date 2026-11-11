package id.waris.listener;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new WarisBridge(), "WarisNative");
        }
    }

    public class WarisBridge {
        @JavascriptInterface
        public void saveToken(String token) {
            getSharedPreferences("WARIS_PREFS", MODE_PRIVATE)
                .edit()
                .putString("device_token", token)
                .apply();
        }

        @JavascriptInterface
        public void saveServerUrl(String serverUrl) {
            getSharedPreferences("WARIS_PREFS", MODE_PRIVATE)
                .edit()
                .putString("server_url", serverUrl)
                .apply();
        }

        @JavascriptInterface
        public void openNotificationSettings() {
            startActivity(new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS"));
        }
    }
}
