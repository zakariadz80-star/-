import fs from 'node:fs';
import path from 'node:path';

const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
if (!fs.existsSync(manifestPath)) {
  throw new Error(`Missing AndroidManifest.xml at ${manifestPath}`);
}

let xml = fs.readFileSync(manifestPath, 'utf8');

if (!xml.includes('android.permission.INTERNET')) {
  xml = xml.replace(
    '<application',
    '<uses-permission android:name="android.permission.INTERNET" />\n    <application'
  );
}

if (!xml.includes('android:screenOrientation')) {
  xml = xml.replace(
    /<activity(?=\s)/,
    '<activity\n            android:screenOrientation="sensorLandscape"\n            android:hardwareAccelerated="true"'
  );
} else if (!xml.includes('android:hardwareAccelerated')) {
  xml = xml.replace(
    /<activity(?=\s)/,
    '<activity\n            android:hardwareAccelerated="true"'
  );
}

fs.writeFileSync(manifestPath, xml, 'utf8');

const mainActPath = path.resolve(
  'android/app/src/main/java/com/qafzatalabtal/game/MainActivity.java'
);
fs.mkdirSync(path.dirname(mainActPath), { recursive: true });

const javaCode = `package com.qafzatalabtal.game;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        enableImmersiveMode();
        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            WebSettings settings = webView.getSettings();
            settings.setDomStorageEnabled(true);
            settings.setJavaScriptEnabled(true);
            settings.setMediaPlaybackRequiresUserGesture(false);
            webView.addJavascriptInterface(new LandscapeBridge(), "AndroidInterface");
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) enableImmersiveMode();
    }

    private void enableImmersiveMode() {
        View decor = getWindow().getDecorView();
        decor.setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_FULLSCREEN
        );
    }

    public class LandscapeBridge {
        @JavascriptInterface
        public void lockLandscape() {
            runOnUiThread(() -> setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE));
        }
    }
}
`;

fs.writeFileSync(mainActPath, javaCode, 'utf8');

// Verify outputs strictly
const finalXml = fs.readFileSync(manifestPath, 'utf8');
if (
  !finalXml.includes('android.permission.INTERNET') ||
  !finalXml.includes('sensorLandscape') ||
  !finalXml.includes('hardwareAccelerated')
) {
  throw new Error('AndroidManifest.xml verification failed.');
}
if (!fs.existsSync(mainActPath)) {
  throw new Error(`MainActivity.java was not created at ${mainActPath}`);
}

console.log('Configured & verified AndroidManifest.xml and MainActivity.java for com.qafzatalabtal.game (16:9 landscape, WebGL, audio, storage).');
