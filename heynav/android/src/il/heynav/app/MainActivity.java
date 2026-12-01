package il.heynav.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.location.LocationManager;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import org.json.JSONObject;
import java.util.ArrayList;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.graphics.Color;
import android.graphics.Insets;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;
import java.util.Scanner;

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
    static volatile MainActivity current;
    private boolean askedGps, wentToSettings;
    static final int LISTEN = 7;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);
        blackStatusBar(root);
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
        current = this;
        tts = new TextToSpeech(this, status -> ttsReady = status == TextToSpeech.SUCCESS);

        if (!hasLocation()) askLocation();
        if (state != null) web.restoreState(state); else web.loadUrl(SITE);
        checkUpdate();
    }

    /**
     * The row at the top with the phone's clock: black, with white icons. Up to Android 14 the bar
     * itself is painted; from Android 15 apps draw behind it, so the page starts just below it and
     * the black behind the page shows through.
     */
    @SuppressWarnings("deprecation")
    private void blackStatusBar(View root) {
        Window w = getWindow();
        w.setStatusBarColor(Color.BLACK);
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, ins) -> {
                Insets bar = ins.getInsets(WindowInsets.Type.statusBars() | WindowInsets.Type.displayCutout());
                v.setPadding(0, bar.top, 0, 0);
                return ins;
            });
        }
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = w.getInsetsController();
            if (c != null) c.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS);
        } else {
            View d = w.getDecorView();
            d.setSystemUiVisibility(d.getSystemUiVisibility() & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        }
    }

    /**
     * The site carries the latest app build (/api/app). A newer one: offer it once per version; the
     * phone's browser downloads it and Android installs it over this one (same signing key).
     */
    private void checkUpdate() {
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(SITE + "api/app").openConnection();
                c.setConnectTimeout(6000); c.setReadTimeout(8000);
                InputStream in = c.getInputStream();
                String body = new Scanner(in, "UTF-8").useDelimiter("\\A").next();
                in.close();
                JSONObject j = new JSONObject(body);
                long latest = j.optLong("code", 0);
                String url = j.optString("url", SITE + "app/HeyNav.apk");
                long mine = Build.VERSION.SDK_INT >= 28 ? getPackageManager().getPackageInfo(getPackageName(), 0).getLongVersionCode()
                    : getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
                SharedPreferences p = getSharedPreferences("hn", MODE_PRIVATE);
                if (latest <= mine || p.getLong("skipped", 0) == latest) return;
                runOnUiThread(() -> {
                    boolean he = !"en".equals(Locale.getDefault().getLanguage());
                    new AlertDialog.Builder(this)
                        .setTitle(he ? "יש גרסה חדשה של HeyNav" : "A new version of HeyNav")
                        .setMessage(he ? "להוריד ולהתקין אותה עכשיו? (הטלפון יבקש לאשר התקנה)" : "Download and install it now? (The phone will ask you to confirm.)")
                        .setPositiveButton(he ? "עדכן" : "Update", (d, w) -> { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) { } })
                        .setNegativeButton(he ? "לא עכשיו" : "Not now", (d, w) -> p.edit().putLong("skipped", latest).apply())
                        .show();
                });
            } catch (Exception ignored) { }
        }).start();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (wentToSettings) {
            // back from the location settings: let the page start the GPS again
            wentToSettings = false;
            web.evaluateJavascript("window.__hnGpsRetry&&__hnGpsRetry();window.__hnResume&&__hnResume()", null);
        } else checkGps();
        // the site may have a new version since the app was last in front: the page reloads itself (never mid-drive)
        web.evaluateJavascript("window.__hn&&window.__hn.checkBuild&&window.__hn.checkBuild()", null);
    }

    /** Location switched off on the phone: offer to turn it on (once per launch). */
    private void checkGps() {
        if (askedGps || !hasLocation()) return;
        LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
        if (lm == null || lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) return;
        askedGps = true;
        boolean he = !"en".equals(Locale.getDefault().getLanguage());
        new AlertDialog.Builder(this)
            .setTitle(he ? "המיקום כבוי" : "Location is off")
            .setMessage(he ? "כדי לנווט צריך את המיקום (GPS). להפעיל אותו עכשיו?" : "Navigation needs your location (GPS). Turn it on now?")
            .setPositiveButton(he ? "הפעל מיקום" : "Turn on", (d, w) -> openLocationSettings())
            .setNegativeButton(he ? "לא עכשיו" : "Not now", null)
            .show();
    }

    private void openLocationSettings() {
        wentToSettings = true;
        try { startActivity(new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)); } catch (Exception e) { wentToSettings = false; }
    }

    /** The phone's speech recognizer, for saying where to go (Android's WebView has no Web Speech). */
    private void listen(String lang) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "he".equals(lang) ? "he-IL" : "en-US");
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, "he".equals(lang) ? "לאן נוסעים?" : "Where to?");
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        try { startActivityForResult(i, LISTEN); }
        catch (ActivityNotFoundException e) { web.evaluateJavascript("window.__hnHeard&&__hnHeard('', 'none')", null); }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code != LISTEN) return;
        String text = "";
        if (result == RESULT_OK && data != null) {
            ArrayList<String> r = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (r != null && !r.isEmpty()) text = r.get(0);
        }
        web.evaluateJavascript("window.__hnHeard&&__hnHeard(" + JSONObject.quote(text) + ", " + JSONObject.quote(text.isEmpty() ? "cancel" : "") + ")", null);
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

    private boolean hasLocation() {
        return Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    /**
     * Android's own permission dialog ("While using the app" / "Only this time" / "Don't allow").
     * After "Don't allow" twice Android stops showing it: then the app's permission page, where the
     * driver can pick any option, "Allow all the time" included.
     */
    private void askLocation() {
        if (Build.VERSION.SDK_INT < 23) return;
        SharedPreferences p = getSharedPreferences("hn", MODE_PRIVATE);
        boolean askedBefore = p.getBoolean("askedLocation", false);
        boolean blocked = askedBefore && !shouldShowRequestPermissionRationale(Manifest.permission.ACCESS_FINE_LOCATION);
        if (blocked) { openAppPermissions(); return; }
        p.edit().putBoolean("askedLocation", true).apply();
        requestPermissions(new String[] { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, 1);
    }

    private void openAppPermissions() {
        boolean he = !"en".equals(Locale.getDefault().getLanguage());
        new AlertDialog.Builder(this)
            .setTitle(he ? "צריך אישור למיקום" : "Location permission needed")
            .setMessage(he ? "בעבר נבחר \"לא לאפשר\". במסך שייפתח: הרשאות ← מיקום, ובחר \"רק בזמן השימוש באפליקציה\" או \"לאפשר כל הזמן\"."
                           : "Location was set to \"Don't allow\". On the next screen: Permissions → Location, then choose \"Allow only while using the app\" or \"Allow all the time\".")
            .setPositiveButton(he ? "פתח הגדרות" : "Open settings", (d, w) -> {
                wentToSettings = true;
                try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))); } catch (Exception e) { wentToSettings = false; }
            })
            .setNegativeButton(he ? "לא עכשיו" : "Not now", null)
            .show();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        // allowed: the page starts the GPS again (no reload, nothing the driver typed is lost)
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
            web.evaluateJavascript("window.__hnGpsRetry&&__hnGpsRetry()", null);
            checkGps();
        }
    }

    /** Whatever stops the location: no permission → ask; GPS switched off → its settings; else try again. */
    private void fixLocation() {
        if (!hasLocation()) { askLocation(); return; }
        LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
        if (lm != null && !lm.isProviderEnabled(LocationManager.GPS_PROVIDER) && !lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) { openLocationSettings(); return; }
        web.evaluateJavascript("window.__hnGpsRetry&&__hnGpsRetry()", null);
    }

    @Override
    public void onBackPressed() {
        // an open panel (settings, report, place card…) closes first; otherwise leave the app
        web.evaluateJavascript("window.__hnBack?__hnBack():false", v -> {
            if (!"true".equals(v)) super.onBackPressed();
        });
    }

    /** A notification from another app (from Notes): shown on the HeyNav screen. */
    void note(String pkg, String app, String title) {
        runOnUiThread(() -> web.evaluateJavascript("window.__hnNote&&__hnNote(" + JSONObject.quote(pkg) + "," + JSONObject.quote(app) + "," + JSONObject.quote(title) + ")", null));
    }

    private boolean notesAllowed() {
        String on = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        return on != null && on.contains(getPackageName());
    }

    @Override
    protected void onDestroy() {
        if (current == this) current = null;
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

        @JavascriptInterface
        public void listen(String lang) {
            runOnUiThread(() -> MainActivity.this.listen(lang));
        }

        @JavascriptInterface
        public boolean notesAllowed() { return MainActivity.this.notesAllowed(); }

        @JavascriptInterface
        public void openNotesSettings() {
            runOnUiThread(() -> {
                wentToSettings = true;
                try { startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)); } catch (Exception e) { wentToSettings = false; }
            });
        }

        @JavascriptInterface
        public void fixLocation() {
            runOnUiThread(MainActivity.this::fixLocation);
        }

        @JavascriptInterface
        public void openLocationSettings() {
            runOnUiThread(MainActivity.this::openLocationSettings);
        }
    }
}
