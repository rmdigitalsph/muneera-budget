{
let veil=false;
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const n=v=>Number(v)||0,r2=v=>Math.round(v*100)/100,peso=v=>veil?'₱••••':(v<0?'−':'')+'₱'+Math.abs(n(v)).toLocaleString('en-PH',{maximumFractionDigits:0});
// Dates are plain local YYYY-MM-DD strings
const D=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c,12)};
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const plus=(s,k)=>{const d=D(s);d.setDate(d.getDate()+k);return iso(d)},gap=(a,b)=>Math.round((D(b)-D(a))/864e5);
const friday=s=>plus(s,-((D(s).getDay()+2)%7)),today=()=>iso(new Date());
const nice=s=>D(s).toLocaleDateString('en-US',{month:'short',day:'numeric'});
const shift=(m,k)=>{const d=D(m+'-01');d.setMonth(d.getMonth()+k);return iso(d).slice(0,7)};
const fridays=m=>{const r=[];let f=friday(m+'-01');if(f<m+'-01')f=plus(f,7);for(;f.slice(0,7)===m;f=plus(f,7))r.push(f);return r};
const newId=()=>'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

const fresh=()=>({v:1,look:{name:'Reen',color:'#b83b6a',font:'system',mode:'auto',fx:'on',logo:'reen',brand:1,rose:1},pay:{start:today().slice(0,7),salary:0,extra:0,extraDay:23},wallets:{cash:{name:'Cash',amount:0}},bills:{},items:{},goals:{},debts:{},days:[],from:'cash'});
let S=fresh(),db=null,ready=false,tab='today',month=today().slice(0,7),shown=[],act=null,last='';
const KEY='my-budget';

// One saved item with the same id replaces the one worked out from the repeating bills.
function monthItems(m){
  const out={},p=S.pay;
  if(m>=p.start){
    const fs=fridays(m),x=m+'-'+String(n(p.extraDay)||23).padStart(2,'0');
    for(const f of fs){
      if(n(p.salary))out[f+'_salary']={kind:'income',name:'Friday salary',amount:n(p.salary),payday:f};
      if(n(p.extra)&&f<=x&&plus(f,6)>=x)out[f+'_extra']={kind:'income',name:'Extra income',note:'around the '+p.extraDay+'th',amount:n(p.extra),payday:f};
    }
    for(const[id,t]of Object.entries(S.bills)){
      const mk=(f,due)=>out[f+'_'+id]={kind:'bill',name:t.name,amount:n(t.amount),payday:f,due,to:t.to||'',note:t.note||''};
      if(t.weekly){fs.forEach(f=>mk(f,f));continue}
      for(let k=0;k<3;k++){
        const dm=shift(m,k),e=D(shift(dm,1)+'-01');e.setDate(0);
        const due=dm+'-'+String(Math.min(n(t.day)||1,e.getDate())).padStart(2,'0'),f=plus(friday(due),-7*n(t.early));
        if(f.slice(0,7)===m)mk(f,due);
      }
    }
  }
  for(const[id,i]of Object.entries(S.items))if(i.gone||i.payday?.slice(0,7)!==m)delete out[id];else out[id]=i;
  const o={income:0,bill:1,spend:2};
  return Object.entries(out).map(([id,i])=>({...i,id})).sort((a,b)=>o[a.kind]-o[b.kind]||(a.due||a.date||'').localeCompare(b.due||b.date||'')||a.name.localeCompare(b.name));
}
const total=(l,f=()=>1)=>l.filter(f).reduce((s,i)=>s+n(i.amount),0);
const saved=g=>total(Object.values(S.items),i=>i.to==='g:'+g&&i.done&&!i.gone);

const LOGO={reen:'',letter:'',
 wallet:'<rect x="-29" y="-19" width="58" height="42" rx="9" fill="#fff"/><path d="M-20-19L14-31a5 5 0 0 1 7 5v7Z" fill="#fff" opacity=".7"/><rect x="9" y="-5" width="24" height="15" rx="7.5" fill="var(--ac)"/><circle cx="18" cy="2.5" r="3" fill="#fff"/>',
 heart:'<path d="M0 27C-38 3-31-25-14-25-6-25-2-20 0-15 2-20 6-25 14-25 31-25 38 3 0 27Z" fill="#fff"/>',
 star:'<path d="M0-31L9-11 31-9 14 6 19 28 0 17-19 28-14 6-31-9-9-11Z" fill="#fff"/>'};
const logo=k=>k==='reen'?'<img src="reen-192.png" alt="">':`<svg viewBox="-50 -50 100 100" aria-hidden="true"><rect x="-50" y="-50" width="100" height="100" fill="var(--ac)"/>${k==='letter'||!LOGO[k]?`<text y="19" text-anchor="middle" font-size="54" font-weight="700" fill="var(--on)">${esc((S.look.name||'M')[0].toUpperCase())}</text>`:LOGO[k]||LOGO.wallet}</svg>`;

// One-time switch to the Reen name and logo, only where the old defaults were never changed.
function brand(){const L=S.look;if(!L.rose){L.rose=1;if(L.color==='#0a66d8')L.color='#b83b6a'}if(L.brand)return;L.brand=1;if(L.name==='Muneera')L.name='Reen';if(L.logo==='letter')L.logo='reen'}
function theme(){
  const L=S.look,e=document.documentElement,h=/^#[0-9a-f]{6}$/i.test(L.color)?L.color:'#b83b6a';
  e.style.setProperty('--hue',h);
  const c=[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4}),lum=.2126*c[0]+.7152*c[1]+.0722*c[2];
  e.style.setProperty('--on',lum>.3?'#000':'#fff');
  e.style.setProperty('--z',{s:.8,m:.9,l:1,xl:1.15}[L.size]||.9);e.dataset.font=L.font;if(L.mode!=='auto')e.dataset.theme=L.mode;else if(theme.set)delete e.dataset.theme;theme.set=L.mode!=='auto';
  document.body.classList.toggle('fx',L.fx==='on');
  document.title=`${L.name} Budget Tracker`;
}
const CAT={
 Food:['#d9480f','<path d="M7 3v18M4.5 3v4a2.5 2.5 0 0 0 5 0V3M17 21V3c-2 1-3 3.5-3 6.500V13h3"/>'],
 Transport:['#0a66d8','<path d="M5 12l2-5.500h10l2 5.500M4 12h16v5.500H4zM6.5 17.500v2M17.5 17.500v2M7.5 14.800h.01M16.5 14.800h.01"/>'],
 Groceries:['#248a3d','<path d="M3 4h2l2.5 11h10L20 7H5.7"/><circle cx="9" cy="19" r="1.3"/><circle cx="16.5" cy="19" r="1.3"/>'],
 Shopping:['#c2255c','<path d="M5.5 8h13l1 12h-15zM9 10V7a3 3 0 0 1 6 0v3"/>'],
 Family:['#6b4e9b','<circle cx="8.5" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.3"/><path d="M3 19c.3-3.3 2.5-5 5.5-5s5.2 1.7 5.5 5M16.5 14c2.6 0 4.2 1.5 4.5 4"/>'],
 Health:['#d70015','<path d="M12 20C5 15 3.5 11.5 3.5 8.800A4.3 4.3 0 0 1 12 7.500a4.3 4.3 0 0 1 8.5 1.300C20.5 11.5 19 15 12 20Z"/>'],
 Fun:['#a07800','<path d="M12 3.800l2.5 5.1 5.6.8-4 4 .9 5.5-5-2.6-5 2.6.9-5.5-4-4 5.6-.8Z"/>'],
 Other:['#5b6470','<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3"/>']};
