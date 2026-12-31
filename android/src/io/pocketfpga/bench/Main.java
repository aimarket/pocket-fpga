package io.pocketfpga.bench;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Collections;
import java.util.Map;

/** The app: its page, kept in the APK, in a WebView, and the few things only Android can do for it. */
@SuppressWarnings("deprecation")   // (the bars' and the back button's calls that Android 10 has too)
public class Main extends Activity {
  // (a name of Android's own for this, never a site's; the page's storage is kept under it: do not change it)
  static final String HOST = "appassets.androidplatform.net";
  static final int PICK = 1;
  static final Map<String, String> TYPES = Map.of("html", "text/html", "js", "text/javascript", "css", "text/css", "txt", "text/plain", "svg", "image/svg+xml", "wasm", "application/wasm", "woff2", "font/woff2", "tar", "application/x-tar", "gz", "application/gzip", "json", "application/json");
  private WebView web;
  private ValueCallback<Uri[]> picked;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    PackageInfo p = WebView.getCurrentWebViewPackage();
    String v = p == null ? "0" : p.versionName.split("\\.")[0];
    open();
    // (the tools' WebAssembly throws its exceptions the new way, exnref: Chromium's since 137)
    if (v.matches("\\d+") && Integer.parseInt(v) < 137) new AlertDialog.Builder(this).setMessage(getString(R.string.old, v)).setPositiveButton(R.string.update, (d, w) -> store(p)).setNegativeButton(R.string.anyway, null).show();
  }

  private void store(PackageInfo p) {
    try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + (p == null ? "com.google.android.webview" : p.packageName)))); } catch (RuntimeException e) { Toast.makeText(this, R.string.failed_store, Toast.LENGTH_LONG).show(); }
  }

  private void open() {
    web = new WebView(this);
    web.setBackgroundColor(getColor(R.color.mat));
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return answer(r.getUrl()); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
      // (the page's process killed for want of memory: opened anew, its projects are kept)
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { if (v != web) return true; if (!isFinishing()) { open(); Toast.makeText(Main.this, R.string.again, Toast.LENGTH_LONG).show(); } v.destroy(); return true; }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onConsoleMessage(ConsoleMessage m) { if (m.messageLevel() != ConsoleMessage.MessageLevel.LOG) Log.w("bench", m.message() + " " + m.sourceId() + ":" + m.lineNumber()); return true; }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> back, FileChooserParams p) {
        if (picked != null) picked.onReceiveValue(null);
        picked = back;
        Intent i = new Intent(Intent.ACTION_GET_CONTENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        try { startActivityForResult(i, PICK); } catch (RuntimeException e) { picked = null; return false; }
        return true;
      }
    });
    web.addJavascriptInterface(new Phone(), "Phone");
    setContentView(web);
    web.loadUrl("https://" + HOST + "/index.html");
  }

  /** A file of the APK; nothing else exists. */
  private WebResourceResponse answer(Uri u) {
    String path = u.getPath() == null ? "" : u.getPath(), type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
    if (HOST.equals(u.getHost()) && type != null && !path.contains("..")) {
      try { return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, 200, "OK", Map.of("Cache-Control", "no-cache"), getAssets().open("web" + path)); } catch (IOException e) { /* not there */ }
    }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
  }

  @Override protected void onActivityResult(int code, int result, Intent d) {
    if (code != PICK || picked == null) return;
    Uri[] l = null;
    if (result == RESULT_OK && d != null) {
      ClipData c = d.getClipData();
      if (c != null) { l = new Uri[c.getItemCount()]; for (int i = 0; i < l.length; i++) l[i] = c.getItemAt(i).getUri(); } else if (d.getData() != null) l = new Uri[] { d.getData() };
    }
    picked.onReceiveValue(l);
    picked = null;
  }

  @Override public void onBackPressed() { if (web == null) super.onBackPressed(); else web.evaluateJavascript("goBack()", v -> { if (!"true".equals(v)) moveTaskToBack(true); }); }
  @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
  @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }

  /** What the page asks of the phone (web/main.js, web/make.js); on a thread of its own. */
  class Phone {
    /** What the page hands over: text as it is, a file of bytes in base 64. */
    private byte[] bytes(String text, boolean coded) { return coded ? Base64.decode(text, Base64.DEFAULT) : text.getBytes(StandardCharsets.UTF_8); }
    @JavascriptInterface public void share(String name, String type, String text, boolean coded) {
      try {
        File dir = new File(getCacheDir(), "out");
        dir.mkdirs();
        File f = new File(dir, plain(name));
        Files.write(f.toPath(), bytes(text, coded));
        Uri u = new Uri.Builder().scheme("content").authority("io.pocketfpga.bench.files").path(f.getName()).build();
        Intent i = new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newRawUri(f.getName(), u));
        runOnUiThread(() -> startActivity(Intent.createChooser(i, f.getName())));
      } catch (IOException e) { say(R.string.failed); }
    }
    @JavascriptInterface public void save(String name, String text, boolean coded) {
      ContentValues v = new ContentValues();
      v.put(MediaStore.Downloads.DISPLAY_NAME, plain(name));
      v.put(MediaStore.Downloads.MIME_TYPE, "application/octet-stream");
      Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
      try (OutputStream o = u == null ? null : getContentResolver().openOutputStream(u)) {
        if (o == null) throw new IOException();
        o.write(bytes(text, coded));
        say(R.string.saved);
      } catch (IOException e) { if (u != null) getContentResolver().delete(u, null, null); say(R.string.failed); }
    }
    @JavascriptInterface public void awake(boolean on) { runOnUiThread(() -> { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }); }
    /** The phone's bars in the page's colours. */
    @JavascriptInterface public void bars(boolean dark) {
      runOnUiThread(() -> {
        Window w = getWindow();
        int c = dark ? 0xff0f1317 : 0xffffffff;
        w.setStatusBarColor(c);
        w.setNavigationBarColor(c);
        w.getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
      });
    }
    private void say(int id) { runOnUiThread(() -> Toast.makeText(Main.this, id, Toast.LENGTH_LONG).show()); }
    private String plain(String n) { String p = n.replaceAll("[^\\w.-]", "_"); return p.matches("\\.*") ? "file" : p; }
  }
}
