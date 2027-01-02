package io.github.gabrieletartaglia1.iacommander;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

/** Una finestra con dentro la stessa app web che gira sul PC. */
public class MainActivity extends Activity {
    WebView web;
    Updater updater;
    private FrameLayout root;
    private boolean table;
    private boolean awake;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        root = new FrameLayout(this);
        // La pagina non finisce sotto la barra di stato, la fotocamera o la tastiera.
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            WindowInsetsCompat all = WindowInsetsCompat.toWindowInsetsCompat(insets, v);
            androidx.core.graphics.Insets i = all.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsetsCompat.CONSUMED.toWindowInsets();
        });
        setContentView(root);
        updater = new Updater(this);
        createWebView();
    }

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    private void createWebView() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.background));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        // Al tavolo la pagina chiede una larghezza maggiore dello schermo e va rimpicciolita per farcela stare.
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new WebBridge(this), "IacAndroid");
        web.setWebChromeClient(new WebChromeClient()); // le finestre di conferma
        LocalServer server = new LocalServer(this);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return server.answer(request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (LocalServer.HOST.equals(url.getHost())) return false;
                // I link (Scryfall, Archidekt…) si aprono nel browser.
                if ("https".equals(url.getScheme())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, url));
                    } catch (ActivityNotFoundException ignored) {
                        // Nessun browser: non succede niente.
                    }
                }
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // Android ha tolto la memoria alla pagina: si riparte da capo (la partita è salvata).
                root.removeView(view);
                view.destroy();
                setTable(false);
                createWebView();
                return true;
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(LocalServer.ORIGIN + "/index.html");
    }

    /** Al tavolo: in orizzontale, a tutto schermo. */
    void setTable(boolean on) {
        table = on;
        setRequestedOrientation(on ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), root);
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        if (on) bars.hide(WindowInsetsCompat.Type.systemBars());
        else bars.show(WindowInsetsCompat.Type.systemBars());
        keepScreen();
    }

    void setAwake(boolean on) {
        awake = on;
        keepScreen();
    }

    private void keepScreen() {
        if (table || awake) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    /** Chiama una funzione della pagina. Si può usare da qualunque thread. */
    void js(String code) {
        runOnUiThread(() -> web.evaluateJavascript(code, null));
    }

    /** Indietro non chiude l'app: la mette da parte, così la partita resta dov'era. */
    @Override
    @SuppressWarnings("deprecation")
    @SuppressLint("GestureBackNavigation") // nel manifest enableOnBackInvokedCallback="false": arriva ancora qui
    public void onBackPressed() {
        web.evaluateJavascript("window.iacBack ? window.iacBack() : false", done -> {
            if (!"true".equals(done)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        updater.onResume();
    }

    @Override
    protected void onPause() {
        web.onPause();
        updater.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        updater.close();
        web.destroy();
        super.onDestroy();
    }
}