const icon=c=>{const k=CAT[c]||CAT.Other;return `<span class="ic" style="--c:${k[0]}"><svg viewBox="0 0 24 24" aria-hidden="true">${k[1]}</svg></span>`};
const ICO=[[/gcash|maya|pay/i,'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>','#0a66d8'],[/cash|wallet/i,'<rect x="3" y="7" width="18" height="11" rx="2"/><circle cx="12" cy="12.5" r="2.5"/>','#248a3d'],[/./,'<path d="M4 9l8-5 8 5H4M6 10v7M10 10v7M14 10v7M18 10v7M4 20h16"/>','']],PAL=['#c93400','#5856d6','#b25000','#0071a4'];
const wicon=w=>{const k=ICO.find(x=>x[0].test(w.name))||ICO[2],b=Object.values(S.wallets).filter(x=>(ICO.find(y=>y[0].test(x.name))||ICO[2])===ICO[2]);return `<span class="ic" style="--c:${k[2]||PAL[Math.max(0,b.indexOf(w))%4]}"><svg viewBox="0 0 24 24" aria-hidden="true">${k[1]}</svg></span>`};
// Each bank's own colours: card, darker end, text, and the line under the name
const SKIN=[[/bdo/i,'#0a2f86','#061d57','#fff','Bank'],[/maribank|seabank/i,'#d84a0b','#b33505','#fff','Bank'],[/gcash/i,'#0a62e0','#0747ad','#fff','E-wallet'],[/maya/i,'#101512','#1f3a2b','#7df0ae','E-wallet'],[/bpi/i,'#a3182b','#74101e','#fff','Bank'],[/rcbc/i,'#0070b8','#004f86','#fff','Bank'],[/metro/i,'#1646a8','#0d2e74','#fff','Bank'],[/union/i,'#c65300','#983e00','#fff','Bank'],[/east ?west/i,'#5a2c86','#3d1b60','#fff','Bank'],[/land ?bank/i,'#1b7a3d','#0f5528','#fff','Bank'],[/gotyme/i,'#0b6b7a','#07454f','#fff','Bank'],[/shopee/i,'#cf3f1f','#a32d13','#fff','E-wallet'],[/cash|wallet/i,'#2c7a55','#1b573b','#fff','Cash on hand']];
const skin=w=>{const m=SKIN.find(x=>x[0].test(w.name));if(m)return m.slice(1);const o=Object.values(S.wallets).filter(x=>!SKIN.some(y=>y[0].test(x.name)));return[...[['#8a4f8f','#643667'],['#a8456c','#7c2d4d'],['#7a5c2e','#57401d'],['#35757c','#235157']][Math.max(0,o.indexOf(w))%4],'#fff','Wallet']};
const BILL='<span class="ic" style="--c:#5b6470"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/></svg></span>',INC='<span class="ic" style="--c:#248a3d"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></span>';
const txs=()=>Object.entries(S.items).filter(([,i])=>i.done&&!i.gone).map(([id,i])=>({...i,id,day:i.paid||i.date||''})).sort((a,b)=>b.day.localeCompare(a.day)||n(b.on)-n(a.on));
const txrow=i=>{const w=S.wallets[i.from]?.name;return `<div class="row">${i.kind==='spend'?icon(i.cat):i.kind==='income'?INC:BILL}<button class="in" data-e="${esc(i.id)}"><span><span class="nm">${esc(i.name)}</span><small>${w?(i.kind==='income'?'Into ':'From ')+esc(w):'Wallet not set, tap to add'}</small></span><span class="${i.kind==='income'?'plus':''}">${i.kind==='income'?'+':'−'}${peso(i.amount)}</span></button></div>`};
const check='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.3 3.3L13 4.8"/></svg>';
const wname=i=>i.done&&(S.wallets[i.from]?.name||'');
function row(i){
  const t=today(),g=i.due?gap(t,i.due):0,late=i.kind==='bill'&&!i.done&&i.due&&g<0;
  const when=!i.due?'':late?`Overdue, was due ${nice(i.due)}`:!i.done&&g===0?'Due today':!i.done&&g===1?'Due tomorrow':!i.done&&g<=7?`Due in ${g} days, ${nice(i.due)}`:`Due ${nice(i.due)}`;
  const sub=[when,i.date&&nice(i.date),i.cat&&i.cat!==i.name&&i.cat,wname(i)&&(i.kind==='income'?'Into ':'Paid from ')+wname(i),i.note].filter(Boolean).join(' · ');
  return `<div class="row ${i.done&&i.kind!=='spend'?'on':''} ${late?'late':''}">${i.kind==='spend'?icon(i.cat):`<button class="tick" data-k="${esc(i.id)}" aria-pressed="${!!i.done}" aria-label="${i.kind==='income'?'Received':'Paid'}: ${esc(i.name)}"><i>${i.done?check:''}</i></button>`}<button class="in" data-e="${esc(i.id)}"><span><span class="nm">${esc(i.name)}</span>${sub?`<small>${esc(sub)}</small>`:''}</span><span>${i.kind==='income'?'+':''}${peso(i.amount)}</span></button></div>`;
}
const line=(a,b,sub,data='')=>`<div class="row"><${data?'button':'div'} class="in" ${data}><span>${esc(a)}${sub?`<small>${esc(sub)}</small>`:''}</span><span>${b}</span></${data?'button':'div'}></div>`;
const none=t=>`<p class="pad soft">${t}</p>`;

