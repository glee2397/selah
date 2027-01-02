from pathlib import Path
import os,shutil,subprocess
s=Path('index.html').read_text()
def replace(a,b):
 global s
 assert s.count(a)==1,a
 s=s.replace(a,b)
replace("const offlineBuild=location.protocol==='file:'||window.SELAH_PORTABLE;","const offlineBuild=true;")
replace("inventory=readShelf();","inventory=Promise.resolve();")
replace("if(!savedPages.has(b.hash))return;","return;")
replace("const savedPages=new Set(libraryData.songs.filter(b=>bundledPages[b.id]).map(b=>b.hash));","const savedPages=new Set(libraryData.songs.map(b=>b.hash));")
replace("if(launching||!current)return;","if(launching||!current)return;launching=true;SelahNative.start();return;")
replace("function endPresentation(){","function endPresentation(){if(stage.native){SelahNative.end();return}")
replace("const out=!!stage.target;","const out=!!stage.target||!!stage.native;")
replace("if(stage.single||stage.target){endPresentation();return}","if(stage.native||stage.single||stage.target){endPresentation();return}")
replace("윈도우에서는 이 파일을 Edge나 Chrome으로 열어 주세요. 태블릿, 특히 iPad에서는 웹앱으로 설치하는 편이 안정적입니다.","안드로이드 앱에는 전곡을 포함했습니다.") if "안정적입니다." in s and "웹앱으로 설치하는 편이 안정적입니다." in s else None
a=s.index("$('presentOptions').onclick=");b=s.index("function stageKey",a)
s=s[:a]+r"""
$('presentOptions').hidden=true;
let nativeSeq=0, nativeObserver;
function nativeStopped(){
 stage.native=false;nativeSeq++;launching=false;nativeObserver?.disconnect();screenControls();
}
function nativeFailed(){nativeStopped();toast('외부 화면에 발표할 수 없습니다. HDMI 연결과 화면 확장 설정을 확인하세요.',6000)}
function nativeAlone(){nativeStopped();singleScreen()}
async function sendSlide(){
 const seq=++nativeSeq;
 const copy=$('preview').cloneNode(true);
 try{
  await Promise.all([...copy.querySelectorAll('image,img')].map(async n=>{
   const attr=n.hasAttribute('href')?'href':'src',src=n.getAttribute(attr);
   if(!src?.startsWith('blob:'))return;
   const blob=await (await fetch(src)).blob();
   const url=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(blob)});
   n.setAttribute(attr,url);
  }));
  if(stage.native&&seq===nativeSeq)SelahNative.display(copy.innerHTML);
 }catch{if(stage.native&&seq===nativeSeq){SelahNative.display('');toast('송출할 악보를 다시 선택하세요.')}}
}
function nativeStarted(){
 launching=false;stage.native=true;screenControls();
 nativeObserver=new MutationObserver(records=>{
   if(records.some(r=>r.type==='childList'))sendSlide();
   else SelahNative.progress(Number($('preview').querySelector('[data-progress]')?.getAttribute('width')||0));
 });
 nativeObserver.observe($('preview'),{childList:true,subtree:true,attributes:true,attributeFilter:['width']});
 sendSlide();
}
"""+s[b:]
Path('assets').mkdir(exist_ok=True)
Path('assets/index.html').write_text(s)
packs=list(Path('.').glob('score-*.bin'))
assert len(packs)==8
for f in packs: shutil.copy(f,'assets')
Path('AndroidManifest.xml').write_text('''<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="io.github.glee2397.selah" android:versionCode="1" android:versionName="1.0">
<uses-sdk android:minSdkVersion="28" android:targetSdkVersion="35"/>
<application android:label="셀라" android:icon="@drawable/selah" android:allowBackup="false" android:theme="@android:style/Theme.Material.Light.NoActionBar">
<activity android:name=".SelahActivity" android:exported="true" android:configChanges="orientation|screenSize|screenLayout|keyboardHidden|smallestScreenSize|uiMode|density" android:resizeableActivity="true">
<intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity></application></manifest>''')
Path('res/drawable').mkdir(exist_ok=True,parents=True)
shutil.copy('icon-192.png','res/drawable/selah.png')
