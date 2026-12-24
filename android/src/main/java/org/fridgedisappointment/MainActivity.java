package org.fridgedisappointment;

import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.graphics.BitmapFactory;
import android.webkit.WebMessage;
import android.webkit.ValueCallback;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceResponse;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.IOException;
import java.util.HashMap;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;
import org.json.JSONTokener;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebSettings;
import android.widget.FrameLayout;

public final class MainActivity extends Activity {
    private static final String RELEASES = "https://github.com/nocoe-ohayo/fridge-of-disappointment/releases";
    private static final String VOCABULARY = "https://github.com/nocoe-ohayo/fridge-of-disappointment/blob/main/docs/token-vocabulary.json";
    private static final String ISSUES = "https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new";
    private static final String ASSET_ORIGIN = "https://appassets.androidplatform.net";
    private static final String APP_URL = ASSET_ORIGIN + "/assets/index.html";
    private static final String MIGRATION_URL = ASSET_ORIGIN + "/assets/__fridge_migrate.html";
    private static final String LEGACY_URL = "file:///android_asset/index.html";
    private static final String MIGRATED = "asset-origin-migrated-v1";
    private static final int REPORT_REQUEST = 7016;
    private static final int MAX_PNG = 8 * 1024 * 1024;
    // Copy only these established app-owned keys, never arbitrary WebView storage.
    private static final String MIGRATION_KEYS = "['fridge.pantry.v1','fridge.locale','fridge.theme','fridge.kun','fridge.kunPromptSeen','fridge.stores.v1','fridge.library.v1','fridge.challenge-achievements.v1','fridge.globalEvents.v1','fridge.globalServer.v1']";
    private WebView web;
    private int migrationPhase; // 1=old file origin, 2=private new-origin import
    private String migrationData;
    private WebMessagePort reportPort;
    private WebMessagePort newYearPort;
    private String pendingNewYearLocale;
    private static final int NEW_YEAR_PERMISSION = 7017;
    private byte[] pendingReport;
    private static boolean onlyQuery(Uri uri, String... keys) {
        java.util.Set<String> names = uri.getQueryParameterNames();
        if (names.size() != keys.length) return false;
        for (String key : keys) {
            if (!names.contains(key) || uri.getQueryParameters(key).size() != 1) return false;
            String value = uri.getQueryParameter(key);
            if (value == null || value.isEmpty() || value.length() > 350) return false;
        }
        return true;
    }
    private static boolean allowedFeedback(Uri u) {
        if (ISSUES.equals(u.toString())) return true;
        if (!"github.com".equals(u.getHost())
                || !"/nocoe-ohayo/fridge-of-disappointment/issues/new".equals(u.getPath())
                || u.getFragment() != null || u.toString().length() > 7000) return false;
        java.util.Set<String> names = u.getQueryParameterNames();
        if (names.size() != 2 || !names.contains("title") || !names.contains("body")) return false;
        for (String key : names) if (u.getQueryParameters(key).size() != 1) return false;
        String title = u.getQueryParameter("title"), body = u.getQueryParameter("body");
        return title != null && title.codePointCount(0, title.length()) <= 70 && !title.isEmpty()
                && body != null && !body.isEmpty() && body.length() <= 7000;
    }
    private static boolean allowedRecipeLink(Uri u) {
        String host = u.getHost(), path = u.getPath();
        if (u.getFragment() != null || path == null) return false;
        String raw = u.toString();
        if (raw.equals("https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures")
                || raw.equals("https://www.foodsafety.gov/keep-food-safe/4-steps-to-food-safety")
                || raw.equals("https://www.fda.gov/food/buy-store-serve-safe-food/food-allergies-what-you-need-know")) return true;
        if ("www.youtube.com".equals(host) && "/results".equals(path)) return onlyQuery(u,"search_query");
        if ("www.youtube.com".equals(host) && "/watch".equals(path) && onlyQuery(u,"v")) {
            String id = u.getQueryParameter("v");
            return "BmnoGc1fxew".equals(id) || "aUFZq15uZj0".equals(id) || "Oqg_cO4s8ik".equals(id);
        }
        if ("www.tiktok.com".equals(host) && "/search".equals(path)) return onlyQuery(u,"q");
        if ("www.douyin.com".equals(host) && u.getEncodedPath().matches("/search/[^/]+")
                && u.getEncodedPath().length() <= 3000) return onlyQuery(u,"type") && "video".equals(u.getQueryParameter("type"));
        if ("search.bilibili.com".equals(host) && "/all".equals(path)) return onlyQuery(u,"keyword");
        if ("www.google.com".equals(host) && "/search".equals(path))
            return onlyQuery(u,"tbm","q") && "vid".equals(u.getQueryParameter("tbm"));
        return false;
    }
    private static WebResourceResponse assetResponse(String mime, InputStream stream, int status, String reason) {
        HashMap<String,String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        headers.put("X-Content-Type-Options", "nosniff");
        headers.put("Referrer-Policy", "no-referrer");
        return new WebResourceResponse(mime, "UTF-8", status, reason, headers, stream);
    }
    private static WebResourceResponse missingAsset() {
        return assetResponse("text/plain", new ByteArrayInputStream(new byte[0]), 404, "Not Found");
    }
    private WebResourceResponse interceptAsset(Uri uri) {
        if (!"appassets.androidplatform.net".equals(uri.getHost())) return null;
        // Never fall through to native networking for the reserved local host.
        if (!"https".equals(uri.getScheme()) || uri.getPort() != -1 || uri.getUserInfo() != null
                || uri.getQuery() != null || uri.getFragment() != null) return missingAsset();
        String path = uri.getEncodedPath();
        if (path == null || !path.startsWith("/assets/")) return missingAsset();
        String file = path.substring("/assets/".length());
        // Only bundled top-level resources or generated locale JS, never path traversal.
        if (!file.matches("(?:[A-Za-z0-9_-]+\\.[A-Za-z0-9]+|content-locales/[A-Za-z0-9_-]+\\.js)"))
            return missingAsset();
        if (MIGRATION_URL.equals(uri.toString())) {
            return assetResponse("text/html", new ByteArrayInputStream(
                    "<!doctype html><meta http-equiv='Content-Security-Policy' content=\"default-src 'none'\"><title>Loading</title>".getBytes(StandardCharsets.UTF_8)),
                    200, "OK");
        }
        String mime;
        if (file.endsWith(".html")) mime = "text/html";
        else if (file.endsWith(".js")) mime = "application/javascript";
        else if (file.endsWith(".css")) mime = "text/css";
        else if (file.endsWith(".svg")) mime = "image/svg+xml";
        else if (file.endsWith(".png")) mime = "image/png";
        else if (file.endsWith(".webp")) mime = "image/webp";
        else if (file.endsWith(".jpg") || file.endsWith(".jpeg")) mime = "image/jpeg";
        else if (file.endsWith(".json")) mime = "application/json";
        else if (file.endsWith(".md") || file.equals("LICENSE")) mime = "text/plain";
        else return missingAsset();
        try { return assetResponse(mime, getAssets().open(file), 200, "OK"); }
        catch (IOException e) { return missingAsset(); }
    }
    private void loadApp() {
        migrationPhase = 0;
        migrationData = null;
        web.setVisibility(View.VISIBLE);
        web.loadUrl(APP_URL);
    }
    private void migrationFailed() {
        if (web == null) return;
        migrationPhase = 0;
        migrationData = null;
        // Keep the old origin and data intact. Reopening retries migration.
        Toast.makeText(this, "Saved data migration could not be verified. Reopen the app to retry.", Toast.LENGTH_LONG).show();
        web.setVisibility(View.VISIBLE);
        if (!LEGACY_URL.equals(web.getUrl())) web.loadUrl(LEGACY_URL);
    }
    private void startStorageMigration() {
        if (getPreferences(MODE_PRIVATE).getBoolean(MIGRATED, false)) { loadApp(); return; }
        migrationPhase = 1;
        web.setVisibility(View.INVISIBLE);
        // This exact asset URL is the storage origin used by all previous APKs.
        web.loadUrl(LEGACY_URL);
    }
    private void migratePage(String url) {
        if (web == null) return;
        if (migrationPhase == 1 && LEGACY_URL.equals(url)) {
            migrationPhase = 3; // Prevent duplicate page-finished callback.
            web.evaluateJavascript("(function(){try{var out={};" + MIGRATION_KEYS + ".forEach(function(k){var v=localStorage.getItem(k);if(v!==null)out[k]=v;});return JSON.stringify(out);}catch(e){return null;}})()", new ValueCallback<String>() { @Override public void onReceiveValue(String raw) {
                if (web == null || migrationPhase != 3) return;
                try {
                    Object outer = new JSONTokener(raw).nextValue();
                    if (!(outer instanceof String) || ((String)outer).length() > 5*1024*1024) { migrationFailed(); return; }
                    migrationData = new JSONObject((String)outer).toString();
                    migrationPhase = 2;
                    web.loadUrl(MIGRATION_URL);
                } catch (Exception e) { migrationFailed(); }
            }});
        } else if (migrationPhase == 2 && MIGRATION_URL.equals(url)) {
            migrationPhase = 4;
            // JSON is quoted as data, never interpolated as executable user input.
            final String copied = JSONObject.quote(migrationData);
            web.evaluateJavascript("(function(){try{var src=JSON.parse(" + copied + ");" + MIGRATION_KEYS
                    + ".forEach(function(k){if(Object.prototype.hasOwnProperty.call(src,k)&&localStorage.getItem(k)===null)localStorage.setItem(k,src[k]);});return true;}catch(e){return false;}})()", new ValueCallback<String>() { @Override public void onReceiveValue(String raw) {
                if (web == null || migrationPhase != 4) return;
                if (!"true".equals(raw)) { migrationFailed(); return; }
                // Commit only after the target origin confirmed the write; never clear the old origin.
                if (!getPreferences(MODE_PRIVATE).edit().putBoolean(MIGRATED,true).commit()) {
                    migrationFailed(); return;
                }
                loadApp();
            }});
        } else if (migrationPhase == 0 && APP_URL.equals(url)) {
            // Do not let hardware Back expose the legacy or import page.
            web.clearHistory();
            try { attachReportPort(); }
            catch (RuntimeException ignored) { /* Keep copy-report fallback available. */ }
            try { attachNewYearPort(); } catch(RuntimeException ignored) { /* Notification setting remains unavailable. */ }
        }
    }
    private void attachReportPort() {
        if (reportPort != null) reportPort.close();
        WebMessagePort[] ports = web.createWebMessageChannel();
        reportPort = ports[0];
        reportPort.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort port, WebMessage message) {
                if (web == null || !APP_URL.equals(web.getUrl()) || pendingReport != null) return;
                String encoded = message.getData();
                if (encoded == null || encoded.length() > ((MAX_PNG+2)/3)*4
                        || !encoded.matches("[A-Za-z0-9+/=]+")) return;
                byte[] bytes;
                try { bytes = Base64.decode(encoded, Base64.NO_WRAP); }
                catch (IllegalArgumentException e) { return; }
                if (bytes.length < 8 || bytes.length > MAX_PNG || (bytes[0]&0xff)!=137
                        || bytes[1]!=80 || bytes[2]!=78 || bytes[3]!=71
                        || bytes[4]!=13 || bytes[5]!=10 || bytes[6]!=26 || bytes[7]!=10) return;
                BitmapFactory.Options bounds = new BitmapFactory.Options();
                bounds.inJustDecodeBounds = true;
                BitmapFactory.decodeByteArray(bytes, 0, bytes.length, bounds);
                if (bounds.outWidth <= 0 || bounds.outWidth > 1200 || bounds.outHeight <= 0
                        || bounds.outHeight > 16000 || !"image/png".equals(bounds.outMimeType)) return;
                pendingReport = bytes;
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                save.addCategory(Intent.CATEGORY_OPENABLE);
                save.setType("image/png");
                save.putExtra(Intent.EXTRA_TITLE, "fridge-disappointment-report.png");
                try { startActivityForResult(save, REPORT_REQUEST); }
                catch (Exception e) { pendingReport=null; Toast.makeText(MainActivity.this,"Unable to open the file chooser.",Toast.LENGTH_LONG).show(); }
            }
        });
        // A dedicated message channel only to the reserved local HTTPS origin; no JS interface.
        web.postWebMessage(new WebMessage("fridge-report-port-v1", new WebMessagePort[]{ports[1]}),
                Uri.parse(ASSET_ORIGIN));
    }
    private void postNewYearState() {
        if(newYearPort==null)return;
        try { newYearPort.postMessage(new WebMessage(new JSONObject()
             .put("enabled",NewYearReminder.enabled(this)&&NewYearReminder.permitted(this))
             .put("exact",NewYearReminder.exact(this))
             .put("permission",NewYearReminder.permitted(this)).toString())); }
        catch(Exception ignored) {}
    }
    private void attachNewYearPort() {
        if(newYearPort!=null)newYearPort.close();
        WebMessagePort[] ports=web.createWebMessageChannel();
        newYearPort=ports[0];
        newYearPort.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort port,WebMessage message) {
                if(web==null||!APP_URL.equals(web.getUrl())||message.getData()==null||message.getData().length()>300)return;
                try {
                    JSONObject data=new JSONObject(message.getData());
                    String action=data.getString("action"),locale=data.optString("locale","en");
                    if("state".equals(action)) {postNewYearState();return;}
                    if("exact-settings".equals(action)){
                        if(android.os.Build.VERSION.SDK_INT>=31&&NewYearReminder.enabled(MainActivity.this)&&!NewYearReminder.exact(MainActivity.this)){
                            try {startActivity(new Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,Uri.parse("package:"+getPackageName())));}
                            catch(Exception ignored){}
                        }return;
                    }
                    if("locale".equals(action)){NewYearReminder.updateLocale(MainActivity.this,locale);postNewYearState();return;}
                    if(!"set".equals(action)||!(data.opt("enabled") instanceof Boolean))return;
                    if(!data.getBoolean("enabled")) {NewYearReminder.setEnabled(MainActivity.this,false,locale);postNewYearState();return;}
                    if(android.os.Build.VERSION.SDK_INT>=33&&!NewYearReminder.permitted(MainActivity.this)){
                        pendingNewYearLocale=locale;
                        requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},NEW_YEAR_PERMISSION);
                    }else if(NewYearReminder.permitted(MainActivity.this))NewYearReminder.setEnabled(MainActivity.this,true,locale);
                    postNewYearState();
                } catch(Exception ignored){}
            }
        });
        web.postWebMessage(new WebMessage("fridge-newyear-port-v1",new WebMessagePort[]{ports[1]}),Uri.parse(ASSET_ORIGIN));
    }
    @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] grants) {
        super.onRequestPermissionsResult(requestCode,permissions,grants);
        if(requestCode==NEW_YEAR_PERMISSION){
            String locale=pendingNewYearLocale;pendingNewYearLocale=null;
            if(locale!=null&&NewYearReminder.permitted(this))NewYearReminder.setEnabled(this,true,locale);
            postNewYearState();
        }
    }
    @Override protected void onResume() {
        super.onResume();
        postNewYearState();
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != REPORT_REQUEST) return;
        byte[] bytes = pendingReport;
        pendingReport = null;
        if (result != RESULT_OK || data == null || data.getData() == null || bytes == null) return;
        try (OutputStream out = getContentResolver().openOutputStream(data.getData(), "w")) {
            if (out == null) throw new IOException("No output");
            out.write(bytes);
            Toast.makeText(this,"PNG saved",Toast.LENGTH_SHORT).show();
        } catch (Exception e) { Toast.makeText(this,"Unable to save PNG",Toast.LENGTH_LONG).show(); }
    }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        boolean dark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        int background = dark ? 0xff191b1a : 0xfff6f5f1;
        getWindow().setStatusBarColor(background);
        getWindow().setNavigationBarColor(background);
        if (Build.VERSION.SDK_INT >= 26) {
            getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(background);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets i) {
                    android.graphics.Insets s = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime());
                    v.setPadding(s.left, s.top, s.right, s.bottom);
                    return i;
                }
            });
        }
        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setSupportMultipleWindows(false);
        settings.setBuiltInZoomControls(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebViewClient(new WebViewClient() {
            private boolean navigate(Uri u) {
                if ((ASSET_ORIGIN + "/assets/appliance-scene.html").equals(u.toString()) && android.os.Build.VERSION.SDK_INT < 24) return false;
                if (APP_URL.equals(u.toString())
                        || (migrationPhase != 0 && MIGRATION_URL.equals(u.toString()))
                        || (LEGACY_URL.equals(u.toString()) && (migrationPhase != 0 || LEGACY_URL.equals(web.getUrl())))) return false;
                String host = u.getHost();
                boolean credits = ("theunitools.com".equals(host) || "creativecommons.org".equals(host));
                if ("https".equals(u.getScheme()) && u.getUserInfo() == null && u.getPort() == -1
                        && (credits || RELEASES.equals(u.toString()) || VOCABULARY.equals(u.toString()) || allowedFeedback(u) || allowedRecipeLink(u))) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                }
                return true;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return navigate(Uri.parse(url)); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (!r.isForMainFrame()) {
                    // The one bundled, read-only appliance renderer is the only
                    // allowed subframe; it cannot navigate to external sites.
                    return !(ASSET_ORIGIN + "/assets/appliance-scene.html").equals(r.getUrl().toString());
                }
                return navigate(r.getUrl());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return interceptAsset(r.getUrl());
            }
            @Override public void onPageFinished(WebView v, String url) { migratePage(url); }
        });
        root.addView(web, new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
        startStorageMigration();
    }
    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy() {
        if (reportPort != null) { reportPort.close(); reportPort=null; }
        if (newYearPort != null) {newYearPort.close();newYearPort=null;}
        pendingReport = null;
        if (web != null) { web.destroy(); web=null; } super.onDestroy();
    }
}
