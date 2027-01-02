package io.github.glee2397.selah;
import android.app.*;
import android.os.*;
import android.graphics.Color;
import android.hardware.display.DisplayManager;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import org.json.JSONObject;

public final class SelahActivity extends Activity {
  WebView control;
  Presentation show;
  WebView screen;
  boolean ready;
  String latest="";
  @Override public void onCreate(Bundle b){
    super.onCreate(b);
    control=new WebView(this);
    setContentView(control);
    WebSettings s=control.getSettings();
    s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);s.setAllowContentAccess(false);
    control.setWebViewClient(new WebViewClient(){
      public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){return true;}
      public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
        String p=req.getUrl().getPath();
        if("app.selah.invalid".equals(req.getUrl().getHost()) && p!=null && p.matches("/(index[.]html|score-[0-9]+-[a-f0-9]+[.]bin)")){
          try{return new WebResourceResponse(p.endsWith("html")?"text/html":"application/octet-stream",p.endsWith("html")?"UTF-8":null,getAssets().open(p.substring(1)));}
          catch(IOException ignored){}
        }
        return new WebResourceResponse("text/plain","UTF-8",null);
      }
    });
    control.addJavascriptInterface(new Bridge(),"SelahNative");
    control.loadUrl("https://app.selah.invalid/index.html");
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
  }
  void js(String code){if(control!=null)control.evaluateJavascript(code,null);}
  final class Bridge{
    @JavascriptInterface public void start(){runOnUiThread(()->project());}
    @JavascriptInterface public void end(){runOnUiThread(()->finishShow());}
    @JavascriptInterface public void display(String html){runOnUiThread(()->{if(show!=null){latest=html;paint();}});}
    @JavascriptInterface public void progress(int n){runOnUiThread(()->{if(ready&&screen!=null)screen.evaluateJavascript("document.querySelector('[data-progress]')?.setAttribute('width',"+n+")",null);});}
  }
  void paint(){if(ready&&screen!=null)screen.evaluateJavascript("document.getElementById('slide').innerHTML="+JSONObject.quote(latest),null);}
  void project(){
    if(control==null||show!=null)return;
    DisplayManager dm=(DisplayManager)getSystemService(DISPLAY_SERVICE);
    Display[] ds=dm.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION);
    int own=getWindowManager().getDefaultDisplay().getDisplayId();
    boolean found=false;
    for(Display d:ds){
      if(!d.isValid()||d.getDisplayId()==own)continue;
      found=true;
      try{
        Presentation p=new Presentation(this,d,android.R.style.Theme_Material_NoActionBar_Fullscreen);
        WebView w=new WebView(p.getContext());
        w.setBackgroundColor(Color.BLACK);w.getSettings().setJavaScriptEnabled(true);
        w.getSettings().setAllowFileAccess(false);w.getSettings().setAllowContentAccess(false);
        w.setWebViewClient(new WebViewClient(){
          public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
          public void onPageFinished(WebView v,String u){if(v==screen){ready=true;paint();}}
        });
        p.setContentView(w);
        p.setOnDismissListener(dialog->{if(show==p){show=null;screen=null;ready=false;latest="";js("nativeStopped()");}w.destroy();});
        p.show();
        show=p;screen=w;
        p.getWindow().getDecorView().setSystemUiVisibility(5894);
        w.loadDataWithBaseURL("https://screen.selah.invalid/","<meta name='viewport' content='width=device-width,initial-scale=1'><style>body{margin:0;background:black;display:grid;place-items:center;height:100vh;overflow:hidden}#slide{width:min(100vw,177.77778vh);aspect-ratio:16/9;overflow:hidden}</style><div id='slide'></div>","text/html","UTF-8",null);
        js("nativeStarted()");return;
      }catch(RuntimeException ex){finishShow();}
    }
    js(found?"nativeFailed()":"nativeAlone()");
  }
  void finishShow(){if(show!=null)show.dismiss();}
  @Override public void onBackPressed(){if(show!=null)finishShow();else js("if(modal.open)close();else if(stage.single)endPresentation();else history.back()");}
  @Override public void onDestroy(){finishShow();control.destroy();control=null;super.onDestroy();}
}
