package lk.markstracker.mobile;
import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.view.View;
import android.webkit.*;
import android.widget.*;
import java.util.ArrayList;

public class MainActivity extends Activity {
 private final String HOST="al-marks-progress.pages.dev";
 private final String[] packages={"com.whatsapp","com.whatsapp.w4b","org.telegram.messenger","org.thunderdog.challegram"};
 private final String[] names={"WhatsApp","WhatsApp Business","Telegram","Telegram X"};
 private WebView web; private ImageButton wa,tg;
 private boolean available(int i){return getPackageManager().getLaunchIntentForPackage(packages[i])!=null;}
 private int dp(int n){return (int)(n*getResources().getDisplayMetrics().density+.5f);}
 private void launch(int i){Intent intent=getPackageManager().getLaunchIntentForPackage(packages[i]); if(intent!=null)try{startActivity(intent);}catch(android.content.ActivityNotFoundException e){refresh();}}
 private void choose(View anchor,int first){ArrayList<Integer> list=new ArrayList<>();for(int i=first;i<first+2;i++)if(available(i))list.add(i);if(list.size()==1){launch(list.get(0));return;}if(list.size()==2){PopupMenu menu=new PopupMenu(this,anchor);for(int i:list)menu.getMenu().add(0,i,0,names[i]);menu.setOnMenuItemClickListener(item->{launch(item.getItemId());return true;});menu.show();}refresh();}
 private void refresh(){if(wa!=null){wa.setVisibility(available(0)||available(1)?View.VISIBLE:View.GONE);tg.setVisibility(available(2)||available(3)?View.VISIBLE:View.GONE);}}
 private ImageButton button(int icon,String label){ImageButton b=new ImageButton(this);b.setImageResource(icon);b.setContentDescription(label);b.setBackgroundColor(Color.TRANSPARENT);b.setScaleType(ImageView.ScaleType.FIT_CENTER);b.setPadding(dp(8),dp(8),dp(8),dp(8));return b;}
 @Override public void onCreate(Bundle state){super.onCreate(state);LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setBackgroundColor(Color.rgb(16,20,36));root.setOnApplyWindowInsetsListener((v,insets)->{v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;});LinearLayout bar=new LinearLayout(this);bar.setGravity(android.view.Gravity.END);wa=button(R.drawable.whatsapp,"Open WhatsApp");tg=button(R.drawable.telegram,"Open Telegram");bar.addView(wa,new LinearLayout.LayoutParams(dp(48),dp(48)));bar.addView(tg,new LinearLayout.LayoutParams(dp(48),dp(48)));wa.setOnClickListener(v->choose(v,0));tg.setOnClickListener(v->choose(v,2));root.addView(bar);web=new WebView(this);root.addView(web,new LinearLayout.LayoutParams(-1,0,1));setContentView(root);WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);web.setWebViewClient(new WebViewClient(){@Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){Uri u=r.getUrl();if(!r.isForMainFrame())return false;if("https".equals(u.getScheme())&&HOST.equals(u.getHost()))return false;if("https".equals(u.getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(android.content.ActivityNotFoundException ignored){}return true;}@Override public void onPageFinished(WebView v,String url){if(HOST.equals(Uri.parse(url).getHost()))v.evaluateJavascript("document.getElementById('waGroup')?.style.setProperty('display','none','important')",null);}});web.loadUrl("https://"+HOST+"/?desktop=1");refresh();}
 @Override protected void onResume(){super.onResume();refresh();}
 @Override public void onBackPressed(){if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
}
