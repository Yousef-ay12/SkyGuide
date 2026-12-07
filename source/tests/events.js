// tests for What's next in the sky
const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const R=[];const ok=(id,pass,detail)=>R.push({id,ok:!!pass,detail});
const ctx=await b.newContext({viewport:{width:1280,height:900},acceptDownloads:true,serviceWorkers:'block'});
await ctx.addInitScript(()=>{for(const x of ['osms-qzpromo','osms-a2hs','osms-a2hs-seen','osms-install'])localStorage.setItem(x,'1');localStorage.setItem('osms-tour','seen');});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(''+e));
await p.goto('http://localhost:8765/#events');await p.waitForTimeout(2500);
// 1 sorted, no past in upcoming, no duplicates
const d=await p.evaluate(()=>{const u=EVENTS.upcoming();const L=EVENTS.list();return {n:L.length,sorted:u.every((e,i)=>!i||u[i-1].t<=e.t),past:u.filter(e=>e.t<Date.now()-6*36e5).length,dup:L.length-new Set(L.map(e=>e.id)).size,kinds:[...new Set(L.map(e=>e.kind))].join(',')}});
ok('sorted_no_past_no_dup',d.sorted&&d.past===0&&d.dup===0,JSON.stringify(d));
// 2 known eclipses present with right types (NASA)
const ecl=await p.evaluate(()=>EVENTS.list().filter(e=>e.kind==='solar'||e.kind==='lunar').slice(0,14).map(e=>new Date(e.t).toISOString().slice(0,10)+' '+e.kind+' '+e.type));
const want=['2027-02-06 solar annular','2027-02-20 lunar penumbral','2027-07-18 lunar penumbral','2027-08-02 solar total','2027-08-17 lunar penumbral','2028-01-12 lunar partial','2028-01-26 solar annular','2028-07-06 lunar partial','2028-07-22 solar total','2028-12-31 lunar total'];
ok('eclipses_match_nasa',want.every(w=>ecl.includes(w)),ecl.join(' | '));
// 3 countdown matches the event time
const cdk=await p.evaluate(()=>{const el=document.querySelector('[data-evcd]');const t=+el.dataset.evcd;const b=[...el.querySelectorAll('b')].map(x=>+x.textContent);const secs=b[0]*86400+b[1]*3600+b[2]*60+b[3];return Math.abs(secs-(t-Date.now())/1000)});
ok('countdown_accuracy',cdk<3,'difference '+cdk.toFixed(1)+' s');
// 4 local time conversion: Johannesburg is UTC+2
const tz=await p.evaluate(()=>{const e=EVENTS.list().find(x=>x.kind==='solar'&&x.type==='total');const iso=new Date(e.t+2*36e5).toISOString().slice(11,16);return [iso,document.body.innerHTML.includes('UTC+2')]});
ok('local_time_utc_offset',tz[1],'Johannesburg times labelled UTC+2; eclipse at '+tz[0]);
// 5 change place to Luxor: the Aug 2027 eclipse becomes total
await p.click('.ev-placebtn');await p.fill('#ev-cq','Luxor');await p.waitForTimeout(200);await p.click('[data-evcity="Luxor"]');await p.waitForTimeout(800);
const lux=await p.evaluate(()=>{const e=EVENTS.list().find(x=>x.kind==='solar'&&new Date(x.t).toISOString().startsWith('2027-08-02'));const r=EVENTS.local(e);return [placeObj().en,r.s,r.l.vis,r.l.dur]});
ok('place_change_luxor_total',lux[0]==='Luxor'&&lux[2]==='total'&&lux[3]>360&&lux[3]<400,JSON.stringify(lux));
// 6 open event detail
const id=await p.evaluate(()=>EVENTS.list().find(x=>x.kind==='solar'&&new Date(x.t).toISOString().startsWith('2027-08-02')).id);
await p.goto('http://localhost:8765/#events/'+id);await p.waitForTimeout(1500);
const det=await p.evaluate(()=>({h:document.querySelector('.ev-dhero h2')&&document.querySelector('.ev-dhero h2').textContent,qa:document.querySelectorAll('.ev-qa > div').length,contacts:document.querySelectorAll('.ev-contacts div').length,where:document.querySelectorAll('.ev-where .ev-chip').length}));
ok('event_detail',det.h==='Total solar eclipse'&&det.qa>=9&&det.contacts>=6&&det.where>3,JSON.stringify(det));
// 7 save, then saved filter
await p.click('[data-evsave]');await p.waitForTimeout(300);const sv=await p.evaluate(()=>JSON.parse(localStorage.getItem('osms-evsave')||'[]').length);
await p.click('[data-evall]');await p.waitForTimeout(600);await p.click('[data-evsaved]');await p.waitForTimeout(500);const svl=await p.$$eval('.ev-list .ev-row',x=>x.length);
ok('save_and_saved_filter',sv===1&&svl>=1,'saved '+sv+', rows in Saved '+svl);
await p.click('[data-evsaved]');await p.waitForTimeout(300);
// 8 add to calendar makes an .ics
await p.goto('http://localhost:8765/#events/'+id);await p.waitForTimeout(1200);
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:5000}).catch(()=>null),p.click('[data-evics]')]);
let icsOK=false,icsTxt='';if(dl){const fs=require('fs');const pth=await dl.path();icsTxt=fs.readFileSync(pth,'utf8');icsOK=/BEGIN:VCALENDAR[\s\S]*DTSTART:2027080[12]T\d{6}Z[\s\S]*END:VCALENDAR/.test(icsTxt);}
ok('add_to_calendar_ics',icsOK,dl?dl.suggestedFilename()+' '+icsTxt.split('\r\n').find(l=>l.startsWith('DTSTART')):'no download');
// 9 filters: eclipses only
await p.goto('http://localhost:8765/#events');await p.waitForTimeout(1200);await p.click('[data-evf="eclipse"]');await p.waitForTimeout(400);
const fl=await p.$$eval('.ev-list .ev-row .ev-t',x=>x.map(y=>y.textContent));ok('filter_eclipses',fl.length>0&&fl.every(t=>/eclipse/i.test(t)),fl.length+' rows');
await p.click('[data-evf="eclipse"]');
// 10 month and year views
await p.click('[data-evview="month"]');await p.waitForTimeout(400);const mv=await p.$$eval('.ev-day',x=>x.length);
await p.click('[data-evcal="1"]');await p.waitForTimeout(300);const mh=await p.textContent('.ev-calnav h3');
await p.click('[data-evview="year"]');await p.waitForTimeout(300);const yv=await p.$$eval('.ev-ym',x=>x.length);
await p.click('.ev-ym >> nth=7');await p.waitForTimeout(300);const mh2=await p.textContent('.ev-calnav h3');
ok('month_year_views',mv>=28&&yv===12&&/August/.test(mh2),`month cells ${mv}, next month ${mh}, year cards ${yv}, Aug → ${mh2}`);
// 11 visible-from-here filter
await p.click('[data-evview="list"]');await p.click('[data-evvis]');await p.waitForTimeout(400);const nv=await p.$$eval('.ev-list .ev-row:not(.past) .ev-vis.no',x=>x.length);ok('visible_filter',nv===0,'not-visible rows '+nv);await p.click('[data-evvis]');
// 12 Arabic
await p.evaluate(()=>{state.lang='ar';applyChrome&&applyChrome();render();});await p.waitForTimeout(600);
const arT=await p.evaluate(()=>[document.querySelector('.evp').getAttribute('dir'),document.querySelector('.evp .card-head h2').textContent]);ok('arabic_rtl',arT[0]==='rtl'&&/ماذا بعد/.test(arT[1]),arT.join(' | '));
await p.evaluate(()=>{state.lang='en';render();});
// 13 header button and search
await p.goto('http://localhost:8765/#Ori-greek');await p.waitForTimeout(1000);await p.evaluate(()=>document.querySelectorAll('.tournote').forEach(e=>e.remove()));await p.click('#evhd');await p.waitForTimeout(800);ok('header_button',await p.evaluate(()=>location.hash==='#events'),await p.evaluate(()=>location.hash));
await p.click('#srchbtn');await p.waitForTimeout(400);await p.keyboard.type('eclipse');await p.waitForTimeout(600);const sr=await p.evaluate(()=>document.body.innerText.includes("What's next in the sky"));ok('search_finds_events',sr,'');await p.keyboard.press('Escape');
// 14 one kind failing leaves the rest, with a message
await p.goto('http://localhost:8765/#events');await p.waitForTimeout(1500);
const fail=await p.evaluate(()=>{EPH.eclipses=()=>{throw new Error('test failure')};EVENTS._build();render();const m=document.querySelector('.ev-empty');return [m?m.textContent:'',EVENTS.list().length,EVENTS.list().some(e=>e.cat==='eclipse')];});
ok('one_source_fails_gracefully',/could not be worked out/.test(fail[0])&&fail[1]>20&&!fail[2],fail[0].slice(0,100)+' · events still listed: '+fail[1]);
console.log(JSON.stringify({R,errs}));await b.close()})();
