const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const R=[];const ok=(id,pass,detail)=>R.push({id,ok:!!pass,detail});
// geolocation allowed
let c=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',permissions:['geolocation'],geolocation:{latitude:51.5,longitude:-0.12}});
await c.addInitScript(()=>{for(const x of ['osms-qzpromo','osms-a2hs','osms-a2hs-seen','osms-install'])localStorage.setItem(x,'1');localStorage.setItem('osms-tour','seen');});
let p=await c.newPage();await p.goto('http://localhost:8765/#events');await p.waitForTimeout(1500);await p.click('.ev-placebtn');await p.click('[data-evgeo]');await p.waitForTimeout(1500);
const g=await p.evaluate(()=>[placeObj().en,placeObj().lat,placeObj().lon,document.querySelector('.ev-placebtn').textContent.trim()]);ok('use_my_location',g[0]==='My location'&&Math.abs(g[1]-51.5)<.01,JSON.stringify(g));
await p.reload();await p.waitForTimeout(1500);ok('my_location_remembered',await p.evaluate(()=>placeObj().en==='My location'),'');
await c.close();
// geolocation denied
c=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});await c.addInitScript(()=>{localStorage.setItem('osms-tour','seen');});
p=await c.newPage();await p.goto('http://localhost:8765/#events');await p.waitForTimeout(1500);await p.click('.ev-placebtn');await p.click('[data-evgeo]');await p.waitForTimeout(2500);
ok('location_denied_message',/not allowed|Could not find/.test(await p.textContent('.ev-geomsg')),await p.textContent('.ev-geomsg'));await c.close();
// offline: install the service worker, go offline, reload
c=await b.newContext({viewport:{width:1280,height:900}});await c.addInitScript(()=>{localStorage.setItem('osms-tour','seen');});
p=await c.newPage();await p.goto('http://localhost:8765/#events');await p.waitForTimeout(4000);await p.reload();await p.waitForTimeout(2500);
await c.setOffline(true);await p.evaluate(()=>localStorage.removeItem('osms-ev'));await p.reload();await p.waitForTimeout(3000);
const off=await p.evaluate(()=>[document.querySelectorAll('.ev-row').length,!!navigator.serviceWorker.controller]);ok('offline_events',off[0]>10&&off[1],`${off[0]} event rows offline, service worker active: ${off[1]}`);await c.close();
// tablet and phone layouts: nothing wider than the screen
for(const [nm,dev] of [['iPad',devices['iPad (gen 7)']],['iPhone',devices['iPhone 13']],['iPhone SE',devices['iPhone SE']]]){c=await b.newContext({...dev,serviceWorkers:'block'});await c.addInitScript(()=>{for(const x of ['osms-qzpromo','osms-a2hs','osms-a2hs-seen','osms-install'])localStorage.setItem(x,'1');localStorage.setItem('osms-tour','seen');});
 p=await c.newPage();const res=[];for(const h of ['events','events/solar-total-20270802']){for(const l of ['en','ar']){await p.goto('http://localhost:8765/#'+h);await p.waitForTimeout(1200);if(l==='ar'){await p.evaluate(()=>{state.lang='ar';applyChrome();render();});await p.waitForTimeout(500);}
 res.push([h,l,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),await p.evaluate(()=>{const b=document.querySelector('#evhd').getBoundingClientRect();return b.width>0&&b.right<=innerWidth})]);
 await p.screenshot({path:`/tmp/shots/lay-${nm.replace(' ','')}-${h.replace('/','_')}-${l}.png`});}}
 ok('layout_'+nm.replace(' ','_'),res.every(r=>r[2]&&r[3]),res.map(r=>r.join(':')).join(' '));await c.close();}
console.log(JSON.stringify(R));await b.close()})();
