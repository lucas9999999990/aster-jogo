package com.lfswebsystem.aster;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;

/** Abre o jogo, que vai inteiro dentro do APK, em tela cheia. */
public class Principal extends Activity {
  static final String HOST = "appassets.androidplatform.net"; // endereço reservado pelo Google para arquivos locais
  WebView web;

  static String tipo(String f) {
    if (f.endsWith(".html")) return "text/html";
    if (f.endsWith(".js")) return "text/javascript";
    if (f.endsWith(".json")) return "application/json";
    if (f.endsWith(".png")) return "image/png";
    if (f.endsWith(".jpg")) return "image/jpeg";
    if (f.endsWith(".mp3")) return "audio/mpeg";
    if (f.endsWith(".woff2")) return "font/woff2";
    return "application/octet-stream";
  }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) { // usa também a área ao lado da câmera
      WindowManager.LayoutParams lp = getWindow().getAttributes();
      lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      getWindow().setAttributes(lp);
    }
    web = new WebView(this);
    web.setBackgroundColor(0xFF000000);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setHapticFeedbackEnabled(false);
    web.setLongClickable(false);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    // na versão da Play Store o jogo não oferece download por fora: quem atualiza é a loja
    if (getResources().getBoolean(R.bool.da_loja)) s.setUserAgentString(s.getUserAgentString() + " AsterLoja/1");
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (!HOST.equals(u.getHost())) return null; // conta e ranking: pela internet
        String f = u.getPath();
        if (f == null || f.equals("/")) f = "/index.html";
        try {
          return new WebResourceResponse(tipo(f), f.matches(".*\\.(html|js|json)") ? "utf-8" : null, getAssets().open("jogo" + f));
        } catch (IOException e) {
          return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
        if (HOST.equals(Uri.parse(url).getHost())) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { }
        return true;
      }
    });
    setContentView(web);
    imersivo();
    web.loadUrl("https://" + HOST + "/index.html");
  }

  @SuppressWarnings("deprecation")
  void imersivo() {
    if (Build.VERSION.SDK_INT >= 30) {
      WindowInsetsController c = getWindow().getInsetsController();
      getWindow().setDecorFitsSystemWindows(false);
      if (c != null) {
        c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsets.Type.systemBars());
        return;
      }
    }
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
      | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }
  @Override public void onWindowFocusChanged(boolean foco) { super.onWindowFocusChanged(foco); if (foco) imersivo(); }

  @Override protected void onPause() { // salva a partida antes de o Android congelar o jogo
    web.evaluateJavascript("window.ASTER_PAUSAR&&ASTER_PAUSAR()", null);
    super.onPause();
  }
  @Override protected void onStop() { super.onStop(); web.onPause(); }
  @Override protected void onStart() { super.onStart(); web.onResume(); }
  @Override protected void onResume() { super.onResume(); web.evaluateJavascript("window.ASTER_VOLTAR_APP&&ASTER_VOLTAR_APP()", null); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  @Override public void onBackPressed() { // botão voltar = ESC no jogo; no menu, sai
    web.evaluateJavascript("window.ASTER_ESC?ASTER_ESC():'sair'", new android.webkit.ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (v != null && v.contains("sair")) moveTaskToBack(true); }
    });
  }
}
