package io.pocketfpga.bench;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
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
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The app: its page, kept in the APK, in a WebView, and the few things only Android can do for it. */
@SuppressWarnings("deprecation")   // (the bars' and the back button's calls that Android 10 has too)
public class Main extends Activity {
  // (a name of Android's own for this, never a site's; the page's storage is kept under it: do not change it)
  static final String HOST = "appassets.androidplatform.net", OWN = "io.pocketfpga.bench.files";
  static final int PICK = 1;
  static final Map<String, String> TYPES = Map.of("html", "text/html", "js", "text/javascript", "css", "text/css", "txt", "text/plain", "svg", "image/svg+xml", "wasm", "application/wasm", "woff2", "font/woff2", "tar", "application/x-tar", "gz", "application/gzip", "json", "application/json");
  private WebView web;
  private ValueCallback<Uri[]> picked;
  // (what another app handed over: the page asks for the list once, then for each as in/0, in/1…)
  private volatile List<Uri> given = new ArrayList<>();
  private volatile boolean asked = true;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    PackageInfo p = WebView.getCurrentWebViewPackage();
    String v = p == null ? "0" : p.versionName.split("\\.")[0];
    if (state == null) take(getIntent());
    open();
    // (the tools' WebAssembly throws its exceptions the new way, exnref: Chromium's since 137)
    if (v.matches("\\d+") && Integer.parseInt(v) < 137) new AlertDialog.Builder(this).setMessage(getString(R.string.old, v)).setPositiveButton(R.string.update, (d, w) -> store(p)).setNegativeButton(R.string.anyway, null).show();
  }

  /** Files tapped or shared in another app: "Open with", "Share". */
  private void take(Intent i) {
    if (i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
    List<Uri> l = new ArrayList<>();
    try {
      if (Intent.ACTION_VIEW.equals(i.getAction())) l.add(i.getData());
      else if (Intent.ACTION_SEND.equals(i.getAction())) l.add((Uri) i.getParcelableExtra(Intent.EXTRA_STREAM));
      else if (Intent.ACTION_SEND_MULTIPLE.equals(i.getAction())) { List<Uri> m = i.getParcelableArrayListExtra(Intent.EXTRA_STREAM); if (m != null) l.addAll(m); }
      // (only what the other app has the right to give: no path of a file, nothing of this app's own)
      l.removeIf(u -> u == null || !"content".equals(u.getScheme()) || OWN.equals(u.getAuthority()));
    } catch (RuntimeException e) { l.clear(); }
    if (!l.isEmpty()) { given = l; asked = false; }
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); take(i); if (web != null && !asked) web.evaluateJavascript("globalThis.takeGiven && takeGiven()", null); }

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

  /** A file of the APK, or one handed over; nothing else exists. */
  private WebResourceResponse answer(Uri u) {
    String path = u.getPath() == null ? "" : u.getPath(), type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
    if (HOST.equals(u.getHost()) && path.matches("/in/\\d{1,3}")) {
      try { return new WebResourceResponse("application/octet-stream", null, 200, "OK", Map.of("Cache-Control", "no-store"), getContentResolver().openInputStream(given.get(Integer.parseInt(path.substring(4))))); } catch (IOException | RuntimeException e) { /* gone, or not to be read */ }
    } else if (HOST.equals(u.getHost()) && type != null && !path.contains("..")) {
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
        Uri u = new Uri.Builder().scheme("content").authority(OWN).path(f.getName()).build();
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
    /** What another app handed over, told once: [{ name, size }]. */
    @JavascriptInterface public String given() {
      JSONArray a = new JSONArray();
      if (asked) return a.toString();
      asked = true;
      for (Uri u : given) {
        String name = "file";
        long size = 0;
        try (Cursor c = getContentResolver().query(u, new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE }, null, null, null)) {
          if (c != null && c.moveToFirst()) { if (!c.isNull(0)) name = c.getString(0); if (!c.isNull(1)) size = c.getLong(1); }
        } catch (RuntimeException e) { /* it says no name */ }
        try { a.put(new JSONObject().put("name", name).put("size", size)); } catch (JSONException e) { return "[]"; }
      }
      return a.toString();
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
