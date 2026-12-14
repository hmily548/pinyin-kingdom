package com.happy.pinyin.web;

import android.app.Activity;
import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;

/**
 * 拼音王国 (web shell): an icon that opens the family's web copy full screen. The page is the same one a browser gets:
 * it keeps itself for offline use, sends the records home and updates itself. The address comes from an asset written
 * at build time. No bridge into the tablet: the page can reach nothing here.
 * The same shell is also built as 牛津树 (build.sh reading): it opens start.txt's page (reading.html) under the same
 * address, and its manifest adds the microphone for 「我来读」. The page gets the microphone only from the family's
 * address and only after the tablet's own yes; the 拼音王国 build does not declare it, so there the answer is no.
 */
public class MainActivity extends Activity {
    private static final String OFFLINE = "file:///android_asset/offline.html";
    private static final int PICK = 7, MIC = 8, MAX_RETRIES = 1;
    private String home = "", start = "";
    private PermissionRequest askingMic;
    private WebView web;
    private ValueCallback<Uri[]> picking;
    private int retryCount = 0;
    private boolean pageErrored = false;
    private Runnable pendingRetry;

    private void cancelRetry() {
        if (web != null && pendingRetry != null) web.removeCallbacks(pendingRetry);
        pendingRetry = null;
    }

    private void scheduleRetry(final WebView v, final String target, long delayMs) {
        cancelRetry();
        pendingRetry = new Runnable() {
            @Override public void run() {
                pendingRetry = null;
                if (!isFinishing() && !isDestroyed()) v.loadUrl(target);
            }
        };
        v.postDelayed(pendingRetry, delayMs);
    }

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        home = readAsset("home-url.txt").trim();
        String page = readAsset("start.txt").trim();
        start = home.isEmpty() ? "" : home + (page.matches("[a-z0-9-]+\\.html") ? page : "");
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);                 // progress, the outbox of unsent records and the parent's switch live in localStorage
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // each question reads itself aloud
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);                           // a large system font must not break the layout
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebViewClient(new WebViewClient() {
            // Stay on the family's address. The offline page's button comes through here as happy://retry.
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith("happy://")) {
                    cancelRetry();
                    retryCount = 0;
                    pageErrored = false;
                    v.loadUrl(start.isEmpty() ? OFFLINE : start);
                    return true;
                }
                return !u.startsWith(home);
            }
            @Override public void onPageStarted(WebView v, String url, Bitmap favicon) {
                if (url != null && !home.isEmpty() && url.startsWith(home)) pageErrored = false;
            }
            @Override public void onPageFinished(WebView v, String url) {
                if (!pageErrored && url != null && !home.isEmpty() && url.startsWith(home)) retryCount = 0;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r == null || !r.isForMainFrame()) return;
                String u = r.getUrl() != null ? r.getUrl().toString() : "";
                if (u.isEmpty() || OFFLINE.equals(u) || home.isEmpty() || !u.startsWith(home)) return;
                pageErrored = true;
                if (retryCount < MAX_RETRIES) {
                    retryCount++;
                    scheduleRetry(v, u, 600);
                    return;
                }
                cancelRetry();
                v.loadUrl(OFFLINE);
            }
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse resp) {
                if (r == null || !r.isForMainFrame()) return;
                String u = r.getUrl() != null ? r.getUrl().toString() : "";
                if (u.isEmpty() || OFFLINE.equals(u) || home.isEmpty() || !u.startsWith(home)) return;
                int code = resp != null ? resp.getStatusCode() : 0;
                if (code >= 500 && retryCount < MAX_RETRIES) {
                    retryCount++;
                    scheduleRetry(v, u, 800);
                }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            // 「我来读」 in 牛津树: the microphone, nothing else, only for the family's own pages.
            @Override public void onPermissionRequest(final PermissionRequest r) {
                runOnUiThread(new Runnable() { @Override public void run() { answer(r); } });
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest r) { if (r == askingMic) askingMic = null; }
            // <input type=file> in the parent's corner: pick a task pack
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picking != null) picking.onReceiveValue(null);
                picking = cb;
                try {
                    Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("*/*");
                    startActivityForResult(Intent.createChooser(i, "选任务包文件"), PICK);
                } catch (Throwable e) { picking = null; cb.onReceiveValue(null); }
                return true;
            }
        });
        if (saved == null || web.restoreState(saved) == null) web.loadUrl(start.isEmpty() ? OFFLINE : start);
    }

    private void answer(PermissionRequest r) {
        boolean mic = false;
        for (String x : r.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(x)) mic = true;
        Uri o = r.getOrigin(), h = Uri.parse(home);
        boolean ours = !home.isEmpty() && o != null && "https".equals(o.getScheme())
            && h.getHost() != null && h.getHost().equalsIgnoreCase(o.getHost());   // the family's host exactly, not one that starts like it
        if (!mic || !ours) { r.deny(); return; }
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            return;
        }
        if (askingMic != null) askingMic.deny();
        askingMic = r;
        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MIC);   // not declared (拼音王国): answered no at once
    }

    @Override public void onRequestPermissionsResult(int req, String[] perms, int[] got) {
        if (req != MIC || askingMic == null) return;
        PermissionRequest r = askingMic; askingMic = null;
        if (got.length > 0 && got[0] == PackageManager.PERMISSION_GRANTED) r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        else r.deny();
    }

    private String readAsset(String name) {
        try (InputStream in = getAssets().open(name)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[1024]; int r;
            while ((r = in.read(buf)) > 0) out.write(buf, 0, r);
            return out.toString("UTF-8");
        } catch (Throwable e) { return ""; }
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != PICK || picking == null) return;
        Uri u = res == RESULT_OK && data != null ? data.getData() : null;
        picking.onReceiveValue(u == null ? null : new Uri[]{u});
        picking = null;
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("(window.happyBack&&window.happyBack())?1:0", new ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (!"1".equals(v)) finish(); }
        });
    }

    @Override protected void onDestroy() {
        cancelRetry();
        super.onDestroy();
    }
}
