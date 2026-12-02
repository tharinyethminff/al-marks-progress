package lk.markstracker.mobile;
import android.app.*;import android.os.*;import android.content.*;import android.net.Uri;import android.webkit.*;import android.view.*;import android.widget.*;import java.util.*;
public class MainActivity extends Activity {
 private static final String HOST="al-marks-progress.pages.dev"; private WebView web; private final Handler handler=new Handler(Looper.getMainLooper()); private final Runnable tick=new Runnable(){public void run(){render();handler.postDelayed(this,5000);}};
 private final String[] pkgs={"com.whatsapp","com.whatsapp.w4b","org.telegram.messenger","org.thunderdog.challegram"};
 private final String[] names={"WhatsApp","WhatsApp Business","Telegram","Telegram X"};
 private boolean trusted(String url){if(url==null)return false;Uri u=Uri.parse(url);return "https".equals(u.getScheme())&&HOST.equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443);}
 private boolean available(int i){return getPackageManager().getLaunchIntentForPackage(pkgs[i])!=null;}
 private void launch(int i){Intent in=getPackageManager().getLaunchIntentForPackage(pkgs[i]);if(in!=null)try{startActivity(in);}catch(Exception ignored){}}
 private void choose(int first){ArrayList<Integer> ids=new ArrayList<>();for(int i=first;i<first+2;i++)if(available(i))ids.add(i);if(ids.size()==1)launch(ids.get(0));else if(ids.size()==2)new AlertDialog.Builder(this).setTitle("Open app").setItems(new String[]{names[ids.get(0)],names[ids.get(1)]},(d,n)->launch(ids.get(n))).show();}
 private int category(String p){
  if(p==null||p.equals("android")||p.equals("com.android.systemui")||p.equals("com.android.settings")||p.contains("launcher")||p.contains("permissioncontroller")||p.contains("packageinstaller")||p.equals("com.google.android.inputmethod.latin")||p.equals("com.samsung.android.honeyboard"))return -1;
  Intent home=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
  android.content.pm.ResolveInfo info=getPackageManager().resolveActivity(home,android.content.pm.PackageManager.MATCH_DEFAULT_ONLY);
  if(info!=null&&info.activityInfo!=null&&p.equals(info.activityInfo.packageName))return -1;
  return p.equals(pkgs[0])||p.equals(pkgs[1])?0:p.equals("com.google.android.youtube")?1:p.equals(pkgs[2])||p.equals(pkgs[3])?2:3;
 }
 private long[] todayUsage(){
  Calendar day=Calendar.getInstance();day.set(Calendar.HOUR_OF_DAY,0);day.set(Calendar.MINUTE,0);day.set(Calendar.SECOND,0);day.set(Calendar.MILLISECOND,0);
  long start=day.getTimeInMillis(),now=System.currentTimeMillis(),cursor=start;long[] ms=new long[4];
  android.app.usage.UsageStatsManager mgr=(android.app.usage.UsageStatsManager)getSystemService(USAGE_STATS_SERVICE);
  android.app.usage.UsageEvents events=mgr.queryEvents(start-86400000L,now);android.app.usage.UsageEvents.Event e=new android.app.usage.UsageEvents.Event();
  if(events==null)throw new IllegalStateException("Usage unavailable"); String active=null,activity=null;int bucket=-1;boolean interactive=true,locked=false; boolean seen=false;
  while(events.hasNextEvent()){
   events.getNextEvent(e);seen=true;long t=Math.max(cursor,Math.min(now,e.getTimeStamp()));
   if(interactive&&!locked&&bucket>=0)ms[bucket]+=t-cursor;cursor=t;
   int type=e.getEventType();String pkg=e.getPackageName();
   if(type==1){active=pkg;activity=e.getClassName();bucket=category(pkg);}
   else if(type==2&&Objects.equals(active,pkg)&&Objects.equals(activity,e.getClassName())){active=null;activity=null;bucket=-1;}
   else if(type==16){interactive=false;}
   else if(type==15){interactive=true;}
   else if(type==17){locked=true;}
   else if(type==18){locked=false;}
   else if(type==26||type==27){active=null;activity=null;bucket=-1;}
  }
  if(interactive&&!locked&&bucket>=0)ms[bucket]+=now-cursor;
  if(!seen)throw new IllegalStateException("No usage events"); return ms;
 }
 private void render(){if(web==null||!trusted(web.getUrl()))return;boolean allowed=((AppOpsManager)getSystemService(APP_OPS_SERVICE)).checkOpNoThrow("android:get_usage_stats",android.os.Process.myUid(),getPackageName())==AppOpsManager.MODE_ALLOWED;long[] m=new long[4];if(allowed){try{m=todayUsage();}catch(Exception e){allowed=false;}}web.evaluateJavascript("window.native86Render?.({wa:"+(available(0)||available(1))+",tg:"+(available(2)||available(3))+",allowed:"+allowed+",millis:"+Arrays.toString(m)+"})",null);}
 private void inject(){if(!trusted(web.getUrl()))return;try(java.io.InputStream in=getAssets().open("dashboard.js")){java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream();byte[] buf=new byte[4096];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);String js=new String(out.toByteArray(),java.nio.charset.StandardCharsets.UTF_8);web.evaluateJavascript(js,v->render());}catch(Exception ignored){}}
 private void action(Uri u){String h=u.getHost();if("update".equals(h)){try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://"+HOST+"/MarksTracker-Android.apk?v="+System.currentTimeMillis())));}catch(Exception e){Toast.makeText(this,"Open the official website to update",Toast.LENGTH_LONG).show();}}else if("wa".equals(h))choose(0);else if("tg".equals(h))choose(2);else if("usage".equals(h)){try{startActivity(new Intent(android.provider.Settings.ACTION_USAGE_ACCESS_SETTINGS));}catch(Exception ignored){}}else if("reminder".equals(h)){try{java.util.List<String> parts=u.getPathSegments();int hour=Integer.parseInt(parts.get(0)),minute=Integer.parseInt(parts.get(1));if(hour<0||hour>23||minute<0||minute>59)return;Intent i=new Intent(android.provider.AlarmClock.ACTION_SET_ALARM);i.putExtra(android.provider.AlarmClock.EXTRA_HOUR,hour);i.putExtra(android.provider.AlarmClock.EXTRA_MINUTES,minute);i.putExtra(android.provider.AlarmClock.EXTRA_MESSAGE,"Class වල Telegram Group ටික බැලුවද");startActivity(i);}catch(Exception e){Toast.makeText(this,"Clock app unavailable",Toast.LENGTH_SHORT).show();}}}
 @Override public void onCreate(Bundle b){super.onCreate(b);web=new WebView(this);web.setBackgroundColor(0xff101424);web.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});setContentView(web);WebSettings s=web.getSettings();s.setUserAgentString(s.getUserAgentString()+" MarksTrackerNative/6");s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);web.setWebViewClient(new WebViewClient(){@Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){Uri u=r.getUrl();if(!r.isForMainFrame())return false;if("markstracker-native".equals(u.getScheme())){if(trusted(v.getUrl())&&r.hasGesture())action(u);return true;}if(trusted(u.toString()))return false;if("https".equals(u.getScheme()))try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}return true;}@Override public void onPageFinished(WebView v,String url){if(trusted(url))inject();}});web.loadUrl("https://"+HOST+"/?desktop=1");}
 @Override protected void onResume(){super.onResume();handler.removeCallbacks(tick);handler.post(tick);}
 @Override protected void onPause(){handler.removeCallbacks(tick);super.onPause();}
 @Override public void onBackPressed(){if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
}