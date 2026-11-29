package il.heynav.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.WindowManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.zip.GZIPInputStream;

/**
 * HeyNav for Android: the same app as the website, shown in a WebView, with Israel inside it.
 * The page is served from the app's assets; map tiles come from the bundled MBTiles file;
 * routes and search work offline (the page's offline bundle) and the live site is used when
 * there is internet (traffic, reports, speed limits, logos). Voice uses Android's speech engine.
 */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String ORIGIN = "https://" + HOST;
    static final String SERVER = "https://heynav.ors2008.workers.dev";

    private WebView web;
    private volatile SQLiteDatabase tiles;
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
                cb.invoke(origin, true, false);
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                return serve(req);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (HOST.equals(u.getHost())) return false;
                // phone numbers, websites and shared links open outside the app
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "HNAndroid");
        tts = new TextToSpeech(this, status -> ttsReady = status == TextToSpeech.SUCCESS);

        if (Build.VERSION.SDK_INT >= 23 && checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[] { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, 1);
        }
        web.loadDataWithBaseURL(ORIGIN + "/", "<html dir=rtl><body style='margin:0;display:grid;place-items:center;height:100vh;background:#f3f1ec;color:#22302c;font:18px sans-serif'>"
            + "<div style='text-align:center'><div style='font-size:42px'>🧭</div>HeyNav<br><small>מכין את מפת ישראל…</small></div></body></html>", "text/html", "utf-8", null);
        new Thread(() -> {
            openTiles();
            runOnUiThread(() -> web.loadUrl(ORIGIN + "/index-he.html"));
        }).start();
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) {
        // the page asked for the location before it was allowed: start it again now that it is
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED && web.getUrl() != null && web.getUrl().contains("/index-")) web.reload();
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (tts != null) tts.shutdown();
        if (tiles != null) tiles.close();
        super.onDestroy();
    }

    /** The bundled map is copied out of the APK once per install (SQLite needs a real file). */
    private void openTiles() {
        try {
            File f = new File(getFilesDir(), "israel.mbtiles");
            long built = getPackageManager().getPackageInfo(getPackageName(), 0).lastUpdateTime;
            SharedPreferences p = getSharedPreferences("hn", MODE_PRIVATE);
            if (!f.exists() || p.getLong("tiles", 0) != built) {
                try (InputStream in = getAssets().open("israel.mbtiles"); OutputStream out = new FileOutputStream(f)) {
                    byte[] buf = new byte[1 << 16];
                    int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                }
                p.edit().putLong("tiles", built).apply();
            }
            tiles = SQLiteDatabase.openDatabase(f.getPath(), null, SQLiteDatabase.OPEN_READONLY);
        } catch (Exception e) {
            tiles = null;
        }
    }

    private WebResourceResponse serve(WebResourceRequest req) {
        Uri u = req.getUrl();
        if (!HOST.equals(u.getHost())) return null;
        String path = u.getPath() == null ? "/" : u.getPath();
        try {
            if (path.startsWith("/tiles/")) return tile(path);
            if (path.startsWith("/api/")) return proxy(u, req.getMethod());
            if (path.equals("/")) path = "/index-he.html";
            InputStream in = getAssets().open(path.substring(1));
            return response(mime(path), 200, in);
        } catch (Exception e) {
            return response("text/plain", 404, new ByteArrayInputStream(new byte[0]));
        }
    }

    /** /tiles/{z}/{x}/{y}.pbf from the MBTiles file (rows are stored flipped, TMS). */
    private WebResourceResponse tile(String path) throws Exception {
        String[] a = path.replace(".pbf", "").split("/");
        int z = Integer.parseInt(a[2]), x = Integer.parseInt(a[3]), y = Integer.parseInt(a[4]);
        byte[] data = null;
        SQLiteDatabase db = tiles;
        if (db != null) {
            try (Cursor c = db.rawQuery("SELECT tile_data FROM tiles WHERE zoom_level=? AND tile_column=? AND tile_row=?",
                    new String[] { String.valueOf(z), String.valueOf(x), String.valueOf((1 << z) - 1 - y) })) {
                if (c.moveToFirst()) data = c.getBlob(0);
            }
        }
        if (data == null) return response("application/x-protobuf", 204, new ByteArrayInputStream(new byte[0]));
        if (data.length > 2 && (data[0] & 0xff) == 0x1f && (data[1] & 0xff) == 0x8b) data = readAll(new GZIPInputStream(new ByteArrayInputStream(data)));
        return response("application/x-protobuf", 200, new ByteArrayInputStream(data));
    }

    /** /api/* goes to the live site when there is internet; without it the page falls back to the phone. */
    private WebResourceResponse proxy(Uri u, String method) {
        if (!"GET".equals(method)) return response("application/json", 405, stream("{\"ok\":false,\"error\":\"method\"}"));
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(SERVER + u.getEncodedPath() + (u.getEncodedQuery() != null ? "?" + u.getEncodedQuery() : "")).openConnection();
            c.setConnectTimeout(6000);
            c.setReadTimeout(12000);
            c.setRequestProperty("x-hn", "1");
            int code = c.getResponseCode();
            InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
            String type = c.getContentType() == null ? "application/json" : c.getContentType().split(";")[0];
            return response(type, code, new ByteArrayInputStream(in == null ? new byte[0] : readAll(in)));
        } catch (Exception e) {
            return response("application/json", 503, stream("{\"ok\":false,\"error\":\"offline\"}"));
        }
    }

    private static WebResourceResponse response(String type, int code, InputStream body) {
        Map<String, String> h = new HashMap<>();
        h.put("access-control-allow-origin", ORIGIN);
        h.put("cache-control", "no-cache");
        String reason = code == 200 ? "OK" : code == 204 ? "No Content" : code == 404 ? "Not Found" : code == 503 ? "Offline" : "Status";
        String charset = type.startsWith("text/") || type.contains("json") || type.contains("javascript") ? "utf-8" : null;
        return new WebResourceResponse(type, charset, code, reason, h, body);
    }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js") || p.endsWith(".mjs")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".pbf")) return "application/x-protobuf";
        return "application/octet-stream";
    }

    private static InputStream stream(String s) { return new ByteArrayInputStream(s.getBytes(StandardCharsets.UTF_8)); }

    private static byte[] readAll(InputStream in) throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[1 << 15];
        int n;
        while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
        in.close();
        return out.toByteArray();
    }

    /** What the page calls on the phone: posting reports and prices, and speaking. */
    class Bridge {
        @JavascriptInterface
        public String post(String path, String body) {
            if (path == null || !path.startsWith("/api/")) return "{\"ok\":false}";
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(SERVER + path).openConnection();
                c.setConnectTimeout(6000);
                c.setReadTimeout(12000);
                c.setRequestMethod("POST");
                c.setDoOutput(true);
                c.setRequestProperty("x-hn", "1");
                c.setRequestProperty("content-type", "application/json");
                c.setRequestProperty("origin", SERVER); // the site accepts writes from its own origin only
                try (OutputStream o = c.getOutputStream()) { o.write(body.getBytes(StandardCharsets.UTF_8)); }
                int code = c.getResponseCode();
                InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
                return in == null ? "{\"ok\":false}" : new String(readAll(in), StandardCharsets.UTF_8);
            } catch (Exception e) {
                return "{\"ok\":false,\"error\":\"offline\"}";
            }
        }

        @JavascriptInterface
        public void say(String text, String lang) {
            if (!ttsReady || text == null) return;
            Locale l = "he".equals(lang) ? new Locale("he", "IL") : Locale.US;
            if (tts.isLanguageAvailable(l) >= TextToSpeech.LANG_AVAILABLE) tts.setLanguage(l);
            tts.speak(text, TextToSpeech.QUEUE_ADD, null, "hn" + (utterance++));
        }
    }
}
