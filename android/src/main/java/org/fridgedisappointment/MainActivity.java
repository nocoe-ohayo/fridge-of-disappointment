package org.fridgedisappointment;

import android.app.Activity;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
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
    private WebView web;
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
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        boolean dark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        int background = dark ? 0xff101218 : 0xfff4f6fb;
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
                if ("file".equals(u.getScheme()) && "/android_asset/index.html".equals(u.getPath())) return false;
                String host = u.getHost();
                boolean credits = ("theunitools.com".equals(host) || "creativecommons.org".equals(host));
                if ("https".equals(u.getScheme()) && u.getUserInfo() == null && u.getPort() == -1
                        && (credits || RELEASES.equals(u.toString()) || VOCABULARY.equals(u.toString()) || allowedRecipeLink(u))) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                }
                return true;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) { return navigate(Uri.parse(url)); }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return navigate(r.getUrl()); }
        });
        root.addView(web, new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
        web.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy() {
        if (web != null) { web.destroy(); web=null; } super.onDestroy();
    }
}
