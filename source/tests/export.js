const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',acceptDownloads:true});
await c.addInitScript(()=>{localStorage.setItem('osms-tour','seen');});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(''+e));await p.goto('http://localhost:8765/#guide');await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{const l=AG.active();l.items.push({t:'con',key:'Ori',cul:'science',note:''},{t:'planet',key:'jupiter',note:''},{t:'dso',key:'Ori',ref:'NGC1976',note:''});AG.save();l.sched={title:'Test night',name:'',date:'',stops:[{ids:l.items.map(AG.idOf)}]};AG.save();
 const out={};for(const k of ['csv','png','pdf']){try{const f=await SCHED._make(l,k);const one=Array.isArray(f)?f[0]:f;out[k]=[one&&one.size,one&&one.type,k==='csv'?(await one.text()).slice(0,160):'']}catch(e){out[k]='ERR '+e}}return out;});
console.log(JSON.stringify(r),errs);await b.close()})();
