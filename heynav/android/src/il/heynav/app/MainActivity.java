package il.heynav.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.util.Locale;

/**
 * HeyNav for Android: the live site (always up to date, nothing heavy inside the app) in a
 * WebView, plus what a browser tab can't do well in a car: the phone's own voice for directions,
 * the screen kept on, location permission, and Back that closes the open panel first.
 */
public class MainActivity extends Activity {
    static final String SITE = "https://heynav.ors2008.workers.dev/";
    static final String HOST = "heynav.ors2008.workers.dev";

    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ttsReady;
    private int utterance;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setGeolocationEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                cb.invoke(origin, origin != null && origin.contains(HOST), false);
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (HOST.equals(u.getHost())) return false;
                // phone numbers, business websites and the like open outside the app
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame()) showOffline();
            }
        });
        web.addJavascriptInterface(new Bridge(), "HNAndroid");
        tts = new TextToSpeech(this, status -> ttsReady = status == TextToSpeech.SUCCESS);

        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[] { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, 1);
        }
        if (state != null) web.restoreState(state); else web.loadUrl(SITE);
    }

    /** No internet when opening: say so in the phone's language, with a button to try again. */
    private void showOffline() {
        boolean he = !"en".equals(Locale.getDefault().getLanguage());
        String html = "<html dir='" + (he ? "rtl" : "ltr") + "'><meta name='viewport' content='width=device-width,initial-scale=1'>"
            + "<body style='margin:0;display:grid;place-items:center;height:100vh;background:#f3f1ec;color:#22302c;font:18px sans-serif;text-align:center'>"
            + "<div><div style='font-size:46px'>📡</div><p>" + (he ? "אין חיבור לאינטרנט" : "No internet connection") + "</p>"
            + "<button onclick=\"location.href='" + SITE + "'\" style='font:inherit;padding:14px 28px;border:0;border-radius:16px;background:#2e8b7e;color:#fff'>"
            + (he ? "נסה שוב" : "Try again") + "</button></div></body></html>";
        web.loadDataWithBaseURL(SITE, html, "text/html", "utf-8", SITE);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        // the page asked for the location before it was allowed: start it again now that it is
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) web.reload();
    }

    @Override
    public void onBackPressed() {
        // an open panel (settings, report, place card…) closes first; otherwise leave the app
        web.evaluateJavascript("window.__hnBack?__hnBack():false", v -> {
            if (!"true".equals(v)) super.onBackPressed();
        });
    }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        super.onDestroy();
    }

    /** What the page calls on the phone: speak a direction, stop speaking. */
    class Bridge {
        @JavascriptInterface
        public void say(String text, String lang) {
            if (!ttsReady || text == null) return;
            Locale l = "he".equals(lang) ? new Locale("he", "IL") : Locale.US;
            if (tts.isLanguageAvailable(l) >= TextToSpeech.LANG_AVAILABLE) tts.setLanguage(l);
            tts.speak(text, TextToSpeech.QUEUE_ADD, null, "hn" + (utterance++));
        }

        @JavascriptInterface
        public void stop() {
            if (tts != null) tts.stop();
        }
    }
}