function draw(){if(!ready)return;veil=!!S.look.hide;try{paint()}finally{veil=false}}
function paint(){
  theme();
  const t=today(),cur=friday(t),next=plus(cur,7),tm=cur.slice(0,7),L=S.look;
  const near=[...monthItems(shift(tm,-1)),...monthItems(tm),...monthItems(shift(tm,1))];
  const due=near.filter(i=>i.kind==='bill'&&!i.done&&i.payday<=cur),have=total(Object.values(S.wallets)),safe=have-total(due),days=Math.max(1,gap(t,next));
  const spentNow=total(near,i=>i.kind==='spend'&&i.date===t),perDay=Math.max(0,(safe+spentNow)/days),leftToday=perDay-spentNow;
  const h=new Date().getHours();
  $('hi').textContent='Total money';$('who').textContent=L.name;
  $('day').textContent=`Good ${h<12?'morning':h<18?'afternoon':'evening'} · ${D(t).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}`;
  const held=total(due),free=have>0?Math.max(0,Math.min(1,safe/have)):0;
  $('tot').textContent=peso(have);$('held').textContent=peso(held);$('safe').textContent=peso(Math.abs(safe));
  $('per').textContent=safe<0?`Short before ${nice(next)}`:`Safe to spend`;
  $('ring').setAttribute('aria-label',`${Math.round(free*100)}% of your money is free to spend`);$('ring').firstChild.style.width=free*100+'%';
  $('eye').innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 12C5 7.500 8.300 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-5.800 6.500-9.500 6.500S5 16.500 2.500 12Z"/><circle cx="12" cy="12" r="3"/>${L.hide?'<path d="M4 20L20 4"/>':''}</svg>`;$('eye').setAttribute('aria-label',L.hide?'Show amounts':'Hide amounts');
  // This payday week, Friday to Thursday: what really came in and went out
  const moved=txs(),wd=[...Array(7)].map((_,k)=>{const d=plus(cur,k),l=moved.filter(i=>i.day===d);return{d,i:total(l,x=>x.kind==='income'),o:total(l,x=>x.kind!=='income')}}),top=Math.max(1,...wd.flatMap(x=>[x.i,x.o])),wi=wd.reduce((s,x)=>s+x.i,0),wo=wd.reduce((s,x)=>s+x.o,0);
  const hi=v=>v?`height:${L.hide?50:Math.max(4,v/top*100)}%`:'display:none';
  $('week').innerHTML=`<div class="sum">${[['In',wi],['Out',wo],['Left',wi-wo]].map(([k,v])=>`<div><span class="soft">${k}</span><b class="${v<0&&!L.hide?'neg':''}">${peso(v)}</b></div>`).join('')}</div><div id="bars">${wd.map(x=>`<div class="${x.d===t?'now':''}" role="img" aria-label="${nice(x.d)}: in ${peso(x.i)}, out ${peso(x.o)}"><span class="b"><i style="${hi(x.i)}"></i><i class="o" style="${hi(x.o)}"></i></span>${D(x.d).toLocaleDateString('en-US',{weekday:'short'})}</div>`).join('')}</div><div class="key"><span>Money in</span><span class="o">Money out</span></div>`;
  const claimed=S.days.includes(t);let run=0;for(let d=claimed?t:plus(t,-1);S.days.includes(d);d=plus(d,-1))run++;
  const wk=[...Array(7)].map((_,k)=>`<i class="${S.days.includes(plus(t,k-6))?'y':''}"></i>`).join('');
  $('ava').innerHTML=logo(L.logo);
  $('gift').innerHTML=`<svg style="width:34px;height:34px;flex:none" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="48" fill="var(--ac)"/>${claimed?'<path d="M-20 1L-6 15 21-13" fill="none" stroke="var(--on)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>':'<path d="M-24-12H24V-1H-24ZM-20 4H-3V25H-20ZM3 4H20V25H3ZM0-13C-22-14-16-33-6-27-2-24 0-18 0-13 0-18 2-24 6-27 16-33 22-14 0-13Z" fill="var(--on)"/>'}</svg><span>${claimed?`<b>${leftToday>=0?`${peso(leftToday)} left for today`:`${peso(-leftToday)} over for today`}</b><span class="soft">${run} day${run>1?'s':''} in a row</span><span class="week">${wk}</span>`:`<b>Your daily welcome is here</b><span class="soft">Tap to see today’s spending allowance</span>`}</span>`;
  $('wal').innerHTML=Object.entries(S.wallets).map(([id,w])=>{const[c,d,t,k]=skin(w);return `<button data-w="${esc(id)}" style="--c:${c};--d:${d};--t:${t}">${wicon(w)}<span class="wn">${esc(w.name)}<small>${k}</small></span><span class="wb"><b>${peso(w.amount)}</b><small>${n(w.amount)<0&&!L.hide?'Below zero, tap to fix':'Balance'}</small></span></button>`}).join('')||'<p class="soft">No wallets yet.</p>';
  const soon=near.filter(i=>i.kind==='bill'&&!i.done&&i.due&&i.due<=plus(t,10)).sort((a,b)=>a.due.localeCompare(b.due));
  $('soon').innerHTML=soon.map(row).join('')||none('Nothing due in the next 10 days.');
  const sp=near.filter(i=>i.kind==='spend'&&i.date===t);
  $('spent').innerHTML=sp.map(row).join('')||none('Nothing spent yet today.');
  const loose=total(due,i=>!i.to?.startsWith('d:')&&!i.to?.startsWith('g:')),debt=total(Object.values(S.debts));
  $('owe').innerHTML=`<div class="pad"><p class="big">${peso(loose+debt)}</p><p class="soft">everything you owe right now</p></div>`+line('Unpaid bills this payday',peso(loose))+Object.values(S.debts).map(d=>line(d.name,peso(d.amount),d.note)).join('');
  // Transactions
  const all=txs();$('recent').innerHTML=all.slice(0,5).map(txrow).join('')||none('Payments and spending will show here.');$('more').hidden=!all.length;
  if(txw&&txw!=='-'&&!S.wallets[txw])txw='';
  $('chips').innerHTML=[['','All'],...Object.entries(S.wallets).map(([k,w])=>[k,w.name]),...(all.some(i=>!S.wallets[i.from])?[['-','Not set']]:[])].map(([k,l])=>`<button data-f="${esc(k)}" aria-pressed="${k===txw}">${esc(l)}</button>`).join('');
  const fl=all.filter(i=>!txw||(txw==='-'?!S.wallets[i.from]:i.from===txw)),dy={};fl.forEach(i=>(dy[i.day]=dy[i.day]||[]).push(i));
  $('txsum').innerHTML=`<div><span class="soft">Money out</span><b>${peso(total(fl,i=>i.kind!=='income'))}</b></div><div><span class="soft">Money in</span><b>${peso(total(fl,i=>i.kind==='income'))}</b></div>`;
  $('txlist').innerHTML=Object.entries(dy).map(([k,l])=>`<h3>${!k?'Earlier, no date':k===t?'Today':k===plus(t,-1)?'Yesterday':nice(k)}</h3><div class="card">${l.map(txrow).join('')}</div>`).join('')||`<div class="card" style="margin-top:16px">${none('Nothing from this wallet yet.')}</div>`;
  // Month
  shown=monthItems(month);const mi=shown;
  $('mon').textContent=D(month+'-01').toLocaleDateString('en-US',{month:'long',year:'numeric'});
  const inc=total(mi,i=>i.kind==='income'),out=total(mi,i=>i.kind!=='income');
  $('sum').innerHTML=sums(inc,out,mi).map(([a,b])=>`<div><span class="soft">${a}</span><b class="${b<0?'neg':''}">${peso(b)}</b></div>`).join('');
  const cats={};mi.filter(i=>i.kind==='spend').forEach(i=>cats[i.cat||'Other']=(cats[i.cat||'Other']||0)+n(i.amount));
  const cl=Object.entries(cats).sort((a,b)=>b[1]-a[1]);
  const ct=cl.reduce((s,c)=>s+c[1],0);let at=0;const arc=2*Math.PI*38;
  $('cats').innerHTML=cl.length&&ct>0?`<h3>Spending</h3><div class="card"><svg class="don" viewBox="-50 -50 100 100" role="img" aria-label="Spending by category">${cl.map(([c,v])=>{const f=v/ct*arc,g=cl.length>1?1.2:0,s=`<circle r="38" fill="none" stroke="${(CAT[c]||CAT.Other)[0]}" stroke-width="13" stroke-dasharray="${Math.max(.6,f-g)} ${arc}" stroke-dashoffset="${-at}" transform="rotate(-90)"/>`;at+=f;return s}).join('')}<text y="3" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">${peso(ct)}</text><text y="14" text-anchor="middle" font-size="7.5" fill="var(--soft)">spent</text></svg>${cl.map(([c,v])=>`<div class="row">${icon(c)}<div class="in"><span>${esc(c)}<small>${Math.round(v/ct*100)}%</small></span><span>${peso(v)}</span></div></div>`).join('')}</div>`:'';
  const lim=S.limits||{},cap=n(lim.all),fr=fridays(month),end=plus(fr[fr.length-1],6),nowM=month===tm,left=cap-ct,dl=Math.max(1,gap(t,end)+1),pc=cap?ct/cap:0,GA=Math.PI*40,lc=Object.keys(CAT).filter(c=>n(lim[c]));
  $('bud').innerHTML=`<h3>Spending budget${cap||lc.length?'<button class="txt" id="setB">Edit</button>':''}</h3>`+(cap||lc.length?`<div class="card">${cap?`<div class="pad"><svg class="gau" viewBox="-50 -46 100 54" role="img" aria-label="${Math.round(pc*100)}% of the budget spent"><path d="M-40 0A40 40 0 0 1 40 0" fill="none" stroke="var(--fill)" stroke-width="10" stroke-linecap="round"/>${pc>0?`<path d="M-40 0A40 40 0 0 1 40 0" fill="none" stroke="${pc>1?'var(--red)':'var(--ac)'}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${Math.min(1,pc)*GA} 999"/>`:''}<text y="-9" text-anchor="middle" font-size="17" font-weight="700" fill="var(--ink)">${Math.round(pc*100)}%</text><text y="2" text-anchor="middle" font-size="6.500" fill="var(--soft)">spent of ${peso(cap)}</text></svg><div class="two q"><div><span>${left<0?'Over budget':'Left'}</span><b class="${left<0?'neg':''}">${peso(Math.abs(left))}</b></div><div><span>${nowM?'Per day':'Spent'}</span><b>${peso(nowM?Math.max(0,left)/dl:ct)}</b></div></div></div>`:''}${lc.map(c=>{const v=cats[c]||0,o=v>lim[c];return `<div class="row">${icon(c)}<div class="in"><span>${c}<small class="${o?'neg':''}">${peso(v)} of ${peso(lim[c])}${o?' · over':''}</small><span class="lim"><i style="--c:${o?'var(--red)':CAT[c][0]};width:${Math.min(100,v/lim[c]*100)}%"></i></span></span></div></div>`}).join('')}</div>`:`<button class="card pad go" id="setB" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left"><span style="flex:1"><b style="font-weight:600">Set a monthly budget</b><br><span class="soft">See how much you can still spend each day</span></span></button>`);
  $('setB').onclick=()=>ask('Monthly budget',[{k:'all',l:'All spending',t:'num',v:lim.all||'',opt:1},...Object.keys(CAT).map(c=>({k:c,l:c,t:'num',v:lim[c]||'',opt:1}))],v=>change(()=>S.limits=Object.fromEntries(Object.entries(v).filter(x=>x[1]>0)),'Budget saved'),null,'<p class="soft" style="padding:10px 16px 0">Only everyday spending counts here, not your bills. Leave a box empty for no limit.</p>');
  let acc=0;
  $('list').innerHTML=fridays(month).map(f=>{const l=mi.filter(i=>i.payday===f);if(!l.length)return'';const a=total(l,i=>i.kind==='income'),x=a-total(l,i=>i.kind!=='income');acc+=x;
    return `<h3>${nice(f)} payday</h3><div class="card">${l.map(row).join('')}<div class="foot">${a?`<span class="${x<0?'neg':''}">${x<0?'Short':'Left'} <b>${peso(Math.abs(x))}</b></span><span class="soft">With earlier weeks ${peso(acc)}</span>`:`<span>Still to pay <b>${peso(total(l,i=>i.kind==='bill'&&!i.done))}</b></span>`}</div></div>`}).join('')||none('Nothing here yet for this month.');
  // Plan
  $('goals').innerHTML=`<h3 style="margin-top:4px">Savings goals<button class="txt" data-add="goal">Add</button></h3>`+(Object.entries(S.goals).map(([id,g])=>{const s=saved(id),w=n(g.amount)?Math.min(100,s/n(g.amount)*100):0;return `<button class="card pad" style="display:block;width:100%;text-align:left;margin-bottom:10px" data-g="${esc(id)}"><span style="font-weight:600" class="txt">${esc(g.name)}</span><p class="big" style="margin-top:4px">${peso(s)}</p><span class="bar" style="display:block;margin:10px 0"><i style="width:${w}%"></i></span><span class="soft">${n(g.amount)?`${peso(Math.max(0,g.amount-s))} to go to reach ${peso(g.amount)}`:'Tap to set your target'}</span></button>`}).join('')||`<div class="card">${none('No goals yet.')}</div>`);
  $('debts').innerHTML=Object.entries(S.debts).map(([id,d])=>line(d.name,peso(d.amount),d.note,`data-d="${esc(id)}"`)).join('')||none('No debts listed.');
  $('tpls').innerHTML=Object.entries(S.bills).sort((a,b)=>(a[1].weekly?0:n(a[1].day))-(b[1].weekly?0:n(b[1].day))).map(([id,b])=>line(b.name,peso(b.amount),(b.weekly?'Every Friday':n(b.day)>30?'Month-end':'Every month, day '+n(b.day))+(n(b.early)?', set aside a week early':''),`data-b="${esc(id)}"`)).join('')||none('No repeating bills yet.');
  $('sal').innerHTML=`<span class="in"><span>Friday salary<small>${n(S.pay.extra)?`plus ${peso(S.pay.extra)} around day ${n(S.pay.extraDay)}`:'Tap to edit'}</small></span><span>${peso(S.pay.salary)}</span></span>`;
  // Style
  $('me').innerHTML=logo(L.logo)+`<span><b style="font-size:calc(21px*var(--z));font-weight:600">${esc(L.name)}</b><br><span class="soft">Change your name</span></span>`;
  const C=['#b83b6a','#0a66d8','#0b7a75','#c2255c','#d9480f','#6b4e9b','#a07800','#3a3a3c'],own=!C.includes(L.color);
  $('cols').innerHTML=C.map(c=>`<button style="background:${c}" data-c="${c}" aria-label="Colour ${c}" aria-pressed="${c===L.color}"></button>`).join('')+`<input type="color" id="own" aria-label="Pick your own colour" value="${esc(L.color)}">`;
  $('logos').innerHTML=Object.keys(LOGO).map(k=>`<button class="logo" data-l="${k}" aria-label="Logo ${k}" aria-pressed="${k===L.logo}">${logo(k)}</button>`).join('');
  const seg={size:[['s','Small'],['m','Medium'],['l','Large'],['xl','Extra']],font:[['system','Standard'],['round','Rounded'],['serif','Serif']],hello:[['on','On'],['off','Off']],mode:[['auto','Auto'],['light','Light'],['dark','Dark']],fx:[['on','On'],['off','Off']]};
  document.querySelectorAll('.seg').forEach(e=>{const k=e.dataset.s;e.innerHTML=seg[k].map(([v,t])=>`<button data-v="${v}" aria-pressed="${(L[k]||(k==='size'?'m':'on'))===v}">${t}</button>`).join('')});
  $('where').textContent=db?'Saved privately in your Claude account.':'Saved only on this phone. Back up before you change phones or delete the app.';
}
const sums=(inc,out,mi)=>[['Income',inc],['Going out',out],inc?['Left',inc-out]:['To pay',total(mi,i=>i.kind==='bill'&&!i.done)]];
function go(t){tab=t;for(const e of document.querySelectorAll('.tab'))e.hidden=e.id!=='t-'+t;for(const b of document.querySelectorAll('[data-t]'))b.dataset.t===t?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');scrollTo(0,0);bar()}
const bar=()=>{$('top').textContent=tab==='month'?$('mon').textContent:{today:'Today',plan:'Plan',me:'Settings',tx:'Transactions'}[tab];$('top').classList.toggle('on',scrollY>52)};
addEventListener('scroll',bar,{passive:true});
if(navigator.standalone)document.documentElement.classList.add('sa');

// Saving: every change is one step, and Undo puts the last step back.
let chain=Promise.resolve();
function store(){
  const s=JSON.stringify(S);
  if(db)chain=chain.then(()=>db.doc('state/main').set(JSON.parse(s))).catch(()=>toast('That didn’t save. Check your connection and try again.'));
  else try{localStorage.setItem(KEY,s)}catch{toast('This browser is blocking storage, so changes won’t be kept.')}
}
function change(f,msg){const before=JSON.stringify(S);f();store();draw();if(msg)toast(msg,before)}
let tt;function toast(m,before){$('toast').hidden=false;$('toast').firstChild.textContent=m;$('toast').lastChild.hidden=!before;last=before;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,6000)}
$('toast').lastChild.onclick=()=>{$('toast').hidden=true;if(last){S=JSON.parse(last);store();draw()}};
// nb: remember the wallet but leave its balance alone
function money(i,k){
  const w=!i.nb&&S.wallets[i.from];if(w)w.amount=r2(n(w.amount)+k*(i.kind==='income'?1:-1)*n(i.amount));
  const d=i.hit&&S.debts[i.hit];if(d)d.amount=r2(Math.max(0,n(d.amount)-k*n(i.amount)));
}
function put(id,next){const o=S.items[id];if(o?.done&&!o.gone)money(o,-1);const{id:_,...x}=next;if(x.done&&!x.gone)money(x,1);S.items[id]=x}
const mark=(i,from=S.from)=>({...i,done:true,from,on:i.on||Date.now(),paid:i.paid||i.date||today(),hit:i.to?.startsWith('d:')?i.to.slice(2):''});

