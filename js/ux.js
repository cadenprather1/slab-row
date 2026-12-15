/* Slab Row: screen polish on top of the app (notification stack, quick leave,
   call guard, money summary, feature tips, map teleport). Loaded after mp.js. */
(function(){
const $=s=>document.querySelector(s);
/* ---------- top-left notification stack: room name, then tips/next, then offers ---------- */
const probe=document.createElement('div');probe.style.cssText='position:fixed;top:env(safe-area-inset-top,0px);left:0;width:1px;height:1px;visibility:hidden;pointer-events:none';document.body.appendChild(probe);
const css=document.createElement('style');css.textContent=`
.hud.zone,#next,#tipBox,body.inworld:not(.tvopen) #offers{transition:top .35s ease,opacity .9s ease}
#tipBox{position:absolute;z-index:3;left:max(8px,env(safe-area-inset-left,0px));max-width:min(420px,calc(100vw - 150px));background:rgba(8,22,40,.9);border:1px solid rgba(61,181,255,.55);border-radius:10px;padding:8px 30px 8px 12px;font-size:13.5px;line-height:1.35;pointer-events:auto;color:var(--ink);box-shadow:0 8px 20px rgba(0,0,0,.4)}
#tipBox b{color:var(--gold);margin-right:6px}#tipBox .x{position:absolute;right:4px;top:4px;width:22px;height:22px;border:0;background:none;color:var(--mute);font-size:16px;cursor:pointer}
#tipBox.fade{opacity:0;pointer-events:none}
.mobilebar{justify-content:center;align-items:center}
.mobilebar .leavebtn{background:rgba(10,15,28,.82)!important;border:1px solid rgba(255,59,71,.45)!important;color:#ff6b74!important;font-size:15px!important;font-weight:800!important;padding:9px 22px!important;border-radius:999px!important}
.mrow2{display:flex;justify-content:space-between;align-items:center;gap:12px;width:100%;background:var(--panel2);border:1px solid var(--line);border-radius:12px;padding:12px 14px;color:var(--ink);font:inherit;cursor:pointer;text-align:left;margin:4px 0 10px}
.mrow2 small{display:block;color:var(--mute);font-size:12.5px}.mrow2 .big2{font-family:var(--f-mono);font-weight:800;font-size:22px}
.mrow2 .chev{color:var(--mute);font-size:22px}
.mlist{display:grid}.mli{display:grid;grid-template-columns:1fr auto;gap:2px 10px;padding:10px 2px;border-bottom:1px solid var(--line)}.mli:last-child{border:0}
.mli b{font-size:14.5px}.mli span{font-size:12.5px;color:var(--mute)}.mli .a{text-align:right;font-family:var(--f-mono);font-weight:800}.mli .p{font-size:12px;text-align:right}
.mtot{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:6px 0 4px}.mtot div{background:var(--panel2);border-radius:10px;padding:8px 10px}.mtot small{display:block;font-size:11px;color:var(--mute);font-weight:700;text-transform:uppercase;letter-spacing:.06em}.mtot b{font-family:var(--f-mono);font-size:16px}
`;document.head.appendChild(css);
const vis=el=>el&&!el.hidden&&getComputedStyle(el).display!=='none'&&!el.classList.contains('fade')&&el.offsetHeight>0;
function hudStack(){if(S.view!=='room')return;const top=probe.getBoundingClientRect().top+8,offers=$('#offers'),inTable=document.body.classList.contains('tvopen');
  let y=top;const place=(el,center)=>{el.style.setProperty('top',y+'px','important');if(!center)el.style.setProperty('bottom','auto','important');y+=el.offsetHeight+6};
  const tiles=$('#stgTiles');if(tiles&&!tiles.hidden)place(tiles,true);
  const z=$('.hud.zone');if(z){if(vis(z))place(z);else z.style.setProperty('top',y+'px','important')}
  const tip=$('#tipBox');if(tip&&vis(tip))place(tip);
  const nx=$('#next');if(nx){if(vis(nx))place(nx);else nx.style.setProperty('top',y+'px','important')}
  if(offers){if(!inTable&&offers.children.length){offers.style.setProperty('left','max(8px,env(safe-area-inset-left,0px))','important');offers.style.setProperty('right','auto','important');place(offers)}
    else['top','bottom','left','right'].forEach(k=>offers.style.removeProperty(k))}}
setInterval(hudStack,150);
document.addEventListener('visibilitychange',hudStack);
/* leaving the world resets the offers dock */
setInterval(()=>{if(S.view!=='room'){const o=$('#offers');if(o&&o.style.top)['top','bottom','left','right'].forEach(k=>o.style.removeProperty(k))}},1000);

/* ---------- quick Leave in the bottom middle ---------- */
const mb=$('.mobilebar');if(mb&&!mb.querySelector('.leavebtn'))mb.insertAdjacentHTML('beforeend','<button class="hbtn leavebtn" data-act="leaveShow">Leave</button>');
document.querySelectorAll('#hint [data-act="nav"][data-id="shows"], #controls [data-act="nav"][data-id="shows"]').forEach(b=>b.dataset.act='leaveShow');

/* ---------- on a call? ask before Back / Leave ---------- */
const onCall=()=>{const c=VOICE.call;return !!(c&&c.state!=='ended')};
const callName=()=>VOICE.call?.name||'them';
ACT.leaveShow=()=>{if(S.view!=='room')return go('shows');
  if(onCall())return openModal(`<div class="sec"><h2>You’re on a call with ${esc(callName())}</h2><p class="mute">Leaving the show ends the call.</p>
   <button class="btn gold" data-act="callEndLeave">End call and leave</button><button class="btn ghost" data-act="closeModal">Stay</button></div>`);
  closeModal();go('shows')};
ACT.callEndLeave=()=>{closeModal();try{endCall('Call ended')}catch(e){}go('shows')};
const _ct=ACT.closeTable;
ACT.closeTable=()=>{if(onCall()&&!$('#tv').hidden)return openModal(`<div class="sec"><h2>You’re on a call with ${esc(callName())}</h2><p class="mute">End the call, or keep talking while you walk around?</p>
   <button class="btn gold" data-act="callEndBack">End call</button><button class="btn ghost" data-act="callKeepBack">Keep the call going</button></div>`);_ct()};
ACT.callEndBack=()=>{closeModal();try{endCall('Call ended')}catch(e){}_ct()};
ACT.callKeepBack=()=>{closeModal();_ct();try{if(VOICE.call){VOICE.call.min=true;renderCall()}}catch(e){}};
const _hudGo=ACT.hudGo;ACT.hudGo=id=>{if(id==='leave'){closeModal();return ACT.leaveShow()}if(id==='money'){closeModal();return ACT.money()}if(id==='whoShow'){closeModal();return ACT.whoShow?ACT.whoShow():ACT.whoList&&ACT.whoList()}_hudGo(id)};

/* ---------- money: running totals in Menu, full breakdown on tap ---------- */
const sum=(a,f)=>+a.reduce((t,e)=>t+(+f(e)||0),0).toFixed(2);
function moneyOf(L){const buys=L.filter(e=>e.side==='buy'||e.side==='ticket'||e.side==='pro'),sells=L.filter(e=>e.side==='sell');
  return {spent:sum(buys,e=>e.total??e.price),sold:sum(sells,e=>e.price),profit:sum(sells,e=>e.profit),buys,sells}}
window.moneyRowHTML=function(){const m=moneyOf(ME.ledger||[]);
  return `<button class="mrow2" data-act="hudGo" data-id="money"><div><small>Profit so far</small><span class="big2 ${m.profit>=0?'pos':'neg'}">${signed(m.profit)}</span><small>Sold ${money(m.sold)} · Spent ${money(m.spent)}</small></div><span class="chev">›</span></button>`};
S.moneyF=S.moneyF||'all';
ACT.money=()=>{const L=ME.ledger||[],f=S.moneyF,here=showData?.name;
  const rows=L.filter(e=>f==='all'?true:f==='buy'?(e.side==='buy'||e.side==='ticket'||e.side==='pro'):f==='sell'?e.side==='sell':f==='here'?e.where===here:f==='shop'?e.where==='Marketplace':true);
  const m=moneyOf(rows),pill=(k,l)=>`<button class="pill" data-act="moneyF" data-id="${k}" aria-pressed="${f===k}">${l}</button>`;
  openModal(`<div class="sec"><h2>Your money</h2>
   <div class="toolbar" style="flex-wrap:wrap">${pill('all','All')}${pill('sell','Sold')}${pill('buy','Bought')}${S.view==='room'&&here?pill('here','This show'):''}${pill('shop','Shop')}</div>
   <div class="mtot"><div><small>Sold</small><b>${money(m.sold)}</b></div><div><small>Spent</small><b>${money(m.spent)}</b></div><div><small>Profit</small><b class="${m.profit>=0?'pos':'neg'}">${signed(m.profit)}</b></div></div></div>
   <div class="sec"><div class="mlist">${rows.length?rows.slice(0,200).map(e=>{const d=new Date(e.ts).toLocaleDateString('en-US',{month:'short',day:'numeric'}),sell=e.side==='sell',nm=e.card?.name||e.side;
     const what=sell?(e.trade?'Traded away':'Sold'):e.side==='buy'?(e.trade?'Traded for':'Bought'):e.side==='ticket'?'Ticket':'Pro';
     return `<div class="mli"><b>${what} ${esc(nm)}</b><span class="a">${money(sell?e.price:(e.total??e.price))}</span><span>${sell?'to':'from'} ${esc(e.party||'')} · ${esc(e.where||'')} · ${d}</span>${sell?`<span class="p ${e.profit>=0?'pos':'neg'}">${signed(e.profit)}</span>`:'<span></span>'}</div>`}).join(''):'<p class="mute">Nothing here yet.</p>'}</div></div>`)};
ACT.moneyF=k=>{S.moneyF=k;ACT.money()};

/* ---------- map and search: jump straight there ---------- */
window.teleportTo=function(id){if(!player)return;if(S.sat)standUp();if(S.stg)return toast('Leave the stage first');
  const ok=walkPlan(id);const u=player.userData;$('#mapPanel').hidden=true;closeDrawer();if(!ok||!u.path||!u.path.length)return toast('Couldn’t get there from here. Step into an aisle and try again.');
  const L=u.path[u.path.length-1];player.position.x=L.x;player.position.z=L.z;player.position.y=id==='lounge'?6:0;u.vy=0;u.path=[];
  const b=booths.find(x=>x.v.id===id);if(b){player.rotation.y=Math.PI;cam.yaw=0;cam.look=.1}
  const nm=b?b.v.name:{desk:'the ticket desk',stage:'the Main Stage',vip1:'VIP Room 1',vip2:'VIP Room 2',lounge:'the VIP Lounge'}[id]||'there';
  const w=$('#world');if(w){w.style.transition='none';w.style.opacity='.25';requestAnimationFrame(()=>{w.style.transition='opacity .45s';w.style.opacity='1'})}toast(`You’re at ${nm}`);markUsed('map')};

/* ---------- little tips for things someone hasn't tried ---------- */
const TIPS=[['find','Looking for a player? Menu → <b style="color:inherit;margin:0">Find a card</b> searches every table.'],
 ['map','Menu → Map jumps you straight to any table or room.'],
 ['offer','Tap any card on a table to buy it or make an offer.'],
 ['trade','You can trade cards too. Open a table and tap Trade.'],
 ['talk','Walk up to someone and tap Talk to chat out loud.'],
 ['stage','Head to the Main Stage to hear live talks and ask questions.'],
 ['deal','Add a few cards to your deal and check out once.']];
window.markUsed=k=>{try{ME.used=ME.used||{};if(!ME.used[k]){ME.used[k]=1;save()}}catch(e){}};
let tipNext=Date.now()+40000;
function tipTick(){if(S.view!=='room'||!ME||document.hidden){tipNext=Math.max(tipNext,Date.now()+20000);return}
  const busy=!$('#modal').hidden||!$('#tv').hidden||!$('#viewer').hidden||S.side||!$('#mapPanel').hidden||$('#tour')||document.body.classList.contains('stagelive');
  if(Date.now()<tipNext||busy)return;ME.used=ME.used||{};ME.tipsSeen=ME.tipsSeen||{};
  const t=TIPS.find(([k])=>!ME.used[k]&&!ME.tipsSeen[k]&&(k!=='stage'||showData?.stage));tipNext=Date.now()+150000;if(!t)return;ME.tipsSeen[t[0]]=1;save();showTip(t[1])}
function showTip(html){let el=$('#tipBox');if(!el){$('#world').insertAdjacentHTML('beforeend','<div id="tipBox" role="status"></div>');el=$('#tipBox')}
  el.innerHTML=`<b>Tip</b>${html}<button class="x" data-act="tipX" aria-label="Dismiss tip">×</button>`;el.classList.remove('fade');el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>el.classList.add('fade'),9000)}
ACT.tipX=()=>{const el=$('#tipBox');if(el)el.classList.add('fade')};
setInterval(tipTick,3000);
/* count a feature as tried when it's used */
const wrapUse=(name,key)=>{const f=ACT[name];if(typeof f!=='function')return;ACT[name]=function(){markUsed(key);return f.apply(this,arguments)}};
[['find','find'],['map','map'],['vwBuyNow','offer'],['vwOfferOpen','offer'],['vwDeal','deal'],['addDeal','deal'],['stgHand','stage'],['stgStart','stage'],['interact2','talk']].forEach(([a,k])=>wrapUse(a,k));
const _tvP=window.tvPanel;if(_tvP){window.tvPanel=function(k){if(k==='trade')markUsed('trade');if(k==='chat')markUsed('talk');return _tvP.apply(this,arguments)}}
setInterval(()=>{if(S.view==='room'&&S.sat)markUsed('stage')},5000);
})();
