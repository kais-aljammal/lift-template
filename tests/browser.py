"""Run actual synthetic browser flows against a local test server. No external access or personal data."""
import os,subprocess,time,json
from pathlib import Path
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
N=0
base='http://127.0.0.1:4730'
def ck(v,label):
 global N
 if not v:raise AssertionError(label)
 N+=1;print('PASS',label,flush=True)
def act(p,a):p.locator(f'[data-action="{a}"]:visible').first.click()
def fit(p,label):ck(p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),label+' horizontally contained')
def doc(p,label):ck(p.locator('#app').is_visible(),label+' app visible')
server=subprocess.Popen(['node','providers/railway/server.mjs','--port','4730'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.6)
 with sync_playwright() as pw:
  exe=os.environ.get('CHROMIUM_PATH') or ('/tmp/lift-chromium/chromium' if Path('/tmp/lift-chromium/chromium').exists() else None)
  browser=pw.chromium.launch(**({'executable_path':exe} if exe else {}),args=['--disable-dev-shm-usage','--no-sandbox'])
  for w,h in [(320,568),(390,844),(430,932),(1280,800)]:
   c=browser.new_context(viewport={'width':w,'height':h},is_mobile=w<600,has_touch=w<600,device_scale_factor=2 if w==390 else 1,reduced_motion='reduce',service_workers='allow')
   errors=[];outside=[];api=[]
   p=c.new_page();p.on('pageerror',lambda e:errors.append(str(e)))
   p.on('request',lambda r:api.append(r.url) if '/api/' in r.url else None)
   c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else (outside.append(r.request.url),r.abort()))
   p.goto(base);p.locator('.intro-action').wait_for();fit(p,'cover');ck(p.get_by_role('heading',name='Ready, Athlete?').is_visible(),'generic name on cover');ck(p.locator('[data-action=music-toggle]').count()==0,'no music in public default')
   if w==390:p.screenshot(path='docs/screenshots/01-cover.png')
   act(p,'intro-done');p.locator('.today-next').wait_for();fit(p,'today');ck(p.get_by_role('button',name='Start workout').is_visible(),'start action visible')
   if w==390:p.screenshot(path='docs/screenshots/02-today.png')
   act(p,'settings');ck(not p.locator('[data-action="sync-settings"]').count(),'local mode hides cloud sync');fit(p,'settings')
   act(p,'personalize');p.locator('#display-name').fill('Demo User');p.locator('#accent-color').fill('#9BE0FF');act(p,'personalize-save');ck(p.evaluate("JSON.parse(localStorage.getItem('lift-template.persona.v1')).name")== 'Demo User','local name saved');ck(p.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--lime').trim()").lower()=='#9be0ff','accent applied')
   act(p,'personalize');act(p,'personalize-reset');act(p,'close');p.locator('.today-next').wait_for()
   act(p,'start');p.locator('.workout').wait_for();fit(p,'workout')
   ck(p.locator('#kg').input_value()=='','no fabricated prior weight')
   p.locator('#kg').fill('20');p.locator('#reps').fill('10');p.locator('#kg').blur();p.locator('[data-action=log]').wait_for()
   if w==390:p.screenshot(path='docs/screenshots/03-workout.png')
   act(p,'log');p.locator('.rest').wait_for();ck(p.evaluate("JSON.parse(localStorage.getItem('lift.template.state.v1')).state.active.steps[0].logs.length==1"),'actual set saved')
   deadline=p.evaluate("JSON.parse(localStorage.getItem('lift.template.state.v1')).state.active.restUntil")
   p.reload();p.locator('.rest').wait_for();ck(p.evaluate("JSON.parse(localStorage.getItem('lift.template.state.v1')).state.active.restUntil")==deadline,'rest persisted on refresh')
   p.wait_for_function("navigator.serviceWorker.controller!==null")
   c.set_offline(True);p.reload(wait_until='load');p.locator('.rest').wait_for();ck(p.locator('.rest').is_visible(),'offline rest shell works')
   c.set_offline(False);act(p,'rest-skip');p.locator('[data-action=log]').wait_for()
   act(p,'workout-menu');act(p,'finish-confirm');act(p,'finish-yes');p.locator('.celebration').wait_for(timeout=5000)
   ck(p.evaluate("JSON.parse(localStorage.getItem('lift.template.state.v1')).state.history.length==1"),'partial session logged')
   if w==390:p.screenshot(path='docs/screenshots/04-celebration.png')
   act(p,'celebration-done');p.locator('[data-action=nav][data-view=progress]').click();p.locator('.progress-content').wait_for();fit(p,'progress')
   if w==390:p.screenshot(path='docs/screenshots/05-progress.png')
   p.locator('[data-action=nav][data-view=history]').click();ck(p.locator('.history-btn').count()==1,'history available');fit(p,'history')
   if w==390:p.screenshot(path='docs/screenshots/06-history.png')
   ck(not outside,'no network requests to external origins');ck(not api,'no cloud APIs called in local mode');ck(not errors,'no JS errors')
   c.close()
  # Separate disposable demo for README only; all records are created synthetically.
  c=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2,reduced_motion='reduce')
  p=c.new_page();p.goto(base);p.locator('.intro-action').wait_for()
  p.evaluate("""async()=>{const M=await import('/model.mjs'),S=await import('/sync.mjs');const e=S.init(),s=e.state;for(let i=0;i<5;i++){const now=Date.now()-(12-i*3)*86400000-600000;M.start(s,s.routines[0].id,now);const st=s.active.steps[0];M.editDraft(s,'kg',15+i*2.5);M.editDraft(s,'reps',10);M.logSet(s,st.id+':0',now);M.editDraft(s,'kg',15+i*2.5);M.editDraft(s,'reps',10);M.logSet(s,st.id+':1',now+1000);M.finish(s,now+300000)}S.write(localStorage,e)}""")
  p.reload();act(p,'intro-done');p.locator('.today-next').wait_for()
  p.locator('[data-action=nav][data-view=progress]').click();p.locator('.progress-content').wait_for();p.screenshot(path='docs/screenshots/05-progress.png')
  p.locator('[data-action=nav][data-view=history]').click();p.locator('.history-btn').first.wait_for();p.screenshot(path='docs/screenshots/06-history.png')
  c.close();browser.close()
finally:
 server.terminate();server.wait(timeout=10)
print('TOTAL',N)