// Sheets
function ask(title,fields,ok,del,extra=''){
  act={fields,ok};$('dT').textContent=title;$('dE').textContent='';$('dS').hidden=!ok;$('dS').disabled=false;$('dS').style.opacity=1;
  $('dF').hidden=!fields.length;
  $('dF').innerHTML=fields.map(f=>f.t==='cat'?`<input type="hidden" id="f_${f.k}" value="${esc(f.v)}"><div id="cg" role="group" aria-label="Category">${Object.keys(CAT).map(c=>`<button type="button" data-cat="${c}" aria-pressed="${c===f.v}">${icon(c)}${c}</button>`).join('')}</div>`:`<label for="f_${f.k}">${f.t==='area'?`<textarea id="f_${f.k}" placeholder="${esc(f.l)}"></textarea>`:`<span>${esc(f.l)}</span>`+(f.o?`<select id="f_${f.k}">${f.o.map(([v,t])=>`<option value="${esc(v)}" ${String(v)===String(f.v??'')?'selected':''}>${esc(t)}</option>`).join('')}</select>`:`<input id="f_${f.k}" type="${f.t==='num'?'text':f.t||'text'}" ${f.t==='num'?'inputmode="decimal" placeholder="0"':''} value="${esc(f.v??'')}" autocomplete="off">`)}</label>`).join('');
  $('dX').innerHTML=extra+(del?'<button type="button" class="wide alt neg" id="dD">Delete</button>':'');
  if(del)$('dD').onclick=()=>{$('dlg').close();del()};
  if(!$('dlg').open)$('dlg').showModal();
}
$('dC').onclick=()=>$('dlg').close();
$('dlg').onclick=e=>{if(e.target===$('dlg'))$('dlg').close()};
$('form').onsubmit=e=>{
  e.preventDefault();if(!act.ok)return;const v={};
  for(const f of act.fields){let x=$('f_'+f.k).value.trim();
    if(f.t==='num'){x=x.replace(/[₱,\s]/g,'');if(x===''&&f.opt)x='0';if(x===''||!isFinite(x)||(+x<0&&!f.neg))return $('dE').textContent=`Enter a number for ${f.l.toLowerCase()}.`;x=+x}
    if(['name','payday','date'].includes(f.k)&&!x)return $('dE').textContent=`Fill in ${f.l.toLowerCase()}.`;v[f.k]=x}
  $('dlg').close();act.ok(v);
};
const NAME={k:'name',l:'Name'},AMT={k:'amount',l:'Amount',t:'num'};
const froms=()=>[...Object.entries(S.wallets).map(([k,w])=>[k,w.name]),['','Don’t change balances']];
const tos=()=>[['','Nothing else'],...Object.entries(S.goals).map(([k,g])=>['g:'+k,g.name]),...Object.entries(S.debts).map(([k,d])=>['d:'+k,d.name])];
function item(i,isNew){
  const sp=i.kind==='spend',f=sp?[{...AMT,v:i.amount},{k:'cat',l:'Category',t:'cat',v:CAT[i.cat]?i.cat:i.cat?'Other':'Food'},{k:'what',l:'What for',v:i.name===i.cat?'':i.name},{k:'date',l:'Date',t:'date',v:i.date}]:[{...NAME,v:i.name},{...AMT,v:i.amount},{k:'payday',l:'Payday week',t:'date',v:i.payday}];
  if(i.kind==='bill')f.push({k:'due',l:'Due date',t:'date',v:i.due},{k:'to',l:'Also counts for',o:tos(),v:i.to});
  if(sp||i.done||(isNew&&i.kind==='income'))f.push({k:'from',l:i.kind==='income'?'Goes into':'Paid from',o:i.done&&i.from&&!S.wallets[i.from]?[[i.from,'Choose a wallet'],...froms()]:froms(),v:i.done?i.from:S.from});
  if(!sp&&i.done)f.push({k:'paid',l:i.kind==='income'?'Received on':'Paid on',t:'date',v:i.paid||''});
  if(!sp)f.push({k:'note',l:'Note',v:i.note});
  const id=i.id||newId(),al=i.kind==='bill'&&!isNew&&i.due&&!window.claude?.use;
  ask(isNew?{spend:'Add spending',income:'Add income',bill:'Add bill'}[i.kind]:sp?'Edit spending':'Edit '+i.kind,f,v=>{
    if(sp){v.name=v.what||v.cat;delete v.what}
    let x={...i,...v};x.payday=friday(v.date||v.payday);
    if(i.done&&v.from!==(i.from||''))x.nb=false;if(sp)x.paid=v.date;
    if(x.done||(isNew&&i.kind!=='bill'))x=mark(x,v.from);
    if(isNew&&!sp)month=x.payday.slice(0,7);
    change(()=>{if(v.from!==undefined&&isNew)S.from=v.from;put(id,x)},'Saved')},
   isNew?null:()=>change(()=>put(id,{...i,gone:true}),'Deleted'),al?'<button type="button" class="wide alt" id="al">Add an alert to Calendar</button>':'');
  if(al)$('al').onclick=()=>calendar(i);
}
const wk=()=>{const f=friday(today());return f.slice(0,7)===month||tab!=='month'?f:fridays(month)[0]};
// A wallet added again under the same name gets its old id back, so its past payments reconnect.
function walletId(name){const k=name.trim().toLowerCase(),old=Object.keys(S.lost||{}).find(i=>S.lost[i].toLowerCase()===k&&!S.wallets[i]),slug=k.replace(/[^a-z0-9]/g,'');return old||(slug&&!S.wallets[slug]?slug:newId())}
function simple(kind,id,title){
  const set=S[kind],o=set[id]||{},goal=kind==='goals';
  ask(id?title:'Add '+title.toLowerCase(),[{...NAME,v:o.name},{...AMT,l:goal?'Target':kind==='debts'?'Still owed':'Amount now',v:id?o.amount:'',opt:goal,neg:kind==='wallets'},...(kind==='debts'?[{k:'note',l:'Note',v:o.note}]:[])],v=>change(()=>S[kind][id||(kind==='wallets'?walletId(v.name):newId())]={...o,...v},'Saved'),!id?null:kind==='wallets'?()=>ask(`Delete ${o.name}?`,[],null,()=>change(()=>{S.lost={...S.lost,[id]:o.name};delete S.wallets[id];if(S.from===id)S.from=Object.keys(S.wallets)[0]||''},`${o.name} deleted`),`<p class="soft" style="padding:4px 12px;text-align:center">You won’t be able to pay from ${esc(o.name)} anymore. Your past payments stay in Transactions.</p>`):()=>change(()=>delete S[kind][id],'Deleted'),
  id&&kind==='wallets'?'<button type="button" class="wide alt" id="seeTx">See transactions</button>':id?`<button type="button" class="wide" id="payIn">${goal?'Add savings':'Record a payment'}</button>`:'');
  if($('seeTx'))$('seeTx').onclick=()=>{$('dlg').close();txw=id;go('tx');draw()};
  if($('payIn'))$('payIn').onclick=()=>ask(goal?'Add savings':'Record a payment',[AMT,{k:'from',l:'From',o:froms(),v:S.from},{k:'note',l:'Note'}],v=>change(()=>put(newId(),mark({kind:'bill',name:o.name,payday:friday(today()),due:today(),to:(goal?'g:':'d:')+id,amount:v.amount,note:v.note},v.from)),'Saved'));
}
function tpl(id){
  const t=S.bills[id]||{};
  ask(id?'Repeating bill':'Add repeating bill',[{...NAME,v:t.name},{...AMT,v:t.amount},{k:'weekly',l:'How often',o:[['','Every month'],['1','Every Friday']],v:t.weekly?'1':''},{k:'day',l:'Due day (31 = end)',t:'num',v:t.day||1},{k:'early',l:'Pay from',o:[[0,'Payday before due'],[1,'One payday earlier']],v:n(t.early)},{k:'to',l:'Also counts for',o:tos(),v:t.to},{k:'note',l:'Note',v:t.note}],v=>{
    v.weekly=!!v.weekly;v.early=+v.early;v.day=Math.min(31,Math.max(1,Math.round(v.day)));change(()=>S.bills[id||newId()]={...t,...v},'Saved')},id?()=>change(()=>delete S.bills[id],'Deleted'):null);
}
const add={quick:()=>quick(),spend:()=>item({kind:'spend',date:today()},1),bill:()=>item({kind:'bill',payday:wk()},1),income:()=>item({kind:'income',payday:wk()},1),goal:()=>simple('goals','','Goal'),debt:()=>simple('debts','','Debt'),tpl:()=>tpl('')};
$('eye').onclick=()=>{S.look.hide=S.look.hide?0:1;store();draw()};
// Quick log: "lunch 150 gcash, grab 89" becomes entries. Worked out on this phone, nothing is sent anywhere.
const WORDS={Groceries:/grocer|palengke|market|sm\b|puregold|savemore|rice|bigas|ulam/,Transport:/grab|taxi|jeep|bus|fare|pamasahe|gas\b|gasolina|parking|toll|angkas|joyride|move ?it|tricycle/,Food:/lunch|dinner|breakfast|coffee|kape|snack|merienda|food|eat|ate\b|jollibee|mcdo|milk ?tea|pizza|restaurant|cake|almusal|hapunan|tanghalian|foodpanda/,Shopping:/shopee|lazada|shop|clothes|dress|shoes|bag\b|makeup|skincare|tiktok/,Family:/royce|school|baon|mama|momi|papa|mom\b|dad\b|kid|toy|diaper/,Health:/medicine|gamot|doctor|clinic|dentist|vitamin|pharmacy|mercury|watsons|hospital/,Fun:/movie|netflix|spotify|game|party|salon|nails|hair|spa\b|massage|gift|travel/};
const BANKS=[[/\bg ?cash\b/,'GCash',/gcash/i],[/\bmari ?ban[kg]\b/,'Maribank',/maribank|seabank/i],[/\bbdo\b/,'BDO',/bdo/i],[/\b(pay)?maya\b/,'Maya',/maya/i],[/\bbpi\b/,'BPI',/bpi/i],[/\bcash\b/,'Cash',/^cash/i]];
function parse(s){
  const t0=today(),used=new Set(),tm=friday(t0).slice(0,7);
  const bills=[shift(tm,-1),tm,shift(tm,1)].flatMap(monthItems).filter(i=>i.kind==='bill'&&!i.done&&i.due).sort((a,b)=>a.due.localeCompare(b.due));
  return s.replace(/(\d),(?=\d{3}\b)/g,'$1').split(/[,;\n]+|(?<=\d\S*(?:\s+\S+){0,3})\s+(?:and|tapos|then|plus)\s+/i).map(x=>x.trim()).filter(Boolean).map(raw=>{
    let x=' '+raw.toLowerCase()+' ',w='',day=t0;const o={raw};
    for(const[id,W]of Object.entries(S.wallets)){const nm=W.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),re=new RegExp('(?<![\\w])'+nm+'(?![\\w])');if(re.test(x)){w=id;x=x.replace(re,' ');break}}
    if(!w)for(const[re,nm,own]of BANKS)if(re.test(x)){w=Object.keys(S.wallets).find(k=>own.test(S.wallets[k].name))||'';if(!w)o.err=`Add a ${nm} wallet first`;x=x.replace(re,' ');break}
    if(/\b(yesterday|kahapon)\b/.test(x)){day=plus(t0,-1);x=x.replace(/\b(yesterday|kahapon)\b/,' ')}
    const ns=[...x.matchAll(/(?:₱|php ?|p(?=\d))?(\d+(?:\.\d+)?)( ?k\b)?( ?(?:pesos?|php)\b)?/g)],m=ns[ns.length-1];
    let amt=0;if(m){amt=r2(+m[1]*(m[2]?1000:1));x=x.slice(0,m.index)+' '+x.slice(m.index+m[0].length)}
    const inc=/\b(received|receive|income|salary|sweldo|got paid|client paid)\b/.test(x),paid=!inc&&/\b(paid|pay|bayad|nagbayad|binayaran)\b/.test(x);
    const name=x.replace(/\b(paid|pay|bayad|nagbayad|binayaran|received|receive|spent|spend|bought|from|using|with|via|for|on|in|into|to|my|the|sa|ng|ko|i|of)\b/g,' ').replace(/[^\p{L}\p{N}&'’\- ]/gu,' ').replace(/\s+/g,' ').trim();
    if(paid){const q=name.split(' ').filter(k=>k.length>2),score=b=>{const bw=b.name.toLowerCase().split(/[^\p{L}\p{N}]+/u);return q.filter(k=>bw.some(z=>z===k||(k.length>3&&z.startsWith(k)))).length},best=bills.filter(b=>!used.has(b.id)&&q.length&&score(b)===q.length)[0];if(best){used.add(best.id);o.bill=best;amt=amt||n(best.amount)}}
    o.from=w||(S.wallets[S.from]?S.from:Object.keys(S.wallets)[0]||'');
    if(!(amt>0))o.err=o.err||'Add the amount';
    const cat=Object.keys(WORDS).find(c=>WORDS[c].test(name))||'Other',title=name?name[0].toUpperCase()+name.slice(1):inc?'Income':cat;
    o.item=o.bill?{...o.bill,amount:amt,paid:day}:inc?{kind:'income',name:title,amount:amt,payday:friday(day),paid:day}:{kind:'spend',name:title,cat,amount:amt,date:day,paid:day,payday:friday(day)};
    return o});
}
function quick(){
  const box='<div id="qv"></div>';let got=[];
  ask('What did you spend?',[{k:'text',l:'Lunch 150 GCash, Grab 89 cash',t:'area'}],()=>change(()=>{for(const o of got)put(o.bill?o.bill.id:newId(),mark({...o.item,nb:false},o.from))},got.length===1?`${got[0].item.name} added`:`${got.length} entries added`),null,box);
  const look=()=>{got=parse($('f_text').value);$('dS').disabled=!got.length||got.some(o=>o.err);$('dS').style.opacity=$('dS').disabled?.4:1;
    $('qv').innerHTML=got.length?`<div class="card" style="margin-top:14px">${got.map(o=>{const i=o.item,inc=i.kind==='income',W=S.wallets[o.from]?.name||'';return `<div class="row">${inc?INC:o.bill?BILL:icon(i.cat)}<div class="in"><span>${esc(i.name)}<small class="${o.err?'neg':''}">${o.err?esc(o.err):`${o.bill?'Marks this bill paid · ':inc?'':i.cat+' · '}${inc?'Into ':'From '}${esc(W)}${i.paid!==today()?' · '+nice(i.paid):''}`}</small></span><span class="${inc?'plus':''}">${i.amount?(inc?'+':'−')+peso(i.amount):''}</span></div></div>`}).join('')}</div><p class="soft" style="padding:10px 16px 0">Check the list, then tap Save.</p>`:'<p class="soft" style="padding:10px 16px 0">Type or use the microphone on your keyboard. Put a comma between entries. Say “paid” for a bill, like “paid internet 1500 BDO”.</p>'};
  $('f_text').oninput=look;look();$('f_text').focus();
}
$('say').onclick=quick;
$('plus').onclick=()=>{ask('Add',[],null,null,'<div id="kinds"><button type="button" class="wide" data-add="quick">Type it: lunch 150 GCash</button><button type="button" class="wide alt" data-add="spend">Spending</button><button type="button" class="wide alt" data-add="bill">Bill</button><button type="button" class="wide alt" data-add="income">Income</button></div>')};
// Tapping a circle asks which wallet; tapping a filled one changes it
let paying=null,txw='';
function payFrom(i){
  paying=i;const inc=i.kind==='income',old=i.done&&!S.wallets[i.from];
  ask(inc?'Received into':'Paid from',[],null,null,`<p class="payh"><b>${peso(i.amount)}</b><span>${esc(i.name)}</span></p><div class="card">${Object.entries(S.wallets).map(([id,w])=>{const low=!inc&&!i.done&&n(w.amount)<n(i.amount);return `<div class="row">${wicon(w)}<button type="button" class="in" data-p="${esc(id)}" aria-pressed="${i.done&&i.from===id}"><span>${esc(w.name)}<small class="${low?'neg':''}">${peso(w.amount)}${low?' · not enough':''}</small></span><span class="pk">${i.done&&i.from===id?check:''}</span></button></div>`}).join('')}</div><div class="card" style="margin-top:14px"><label for="nb"><span style="flex:1">${inc?'Add it to':'Take it from'} the wallet balance</span><input type="checkbox" id="nb" class="tog" ${old||i.nb?'':'checked'}></label></div><p class="soft" style="padding:8px 16px 0">Turn this off if you already typed in your new balance.</p><button type="button" class="wide alt ${i.done?'neg':''}" data-p="">${i.done?(inc?'Mark as not received':'Mark as not paid'):'I’ll choose the wallet later'}</button>`);
}
function choose(w){
  const i=paying,nb=!$('nb').checked,inc=i.kind==='income',verb=inc?'received':'paid';$('dlg').close();
  if(!w&&i.done)return change(()=>put(i.id,{...i,done:false,from:'',hit:'',nb:false,on:0,paid:''}),`${i.name}: not ${verb} yet`);
  change(()=>{put(i.id,{...mark(i,w),nb});if(w)S.from=w},`${i.name} ${verb}${w?(inc?' into ':' from ')+S.wallets[w].name:''}`);
}
const find=id=>{const tm=friday(today()).slice(0,7);for(const m of [month,tm,shift(tm,-1),shift(tm,1)]){const i=monthItems(m).find(x=>x.id===id);if(i)return i}const i=S.items[id];if(i&&!i.gone)return{...i,id}};
document.addEventListener('click',e=>{
  if(!ready)return;const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.t){if(d.t==='tx'){txw='';draw()}go(d.t)}else if(d.add)add[d.add]();
  else if('w'in d)simple('wallets',d.w,'Wallet');else if(d.g)simple('goals',d.g,'Goal');else if(d.d)simple('debts',d.d,'Debt');else if(d.b)tpl(d.b);
  else if(d.c)change(()=>S.look.color=d.c);else if(d.l)change(()=>S.look.logo=d.l);else if(d.v){const k=b.parentNode.dataset.s;change(()=>S.look[k]=d.v);if(k==='hello'&&d.v==='on')hello(1)}
  else if(d.cat){$('f_cat').value=d.cat;for(const x of $('cg').children)x.setAttribute('aria-pressed',x===b)}
  else if(d.e||d.k){const id=d.e||d.k,i=find(id);if(!i)return;
    if(d.e)return item(i);
    if(i.kind==='spend')return item(i);
    payFrom(i)}
  else if('p'in d)choose(d.p);else if(d.f!==undefined){txw=d.f;draw()}
});
// Swipe a row left for Edit and Delete
const SW=156;let sw=null,open=null,ate=false;
const slide=(r,x)=>r.style.setProperty('--x',x+'px');
const shut=()=>{if(!open)return;const r=open;open=null;slide(r,0);setTimeout(()=>{if(open!==r)r.querySelector('.swipe')?.remove()},260)};
addEventListener('pointerdown',e=>{
  ate=false;if(e.target.closest('.swipe'))return;const r=e.target.closest('.row');
  if(open&&open!==r)shut();
  const b=r?.querySelector('[data-e],[data-d],[data-b]');if(b&&e.isPrimary&&!e.button)sw={r,b,x:e.clientX,y:e.clientY,from:open===r?-SW:0,on:false};
});
addEventListener('pointermove',e=>{
  if(!sw||!e.isPrimary)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;
  if(!sw.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){sw=null;return}if(Math.abs(dx)<10)return;sw.on=true;sw.r.classList.add('drag');
    if(!sw.r.querySelector('.swipe')){const d=document.createElement('div');d.className='swipe';d.innerHTML='<button type="button" data-sw="edit">Edit</button><button type="button" data-sw="del">Delete</button>';sw.r.append(d)}}
  sw.at=Math.max(-SW-24,Math.min(0,sw.from+dx));slide(sw.r,sw.at);
});
const drop=()=>{if(!sw)return;const s=sw;sw=null;if(!s.on)return;s.r.classList.remove('drag');ate=true;setTimeout(()=>ate=false,350);open=s.r;if(s.at<(s.from?-SW*.75:-SW*.3))slide(s.r,-SW);else shut()};
addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
addEventListener('click',e=>{
  const s=e.target.closest('[data-sw]'),r=e.target.closest('.row');
  if(!s){if(ate||(open&&open===r)){e.stopPropagation();e.preventDefault();if(!ate)shut();ate=false}return}
  e.stopPropagation();const b=r.querySelector('[data-e],[data-d],[data-b]'),d=b.dataset;shut();
  if(s.dataset.sw==='edit')return b.click();
  if(d.e){const i=find(d.e);if(i)change(()=>put(d.e,{...i,gone:true}),`${i.name} deleted`)}
  else{const k=d.d?'debts':'bills',id=d.d||d.b,nm=S[k][id].name;change(()=>delete S[k][id],`${nm} deleted`)}
},true);
$('cols').addEventListener('change',e=>{if(e.target.id==='own')change(()=>S.look.color=e.target.value)});
$('gift').onclick=()=>{if(!S.days.includes(today()))change(()=>{S.days=[...S.days,today()].slice(-400)});else add.spend()};
$('prev').onclick=()=>{month=shift(month,-1);draw();bar()};$('next').onclick=()=>{month=shift(month,1);draw();bar()};
$('sal').onclick=()=>ask('Salary',[{k:'salary',l:'Friday salary',t:'num',v:S.pay.salary},{k:'extra',l:'Monthly extra',t:'num',v:S.pay.extra},{k:'extraDay',l:'Extra arrives on day',t:'num',v:S.pay.extraDay}],v=>change(()=>{v.extraDay=Math.min(28,Math.max(1,Math.round(v.extraDay)));Object.assign(S.pay,v)},'Saved'));
$('me').onclick=()=>ask('Your name',[{...NAME,v:S.look.name}],v=>change(()=>S.look.name=v.name.slice(0,20),'Saved'));

// Files
async function give(name,type,data){
  const f=new File([data],name,{type});
  try{if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000);
}
$('exp').onclick=async()=>{const s=JSON.stringify(S);if(!window.claude?.use)return give('my-budget-backup.json','application/json',s);try{await navigator.clipboard.writeText(s);toast('Backup copied. Paste it into Notes to keep it.')}catch{toast('Couldn’t copy the backup.')}};
function restore(s){let x;try{x=JSON.parse(s)}catch{}
  if(!x||!['wallets','bills','items'].every(k=>x[k]&&typeof x[k]==='object'))return toast('That isn’t a budget backup, so nothing changed.');
  const f=fresh();const mine=S.lock,empty=!ready;ready=true;change(()=>{S={...f,...x,lock:mine||x.lock,look:{...f.look,...x.look},pay:{...f.pay,...x.pay}};if(!x.look?.brand)delete S.look.brand;if(!x.look?.rose)delete S.look.rose;brand()},'Your budget is restored');if(!S.lock)delete S.lock;if(empty){last='';$('toast').hidden=true;locked=false;gate().then(()=>toast('Your budget is restored'))}}
const imp=()=>{ask('Restore a backup',[{k:'text',l:'Paste your backup here',t:'area'}],v=>restore(v.text),null,'<label class="card" style="margin-top:14px"><span>Or pick the file</span><input type="file" id="file" accept=".json,application/json"></label>');$('file').onchange=async e=>{const f=e.target.files[0];if(f){const s=await f.text();$('dlg').close();restore(s)}}};
$('imp').onclick=imp;
function calendar(i){
  const z=d=>d.replace(/-/g,''),q=s=>s.replace(/([\\;,])/g,'\\$1').replace(/\n/g,' ');
  give('due-alert.ics','text/calendar',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//My Budget//EN','BEGIN:VEVENT','UID:'+i.id+'@my-budget','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART:'+z(i.due)+'T090000','DTEND:'+z(i.due)+'T093000','SUMMARY:'+q(`${i.name} due, ${peso(i.amount)}`),...[3,2].flatMap(k=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+q(i.name+' due soon'),`TRIGGER:-P${k}D`,'END:VALARM']),'END:VEVENT','END:VCALENDAR',''].join('\r\n'));
}
$('pic').onclick=()=>{
  const c=document.createElement('canvas'),x=c.getContext('2d'),W=1080,H=1350,ff=getComputedStyle(document.body).fontFamily;c.width=W;c.height=H;
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#101014');g.addColorStop(1,S.look.color);x.fillStyle=g;x.fillRect(0,0,W,H);
  x.fillStyle='#fff';
  const T=(s,X,Y,z,w=400,a='left')=>{x.font=`${w} ${z}px ${ff}`;x.textAlign=a;x.fillText(s,X,Y)};
  T(`${S.look.name} Budget Tracker`,80,170,44,600);T($('mon').textContent,80,260,80,700);
  const mi=shown,inc=total(mi,i=>i.kind==='income'),out=total(mi,i=>i.kind!=='income');let y=470;
  for(const[a,b]of sums(inc,out,mi)){T(a,80,y,46);T(peso(b),1000,y,64,700,'right');y+=105}
  y+=40;T('Biggest bills',80,y,40,600);y+=74;
  for(const i of mi.filter(i=>i.kind==='bill').sort((a,b)=>b.amount-a.amount).slice(0,6)){T(i.name,80,y,38);T(peso(i.amount),1000,y,38,600,'right');y+=66}
  const url=c.toDataURL('image/png');
  if(window.claude?.use){ask('Your month',[],null,null,`<img alt="Month summary" src="${url}" style="width:100%;border-radius:18px"><p class="soft" style="padding-top:10px">Press and hold the picture, or take a screenshot, to keep it.</p>`);return}
  c.toBlob(b=>give('my-month.png','image/png',b));
};

// Welcome: the name writes itself like a signature, at most once an hour
let bye=()=>{};
function hello(force){
  const e=$('hello');let at=0;try{at=+localStorage.getItem('hello-at')||0}catch{}
  if(!force&&(S.look.hello==='off'||Date.now()-at<36e5))return Promise.resolve();
  try{localStorage.setItem('hello-at',Date.now())}catch{}
  const nm=S.look.name||'Reen';$('hn').textContent=nm;$('hn').style.fontSize=`min(150px,${Math.round(150/Math.max(4,nm.length))*1.05}vw)`;
  e.hidden=false;e.classList.remove('out','play');
  return new Promise(ok=>{let done=0;bye=()=>{if(done)return;done=1;e.classList.add('out');setTimeout(()=>{e.hidden=true;ok()},450)};
    const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
    Promise.race([document.fonts?.load?.('60px Signature',nm).catch(()=>{}),new Promise(z=>setTimeout(z,700))]).then(()=>{void e.offsetWidth;e.classList.add('play');setTimeout(bye,calm?1200:2500)})});
}
$('hello').onclick=()=>bye();
// Passcode: covers the app on this device. Only a salted hash is kept, never the code itself.
let locked=false,away=0,typed=null;
const LK='reen-tries',enc=b=>btoa(String.fromCharCode(...new Uint8Array(b))),wait=ms=>new Promise(z=>setTimeout(z,ms));
async function digest(code,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveBits']);return enc(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:250000,salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0))},k,256))}
const page=(t,p,b)=>{$('lT').textContent=t;$('lP').textContent=p;$('lB').innerHTML=b};
const press=(ids)=>new Promise(ok=>ids.forEach(i=>$(i).onclick=()=>ok(i)));
// Resolves to six digits, or to '' when the bottom-left link is used
function enter(t,p,link=''){
  let v='';page(t,p,`<div id="dots">${'<i></i>'.repeat(6)}</div><div id="keys">${[1,2,3,4,5,6,7,8,9].map(k=>`<button type="button" data-n="${k}">${k}</button>`).join('')}<button type="button" class="x txt" data-n="link" ${link?'':'style="visibility:hidden"'}>${link}</button><button type="button" data-n="0">0</button><button type="button" class="x txt" data-n="del" aria-label="Delete digit">Delete</button></div>`);
  return new Promise(ok=>{typed=k=>{if(k==='link'){typed=null;return ok('')}if(k==='del')v=v.slice(0,-1);else if(v.length<6)v+=k;[...$('dots').children].forEach((d,i)=>d.classList.toggle('y',i<v.length));if(v.length===6){typed=null;setTimeout(()=>ok(v),120)}}});
}
$('lB').addEventListener('click',e=>{const k=e.target.closest('[data-n]')?.dataset.n;if(k&&typed)typed(k)});
addEventListener('keydown',e=>{if(!locked||!typed)return;if(/^\d$/.test(e.key)){e.preventDefault();typed(e.key)}else if(e.key==='Backspace'){e.preventDefault();typed('del')}});
$('lock').addEventListener('cancel',e=>e.preventDefault());
const shake=()=>{const d=$('lB');d.classList.remove('shake');void d.offsetWidth;d.classList.add('shake')};
async function create(change){
  let note='Choose 6 digits that only you know.';
  for(;;){
    const one=await enter(change?'New passcode':'Create a passcode',note,change?'Cancel':'');if(!one)return false;
    if(/^(\d)\1+$/.test(one)||'01234567890 09876543210'.includes(one)){note='That one is too easy to guess. Try another.';shake();continue}
    if(await enter('Enter it again','Type the same 6 digits.')!==one){note='Those didn’t match. Start again.';shake();continue}
    page('One moment…','','');
    const abc='ABCDEFGHJKMNPQRSTUVWXYZ23456789',rec=[...crypto.getRandomValues(new Uint8Array(12))].map(x=>abc[x%abc.length]).join(''),salt=enc(crypto.getRandomValues(new Uint8Array(16)));
    S.lock={s:salt,h:await digest(one,salt),r:await digest(rec,salt)};store();try{localStorage.removeItem(LK)}catch{}
    const shown=rec.match(/.{4}/g).join('-');
    page('Save your recovery code','If you forget your passcode, this is the only way back in. Keep it somewhere safe.',`<div id="rec">${shown}</div><button type="button" class="wide alt" id="rc">Copy code</button><br><button type="button" class="wide" id="rd">I saved it</button>`);
    while(await press(['rc','rd'])==='rc'){try{await navigator.clipboard.writeText('Reen recovery code: '+shown);$('rc').textContent='Copied'}catch{$('rc').textContent='Press and hold the code to copy'}}
    return true;
  }
}
async function askCode(link='Forgot?'){
  let note='Enter your passcode';
  for(;;){
    let T={n:0,u:0};try{T=JSON.parse(localStorage.getItem(LK))||T}catch{}
    while(T.u>Date.now()){page('Too many tries',`Try again in ${Math.ceil((T.u-Date.now())/1000)} seconds.`,'');await wait(1000)}
    const code=await enter('Reen is locked',note,link);
    if(!code){
      if(link!=='Forgot?')return false;
      page('Recovery code','Type the code you saved when you made your passcode.','<input id="ri" aria-label="Recovery code" autocomplete="off" autocapitalize="characters" spellcheck="false"><br><button type="button" class="wide" id="rg">Continue</button><br><button type="button" class="wide alt" id="rb">Back</button>');
      if(await press(['rg','rb'])==='rb')continue;
      const x=$('ri').value.toUpperCase().replace(/[^A-Z0-9]/g,'');
      if(await digest(x,S.lock.s)===S.lock.r)return create();
      note='That recovery code isn’t right.';
    }else{
      if(await digest(code,S.lock.s)===S.lock.h){try{localStorage.removeItem(LK)}catch{}return true}
      note='Wrong passcode. Try again.';
    }
    T.n++;if(T.n>=5)T.u=Date.now()+Math.min(3600,30*2**(T.n-5))*1000;try{localStorage.setItem(LK,JSON.stringify(T))}catch{}shake();
  }
}
async function gate(job){
  if(locked||db)return;locked=true;if(!$('lock').open)$('lock').showModal();$('lock').focus();
  await (job?job():S.lock?askCode():create());
  $('lock').close();locked=false;away=0;
}
// A device with no budget on it shows only this, never the app
function stranger(){locked=true;$('lock').showModal();page('This is a private tracker','There is no budget saved on this device, so there is nothing to see here.','<button type="button" class="wide alt" id="own1">I’m the owner, restore my backup</button>');$('own1').onclick=imp}
$('lkNow').onclick=()=>gate();
$('lkNew').onclick=async()=>{let ok=false;await gate(async()=>{if(await askCode('Cancel'))ok=await create(true)});if(ok)toast('Your passcode is changed')};
// A link can carry entries after "#in=" (never sent to a server). Nothing is saved until she taps Save.
// Steps: pay {id,n,a,w,d} marks a planned bill or salary; spend/income {n,a,w,d,c} adds one; set {w,a} types in a wallet balance.
function inbox(has){
  const m=location.hash.match(/^#in=([\w-]+)$/);if(!m)return false;
  history.replaceState(null,'',location.pathname);let p;
  try{p=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))}catch{}
  const wal=k=>S.wallets[k]?k:Object.keys(S.wallets).find(i=>S.wallets[i].name.toLowerCase()===String(k).toLowerCase())||'',day=/^\d{4}-\d\d-\d\d$/;
  const ok=p&&typeof p.k==='string'&&Array.isArray(p.s)&&p.s.length&&p.s.length<40&&p.s.every(x=>['pay','spend','income','set'].includes(x.t)&&typeof x.a==='number'&&isFinite(x.a)&&(x.t==='set'||(x.a>0&&day.test(x.d))));
  const say=(t,x)=>{ask(t,[],null,null,`<p class="soft" style="padding:6px 12px 14px;text-align:center">${x}</p>`);return true};
  if(!has)return say('Open this in Safari','Your budget isn’t in this browser, so nothing was added. Open the link in Safari, where your numbers are.');
  if(!ok)return say('That link didn’t work','Nothing was added. Ask for a new one.');
  if((S.seen||[]).includes(p.k))return say('Already added','These entries are already in Reen, so nothing was added twice.');
  const miss=p.s.find(x=>!wal(x.w));if(miss)return say(`No ${esc(miss.w)} wallet`,'Add that wallet first, then open the link again. Nothing was added.');
  const line=x=>{const W=S.wallets[wal(x.w)],inc=x.t==='income'||/_(salary|extra)$/.test(x.id||'');return `<div class="row">${x.t==='set'?wicon(W):inc?INC:x.t==='spend'?icon(x.c):BILL}<div class="in"><span>${esc(x.t==='set'?W.name+' balance':x.n)}<small>${x.t==='set'?'Set to match your bank':(inc?'Into ':'From ')+esc(W.name)+' · '+nice(x.d)}</small></span><span class="${inc?'plus':''}">${x.t==='set'?'':inc?'+':'−'}${peso(x.a)}</span></div></div>`};
  ask('Add to Reen?',[],()=>change(()=>{
    for(const x of [...p.s].sort((a,b)=>(a.t==='set')-(b.t==='set'))){const k=wal(x.w);
      if(x.t==='set'){S.wallets[k].amount=x.a;continue}
      const i=x.t==='pay'?find(x.id):null,base=i||{kind:x.t==='spend'?'spend':x.t==='income'||/_(salary|extra)$/.test(x.id||'')?'income':'bill',name:String(x.n),payday:friday(x.d)};
      const y={...base,amount:x.a,nb:false,paid:x.d,on:Date.now()};if(x.t==='spend'){y.date=x.d;y.cat=CAT[x.c]?x.c:'Other'}
      put(i?i.id:newId(),mark(y,k))}
    S.seen=[...(S.seen||[]),p.k].slice(-60)},'Added to Reen'),null,`<div class="card">${p.s.map(line).join('')}</div><p class="soft" style="padding:10px 16px 0">Check the list, then tap Save.</p>`);
  return true;
}
// Another tab may have saved something newer
function reload(){if(db||!ready||$('dlg').open)return;try{const s=localStorage.getItem(KEY);if(s)S=JSON.parse(s)}catch{}draw()}
addEventListener('hashchange',()=>{if(ready&&!locked&&!db&&location.hash.startsWith('#in=')){let s;try{s=localStorage.getItem(KEY)}catch{}inbox(!!s)}});
addEventListener('storage',e=>{if(e.key===KEY)reload()});
async function start(){
  go('today');
  if(window.claude?.use){
    $('sec').hidden=true;
    const slow=setTimeout(()=>{if(!ready)$('per').textContent='Taking a while to load. Check your connection.'},10000);
    try{db=await window.claude.use('db')}catch{}
    if(!db){clearTimeout(slow);$('per').textContent='Sign in to Claude to open your budget.';return}
    db.doc('state/main').onSnapshot(s=>{clearTimeout(slow);if(s.exists){S=JSON.parse(JSON.stringify(s.data()));brand()}else if(s.metadata?.fromCache)return;const first=!ready;ready=true;draw();if(first)hello()},()=>{if(!ready)$('per').textContent='Your budget couldn’t load. Reopen the page.'});
    return;
  }
  let s=null;try{s=localStorage.getItem(KEY);if(s)S=JSON.parse(s);navigator.storage?.persist?.()}catch{}
  if(s&&!(S.look.brand&&S.look.rose)){brand();store()}if(s)theme()
  if('serviceWorker'in navigator&&location.protocol==='https:'){const had=navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had)return;if(locked&&S.lock&&!$('rec'))location.reload();else stale=true});navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r;r.update().catch(()=>{})}).catch(()=>{})}
  if(!s){inboxEmpty();return}
  await gate();
  ready=true;draw();if(!inbox(true))hello();
}
function inboxEmpty(){stranger();inbox(false)}
// A new version waits until she comes back to the app, so it never interrupts typing
let stale=false,reg=null;
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!locked)away=Date.now();return}
  if(stale&&!locked&&!$('dlg').open)return location.reload();reg?.update().catch(()=>{});
  if(!ready)return;if(!locked){reload();draw()}
  if(away&&Date.now()-away>3e5&&S.lock)gate().then(()=>{if(!$('dlg').open&&!inbox(true))hello()});else if(!locked&&!$('dlg').open)hello()});
start();
}
