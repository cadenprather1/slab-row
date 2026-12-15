/* Slab Row: accounts, saving, user shows, live multiplayer, real trading and real voice calls.
   Loads after the main app script and plugs into it. Money is always demo money. */
(function(){
const MP=window.MP={uid:null,email:null,profile:null,profiles:{},listings:{},online:{},peers:{},ra:{},room:null,roomKey:null,lobby:null,
  seen:new Set(),rows:{},notes:[],lastListings:'',lastProf:'',sendT:0,last:{x:0,z:0,r:0},alerted:{},unsub:[]};
const COLORS=['#3db5ff','#ff7a2f','#3ccf7e','#a35cff','#f06292','#e3a12f','#e0473a','#2fd4c4'];
const css=`
.auth{min-height:calc(100vh - 40px);display:grid;place-items:center;padding:24px 16px}
.authcard{width:min(420px,100%);background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:22px;display:grid;gap:14px}
.authcard h1{font-family:var(--f-disp);font-style:italic;font-weight:900;font-size:40px;margin:0;line-height:1}.authcard h1 span{color:var(--gold)}
.authcard label{display:grid;gap:5px;font-size:12.5px;font-weight:600;color:var(--mute)}
.authcard input{background:var(--bg);border:1px solid var(--line);border-radius:8px;color:var(--ink);padding:11px 12px;font:inherit;font-size:15px}
.authtabs{display:flex;gap:6px;background:var(--bg);border-radius:10px;padding:4px}.authtabs button{flex:1;border:0;background:none;color:var(--mute);font-weight:700;padding:9px;border-radius:8px;cursor:pointer}.authtabs button[aria-pressed="true"]{background:var(--panel2);color:var(--ink)}
.autherr{color:#ff6b74;font-size:13px;min-height:18px}
.demo{font-size:12px;color:var(--mute);line-height:1.5}
.acct{border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:999px;padding:6px 12px;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap}
.hostbar{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin:-6px 0 18px}
.hostform{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,180px),1fr));gap:10px}
.hostform label{display:grid;gap:4px;font-size:12px;color:var(--mute);font-weight:600}
.hostform input,.hostform select{background:var(--bg);border:1px solid var(--line);border-radius:8px;color:var(--ink);padding:9px 10px;font:inherit}
.whochip .wx{position:absolute;left:-9px;top:-9px;width:20px;height:20px;border-radius:50%;border:1px solid rgba(60,207,126,.6);background:#0a0f1c;color:#bff5d6;font-size:13px;line-height:1;display:grid;place-items:center;padding:0;cursor:pointer}
.whochip{top:calc(296px + env(safe-area-inset-top,0px));right:max(12px,env(safe-area-inset-right,0px));font-family:var(--f-mono);font-size:12px;background:rgba(4,7,14,.78);border:1px solid rgba(60,207,126,.5);border-radius:6px;padding:5px 10px;color:#bff5d6;pointer-events:auto;cursor:pointer}
@media (max-width:720px){.whochip{top:calc(140px + env(safe-area-inset-top,0px));right:max(8px,env(safe-area-inset-right,0px));font-size:10.5px;padding:3px 7px}}
#dealNote{top:auto;bottom:calc(90px + env(safe-area-inset-bottom,0px));border-color:var(--gold)}
.reallist{display:grid;gap:10px;margin-bottom:20px}
.realrow{display:flex;gap:12px;align-items:center;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px}
.realrow .who{flex:1;min-width:0}.realrow b{display:block}.realrow span{font-size:12.5px;color:var(--mute)}
.livebadge{position:fixed;left:10px;bottom:10px;z-index:40;font-size:11px;background:#ffd54a;color:#2a1f00;border-radius:6px;padding:3px 8px;font-weight:700}
`;
document.head.insertAdjacentHTML('beforeend',`<style>${css}</style>`);
document.body.insertAdjacentHTML('beforeend',`<div id="dealNote" class="vcard" hidden role="alert"></div>`);
document.getElementById('world').insertAdjacentHTML('beforeend',`<div class="hud whochip" id="whochip" data-act="whoList" hidden></div>`);
if(NET.mode==='local')document.body.insertAdjacentHTML('beforeend','<div class="livebadge">Local test mode · not connected to the server</div>');

const fmtWhen=t=>new Date(t).toLocaleString('en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const cardRef=c=>({...snap(c),id:c.id,price:c.price,mkt:c.mkt||c.price});
const nameOf=uid=>MP.profiles[uid]?.name||MP.peers[uid]?.name||'Collector';

/* ================= sign in ================= */
let authMode='signin';
function renderAuth(err){S.view='auth';$('#topbar').hidden=true;
  $('#app').innerHTML=`<div class="auth"><form class="authcard" data-form="authForm" novalidate>
   <h1>Slab <span>Row</span></h1><p class="mute" style="margin:0">A virtual card show. Walk the floor with friends, set up a table, and trade.</p>
   <div class="authtabs" role="tablist"><button type="button" data-act="authMode" data-id="signin" aria-pressed="${authMode==='signin'}">Sign in</button><button type="button" data-act="authMode" data-id="signup" aria-pressed="${authMode==='signup'}">Create account</button></div>
   ${authMode==='signup'?'<label>Display name<input name="name" autocomplete="nickname" required maxlength="24" placeholder="What people see over your head"></label>':''}
   <label>Email<input name="email" type="email" autocomplete="email" required></label>
   <label>Password<input name="pw" type="password" autocomplete="${authMode==='signup'?'new-password':'current-password'}" required minlength="6" placeholder="${authMode==='signup'?'At least 6 characters':''}"></label>
   <div class="autherr" id="autherr">${esc(err||'')}</div>
   <button class="btn gold" id="authgo">${authMode==='signup'?'Create account':'Sign in'}</button>
   <p class="demo">Demo mode: no real money ever moves. Everything else is live: shows, tables, offers, sales and voice calls between real people.</p></form></div>`;
  setTimeout(()=>$('#app input')?.focus(),30);try{authHook()}catch(e){console.error(e)}}
FORMS.authForm=async f=>{const d=Object.fromEntries(new FormData(f)),err=$('#autherr'),b=$('#authgo');err.textContent='';
  if(!d.email||!d.pw)return err.textContent='Enter your email and password.';if(authMode==='signup'&&!(d.name||'').trim())return err.textContent='Pick a display name.';
  b.disabled=true;b.textContent=authMode==='signup'?'Creating…':'Signing in…';
  try{const s=authMode==='signup'?await NET.signUp(d.email.trim(),d.pw,d.name.trim()):await NET.signIn(d.email.trim(),d.pw);
    if(authMode==='signup')MP.newName=d.name.trim();await afterLogin(s)}
  catch(e){b.disabled=false;b.textContent=authMode==='signup'?'Create account':'Sign in';err.textContent=NET.friendly(e)}};
ACT.authMode=m=>{authMode=m;renderAuth()};

async function afterLogin(s){
  MP.uid=s.uid;MP.email=s.email;
  let prof=null;try{prof=await NET.getProfile(s.uid)}catch(e){}
  if(!prof)prof={id:s.uid,name:MP.newName||(s.email||'').split('@')[0],role:'collector'};
  if(MP.newName&&prof.name!==MP.newName)prof.name=MP.newName;
  MP.profile=prof;MP.profiles[s.uid]=prof;
  let me=null;try{me=await NET.loadState(s.uid)}catch(e){toast('Couldn’t load your saved data: '+NET.friendly(e))}
  if(!(me&&loadME(me))){seedME();ME.role=prof.role||'collector'}
  ME.name=prof.name||ME.name;if(!ME.table||ME.table==='My Table')ME.table=`${ME.name}’s Table`;ME.color=ME.color||pick(COLORS);
  UID=s.uid;STORE='cloud';
  $('#topbar').hidden=false;mountAcct();
  joinLobby();
  MP.unsub.push(NET.onOffers(s.uid,r=>processRow(r)));
  try{(await NET.myOffers(s.uid)).reverse().forEach(r=>processRow(r,true))}catch(e){}
  await refreshShows();
  go('shows');save(true);
}
function mountAcct(){if($('#acct'))return $('#acct').textContent=ME.name;$('#wallet').insertAdjacentHTML('afterend',`<button class="acct" id="acct" data-act="acct">${esc(ME.name)}</button>`)}
ACT.acct=()=>openModal(`<div class="sec"><span class="eyebrow">Signed in</span><h2>${esc(ME.name)}</h2><p class="mute" style="margin:0">${esc(MP.email||'')}</p></div>
  <div class="sec"><form class="hostform" data-form="acctName"><label>Display name<input name="name" maxlength="24" value="${esc(ME.name)}"></label><button class="btn ghost" style="align-self:end">Save name</button></form>
  <p class="mute" style="font-size:12.5px">Your name shows over your head, on your table and on offers. Switch between collector and vendor under Me.</p></div>
  <div class="sec" style="display:flex;gap:8px"><button class="btn ghost" data-act="signOut">Sign out</button></div>`);
FORMS.acctName=f=>{const n=f.name.value.trim().slice(0,24);if(!n)return;const old=ME.name;ME.name=n;if(ME.table===`${old}’s Table`)ME.table=`${n}’s Table`;MP.profile.name=n;save(true);mountAcct();closeModal();toast('Name saved')};
ACT.signOut=async()=>{try{await NET.signOut()}catch(e){}location.reload()};

/* ================= saving ================= */
let saveT2=null;
window.save=function(now){clearTimeout(saveT2);saveT2=setTimeout(doSave,now?0:700)};
async function doSave(){if(!MP.uid||!ME)return;const body=stripForSave();
  try{await NET.saveState(MP.uid,body);STORE='cloud';
    const rows=ME.inv.filter(c=>!c.sold&&c.forSale).map(c=>({card_id:c.id,price:+c.price,card:{...snap(c),mkt:c.mkt||c.price,cert:c.cert||null,base:c.base??null,box:!!c.box,hold:c.hold&&c.hold.until>Date.now()?{uid:c.hold.uid||null,name:c.hold.name||'',until:c.hold.until}:null}}));
    const lk=JSON.stringify(rows);if(lk!==MP.lastListings){MP.lastListings=lk;await NET.syncListings(MP.uid,rows);const pay={uid:MP.uid,rows:rows.map(r=>({owner:MP.uid,...r}))};try{MP.room&&MP.room.send('inv',pay)}catch(e){}try{MP.lobby&&MP.lobby.send('inv',pay)}catch(e){}}
    const look={av:lookOf(),booth:styleOf()},pk=JSON.stringify([ME.name,ME.role,ME.table,ME.from,ME.color,look]);if(pk!==MP.lastProf){MP.lastProf=pk;const pr={name:ME.name,role:ME.role,table_name:ME.table,city:ME.from,color:ME.color};
      if(!MP.noLook){try{await NET.saveProfile(MP.uid,{...pr,look})}catch(e){if(/look/i.test(String(e&&(e.message||e))))MP.noLook=true;else throw e}}if(MP.noLook)await NET.saveProfile(MP.uid,pr);
      MP.profiles[MP.uid]={...MP.profile,...pr,look};if(MP.room)MP.room.track({look:look.av,bstyle:ME.role==='vendor'?look.booth:null,name:ME.name,role:ME.role})}
    MP.saveWarned=0}
  catch(e){STORE='device';if(!MP.saveWarned){MP.saveWarned=1;toast('Couldn’t save to the server: '+NET.friendly(e))}}
  updateSaveBadge(true)}
window.addEventListener('beforeunload',()=>{if(saveT2){clearTimeout(saveT2);doSave()}});

/* ================= photos (Supabase Storage) ================= */
const _imgURL=imgURL;
window.imgURL=r=>r&&r.startsWith('s:')?NET.photoURL(r.slice(2)):_imgURL(r);
window.initAssets=async()=>{};
window.storePhoto=async function(file){
  if(file.type&&!/^image\//.test(file.type))throw new Error('that file isn’t a photo');
  let im;try{im=await decodeFile(file)}catch(e){throw new Error('this browser can’t open that photo type. Try a JPG or PNG')}
  const cv=toCanvas(im,1500),blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.86));
  try{return 's:'+await NET.uploadPhoto(MP.uid,blob)}catch(e){throw new Error(NET.friendly(e))}};
const _removeStored=removeStored;
window.removeStored=async ref=>{if(!ref)return;if(ref.startsWith('s:')){if(refInUse(ref))return;return NET.deletePhoto(ref.slice(2))}return _removeStored(ref)};

/* ================= shows people create ================= */
async function refreshShows(){
  try{const rows=await NET.listShows();for(let i=SHOWS.length-1;i>=0;i--)if(SHOWS[i].db)SHOWS.splice(i,1);
    rows.filter(r=>!r.ends_at||Date.parse(r.ends_at)>Date.now()-6*3600e3).reverse().forEach(r=>SHOWS.unshift(dbShow(r)))}
  catch(e){toast('Couldn’t load shows: '+NET.friendly(e))}}
function dbShow(r){const st=Date.parse(r.starts_at)||Date.now(),en=r.ends_at?Date.parse(r.ends_at):st+4*3600e3,now=Date.now();
  const live=now>=st-15*60e3&&now<en,ended=now>=en,gp=+r.general_price||0,ep=+r.early_price||0,id='s_'+r.id;
  const tiers=gp>0||ep>0?{early:{label:'Early entry',price:Math.max(ep,gp),desc:'Doors open now · first look at every table'},general:{label:'General admission',price:gp,get desc(){return now<st?`Doors open at ${clockStr(st)}`:'Doors are open'}}}:null;
  const base=r.crowd?['sopure','gridiron','rookieroom','waxwizard','courtside','hometown']:[];
  return {id,db:r,dbid:r.id,hostId:r.host,name:r.name,tag:r.tagline||'A Slab Row show',host:r.host_name||'A collector',
    when:ended?'Ended':live?'Live now':fmtWhen(st),date:`${fmtWhen(st)} – ${clockStr(en)}`,live,ended,price:tiers?gp:0,
    get attendees(){return (r.crowd?96:0)+Object.values(MP.online).filter(p=>p.show===id).length},
    vendors:[...base],_baseVendors:[...base],tiers,guest:null,gateAt:st,
    stage:r.crowd?{key:'stage',speaker:r.host_name||'The host',title:`${r.name} · main stage`,sub:'Host talk and Q&A'}:null,
    rooms:r.crowd?[{key:'vip1',title:'Collector meetup',kind:'Working session',speaker:r.host_name||'The host',sub:'Bring your PC list'},{key:'vip2',title:'Price Your PC',kind:'Working session',speaker:'Jordan Reyes',sub:'Comps, pops and when to sell'}]:[],
    program:[[clockStr(st).replace(/\s?[AP]M/,''),'Doors open',live?'now':''],[clockStr(en).replace(/\s?[AP]M/,''),'Floor closes']]}}
const _renderShows=renderShows;
window.renderShows=function(){SHOWS.forEach(s=>{if(s.db&&s.hostId===MP.uid){ME.tickets=ME.tickets||{};if(!ME.tickets[s.id])ME.tickets[s.id]={tier:'early',code:'HOST',checkedIn:true}}});
  _renderShows();const shows=$('.shows');if(!shows)return;
  const hb=$('#hostslot');if(hb)hb.innerHTML=`<button class="btn ghost sm" data-act="hostShow">+ Host a show</button>`;
  shows.querySelectorAll('article').forEach(a=>{const b=a.querySelector('[data-id]');const s=b&&SHOWS.find(x=>x.id===b.dataset.id);if(!s||!s.db)return;
    const foot=a.querySelector('.foot');if(s.hostId===MP.uid){foot.insertAdjacentHTML('afterbegin','<span class="chip gold">Your show</span>');foot.insertAdjacentHTML('beforeend',`<button class="btn ghost sm" data-act="delShow" data-id="${s.dbid}">Delete</button>`)}
    if(s.hostId===MP.uid&&!s.live&&!s.ended){const go=foot.querySelector('[data-act]');if(go){go.outerHTML=`<button class="btn gold" data-act="enter" data-id="${s.id}">Open early (host)</button>`}}})};
ACT.refreshShows=async()=>{await refreshShows();renderShows();toast('Shows updated')};
ACT.hostShow=()=>{const d=new Date(Date.now()+5*60e3);d.setSeconds(0,0);const loc=new Date(d.getTime()-d.getTimezoneOffset()*60e3).toISOString().slice(0,16);
  openModal(`<div class="sec"><span class="eyebrow">Host a show</span><h2>Create a show</h2><p class="mute" style="margin:0">Anyone with an account can join. Ticket prices are demo money.</p></div>
  <div class="sec"><form class="hostform" data-form="createShow">
   <label style="grid-column:1/-1">Show name<input name="name" required maxlength="40" placeholder="Friday Night Slabs"></label>
   <label style="grid-column:1/-1">Tagline<input name="tag" maxlength="60" placeholder="Football and hoops, all price ranges"></label>
   <label>Starts<input name="start" type="datetime-local" value="${loc}"></label>
   <label>Length<select name="hours">${[1,2,3,4,6,8,12,24].map(h=>`<option value="${h}" ${h===3?'selected':''}>${h} hour${h>1?'s':''}</option>`).join('')}</select></label>
   <label>General ticket ($)<input name="gp" inputmode="decimal" value="0"></label>
   <label>Early entry ($)<input name="ep" inputmode="decimal" value="0"></label>
   <label class="switch" style="grid-column:1/-1;display:flex;flex-direction:row;align-items:center;gap:8px;color:var(--ink)"><input type="checkbox" name="crowd" checked> Fill the floor with the simulated crowd and sample vendors</label>
   <button class="btn gold" style="grid-column:1/-1">Create show</button></form>
   <p class="mute" style="font-size:12px">Free shows open straight away. Paid shows use check-in at the ticket desk, and early entry gets in before the start time.</p></div>`)};
FORMS.createShow=async f=>{const d=Object.fromEntries(new FormData(f));if(!(d.name||'').trim())return toast('Give your show a name');
  const st=d.start?new Date(d.start):new Date(),en=new Date(st.getTime()+(+d.hours||3)*3600e3),num=x=>Math.max(0,parseFloat(String(x||'0').replace(/[$,]/g,''))||0);
  f.querySelector('button').disabled=true;
  try{const r=await NET.createShow({host:MP.uid,host_name:ME.name,name:d.name.trim(),tagline:(d.tag||'').trim(),starts_at:st.toISOString(),ends_at:en.toISOString(),general_price:num(d.gp),early_price:num(d.ep),crowd:!!d.crowd});
    ME.tickets=ME.tickets||{};ME.tickets['s_'+r.id]={tier:'early',code:'HOST',checkedIn:true};save();closeModal();NET.addActivity('show',{host:ME.name,name:r.name}).catch(()=>{});await refreshShows();renderShows();toast(`${r.name} is up. Share the site link and tell friends to look for it.`)}
  catch(e){f.querySelector('button').disabled=false;toast('Couldn’t create the show: '+NET.friendly(e))}};
ACT.delShow=async(id,b)=>{if(!b.dataset.armed){b.dataset.armed=1;b.textContent='Confirm delete';setTimeout(()=>{if(b.isConnected){delete b.dataset.armed;b.textContent='Delete'}},3000);return}
  try{await NET.deleteShow(id);await refreshShows();renderShows();toast('Show deleted')}catch(e){toast('Couldn’t delete: '+NET.friendly(e))}};
const _gateOpen=gateOpen;
window.gateOpen=function(){const D=showData;if(D&&D.db){if(D.hostId===MP.uid||!D.price)return true;const tk=tixOf(D.id);return !!tk?.checkedIn&&(tk.tier==='early'||Date.now()>=D.gateAt)}return _gateOpen()};

/* ================= real people as tables / parties ================= */
function listingCard(l){const c=decorate({...l.card,id:l.card_id,price:+l.price,mkt:+(l.card.mkt||l.price),cert:l.card.cert??null,sold:false});if(+l.card.base>c.price)c.list=+l.card.base;delete c.base;c.owner=l.owner;return c}
async function loadParties(uids){uids=[...new Set(uids)].filter(u=>u&&u!==MP.uid);if(!uids.length)return;
  try{Object.assign(MP.profiles,await NET.profiles(uids))}catch(e){}
  await Promise.all(uids.map(async u=>{try{MP.listings[u]=await NET.listings(u)}catch(e){}}))}
function realParty(uid,fallbackName){const id='u_'+uid,p=MP.profiles[uid]||{name:fallbackName||nameOf(uid),role:'collector'};let v=VBY[id];
  if(!v){v=V(id,p.name,'@'+(p.name||'collector').replace(/\s+/g,'').toLowerCase(),false,'open',p.color||'#3db5ff','','',.85,9999,[]);v.real=true;v.uid=uid;VBY[id]=v}
  const vendor=p.role==='vendor';v.person=p.name;v.name=vendor&&p.table_name?p.table_name:p.name;v.kind=vendor?undefined:'attendee';v.color=p.color||v.color;
  v.spec=vendor?`Real vendor · ${p.name}`:'Real collector · showing you their cards';v.mode=S.view==='room'?'queue':'open';if(v.lineLen==null)v.lineLen=0;{const ps=MP.peers[uid]?.bstyle||p.look?.booth;if(vendor&&ps)v.style=ps}v.city=p.city||'';
  const prevInv=v.inv||[],keep=new Map(prevInv.filter(c=>c.sold||c.held).map(c=>[c.id,c]));const ls=MP.listings[uid]||[],ids=new Set(ls.map(l=>l.card_id));v.inv=ls.map(l=>{const k=keep.get(l.card_id);if(k&&!k.sold){k.price=+l.price;return k}return listingCard(l)});prevInv.forEach(c=>{if(!ids.has(c.id)&&!c.box){c.sold=true;v.inv.push(c)}});
  const pe=MP.peers[uid];v.online=vendor?!!(pe&&pe.op):!!(pe||MP.online[uid]);return v}
window.realParty=realParty;
async function openReal(uid,ctx){await loadParties([uid]);const v=realParty(uid);if(S.view==='room')sendRoom('q',{t:'ask',to:uid});openTable(v,ctx||'show')}
ACT.tradeReal=uid=>openReal(uid,'show');

/* ================= booths at a show ================= */
async function prepRoom(key){const D=SHOWS.find(s=>s.id===key);if(!D)return;
  D._baseVendors=D._baseVendors||[...D.vendors];
  let rows=[];try{rows=await NET.booths(key)}catch(e){}
  let mine=rows.find(r=>r.user_id===MP.uid);
  if(ME.role==='vendor'&&!mine){const base=D._baseVendors.length,order=[...Array(8).keys()].filter(i=>i>=base).concat([...Array(Math.min(base,8)).keys()].reverse());
    for(const s of order){if(rows.some(r=>r.slot===s))continue;try{await NET.claimBooth(key,MP.uid,s);mine={slot:s,user_id:MP.uid,show_key:key};rows.push(mine);break}catch(e){try{rows=await NET.booths(key)}catch(_){}}}
    if(!mine)toast('Every table at this show is taken by real vendors, so you’re walking the floor as a collector this time.')}
  if(ME.role!=='vendor'&&mine){try{await NET.releaseBooth(key,MP.uid)}catch(e){}rows=rows.filter(r=>r!==mine);mine=null}
  await loadParties(rows.map(r=>r.user_id));
  layoutVendors(D,rows,mine)}
function layoutVendors(D,rows,mine){const v=Array(8).fill(null);D._baseVendors.forEach((id,i)=>{if(i<8)v[i]=id});
  rows.filter(r=>r.user_id!==MP.uid).forEach(r=>{realParty(r.user_id);v[r.slot]='u_'+r.user_id});if(mine)v[mine.slot]=null;
  D.vendors=v;D.mySlot=mine?mine.slot:null;D.boothRows=rows}
const _enter=ACT.enter;
ACT.enter=async id=>{if(!hasTicket(id))return ticketModal(id);toast('Opening the doors…');await prepRoom(id);_enter(id)};
function slotPos(i){return [BOOTHX[i%4],i>=4?ROWS.B:ROWS.A]}
function removeBoothAt(slot){const [x,z]=slotPos(slot);const i=booths.findIndex(b=>Math.abs(b.x-x)<.01&&Math.abs(b.z-z)<.01);if(i<0)return;const b=booths[i];
  scene.remove(b.g);booths.splice(i,1);colliders=colliders.filter(c=>!(Math.abs(c.x1-(x-3.3))<.01&&Math.abs(c.z1-(z-2.5))<.01));blockers=blockers.filter(m=>m.parent!==b.g);
  const ci=CAROUSELS.indexOf(b.car);if(ci>=0)CAROUSELS.splice(ci,1);if(b.served){const si=SERVED.indexOf(b.served);if(si>=0)SERVED.splice(si,1)}
  (b.v.inv||[]).forEach(c=>{delete slabMeshes[c.id];delete CARO[c.id]});bots.forEach(bt=>{if(bt.userData.visiting===b)bt.userData.visiting=null})}
async function refreshBoothsLive(){const D=showData;if(!D||S.view!=='room'||!scene)return;let rows;try{rows=await NET.booths(D.id)}catch(e){return}
  await loadParties(rows.map(r=>r.user_id));const before=[...D.vendors],mine=rows.find(r=>r.user_id===MP.uid);layoutVendors(D,rows,mine);
  for(let i=0;i<8;i++){if(before[i]===D.vendors[i]||(mine&&mine.slot===i))continue;removeBoothAt(i);const id=D.vendors[i];if(id&&VBY[id]){const [x,z]=slotPos(i);buildBooth(VBY[id],x,z);const b=booths.find(b=>b.v===VBY[id]);if(b&&b.v.real)b.vendorAv.visible=false;
    if(VBY[id].real)toast(`${VBY[id].person||VBY[id].name} set up a table on the expo floor`)}}}
const _buildBooth=buildBooth;
window.buildBooth=function(v,x,z){_buildBooth(v,x,z);const b=booths[booths.length-1];if(b&&b.v.real){b.vendorAv.visible=false;if(b.served)b.served.visible=false}};

/* ================= live room: see each other ================= */

function joinRoom(key){leaveRoom();MP.roomKey=key;
  MP.room=NET.channel('room:'+key,{uid:MP.uid,name:ME.name,role:ME.role,color:ME.color,op:false,look:lookOf(),bstyle:ME.role==='vendor'?styleOf():null},{sync:onSync,msg:onMsg,error:()=>toast('Live connection is having trouble. Retrying…')});
  MP.lobby&&MP.lobby.track({show:key,name:ME.name});MP.unsub.push(MP.unbooth=NET.onBooths(key,()=>refreshBoothsLive()));updateWho()}
function leaveRoom(){if(MP.room){MP.room.leave();MP.room=null}if(MP.unbooth){MP.unbooth();MP.unbooth=null}
  Object.values(MP.ra).forEach(r=>{try{scene&&scene.remove(r.av)}catch(e){}});MP.ra={};MP.peers={};MP.roomKey=null;MP.lobby&&MP.lobby.track({show:null});$('#whochip').hidden=true}
function onSync(list){const now={};list.forEach(p=>{if(p&&p.uid&&p.uid!==MP.uid)now[p.uid]=p});
  Object.keys(MP.ra).forEach(u=>{if(!now[u]){try{scene.remove(MP.ra[u].av)}catch(e){}delete MP.ra[u]}});
  Object.values(now).forEach(p=>{const r=MP.ra[p.uid];if(r&&p.look&&JSON.stringify(p.look)!==r.lk){const t=r.t,pos=r.av.position.clone(),ry=r.av.rotation.y;try{scene.remove(r.av)}catch(e){}delete MP.ra[p.uid];const n=ensureRA(p.uid,p);if(n){n.t=t;n.av.position.copy(pos);n.av.rotation.y=ry;n.av.visible=!!t;n.seen=performance.now()}}
    const v=VBY['u_'+p.uid];if(v&&v.real&&p.bstyle&&JSON.stringify(p.bstyle)!==JSON.stringify(v.style||null)){v.style=p.bstyle;rebuildBooth(v)}});
  const was=MP.peers;MP.peers=now;Object.values(now).forEach(p=>{if(!was[p.uid]&&S.view==='room'){nlog('sys',`${p.name} walked in.`)}const v=VBY['u_'+p.uid];if(v){v.online=p.role==='vendor'?!!p.op:true;try{syncBooth(v)}catch(e){}}});
  Object.keys(was).forEach(u=>{if(!now[u]){try{LINE.queue=LINE.queue.filter(q=>q.uid!==u);if(LINE.serving===u)lineEnd('left');const hv=VBY['u_'+u];if(hv&&S.q[hv.id]?.real){delete S.q[hv.id];closeDealsWith(u,'They left the show')}}catch(e){}nlog('sys',`${was[u].name} left the show.`);const v=VBY['u_'+u];if(v){v.online=false;try{syncBooth(v)}catch(e){}}if(VOICE.call&&VOICE.call.kind==='real'&&VOICE.call.members[u]){const nm=was[u].name;clearTimeout(MP.goneT[u]);MP.goneT[u]=setTimeout(()=>{if(!MP.peers[u])dropMember(u,`${nm} left the show, so they dropped off the call`)},9000)}}});
  loadParties(Object.keys(now).filter(u=>!MP.profiles[u]));updateWho()}
MP.goneT={};
function rebuildBooth(v){const D=showData;if(!D||!scene||S.view!=='room')return;const i=(D.vendors||[]).indexOf(v.id);if(i<0)return;removeBoothAt(i);const [x,z]=slotPos(i);buildBooth(v,x,z);try{syncBooth(v)}catch(e){}}
function updateWho(){const n=Object.keys(MP.peers).length,el=$('#whochip');if(!el)return;el.hidden=S.view!=='room'||!!ME?.hideWho;el.innerHTML=`<button class="wx" data-act="whoHide" aria-label="Hide this">×</button><span>${n?`${n} real ${n===1?'person':'people'} here`:(innerWidth<720?'Only you · invite friends':'Only you so far · invite friends')}</span>`;placeWho()}
ACT.whoHide=()=>{ME.hideWho=1;save();updateWho();toast('Hidden. Menu → People here shows who’s around.')};
ACT.whoShow=()=>{ME.hideWho=0;save();updateWho();ACT.whoList&&ACT.whoList()};
function placeWho(){const el=$('#whochip'),w=$('#wchip');if(!el||!w||el.hidden)return;if(innerWidth>=720){el.style.top='';return}const r=w.getBoundingClientRect();if(r.height)el.style.top=(r.bottom+6)+'px'}
window.addEventListener('resize',()=>setTimeout(placeWho,50));setInterval(placeWho,2000);
ACT.whoList=()=>{const ps=Object.values(MP.peers);openModal(`<div class="sec"><span class="eyebrow">Real people in ${esc(showData?.name||'this show')}</span><h2>${ps.length?`${ps.length} here with you`:'Just you right now'}</h2>
  ${ps.length?ps.map(p=>`<div class="realrow"><div class="vava" style="background:${p.color||'#3db5ff'};width:34px;height:34px;font-size:13px">${initials(p.name)}</div><div class="who"><b>${esc(p.name)}</b><span>${p.role==='vendor'?(p.op?'Vendor · behind their table':'Vendor · walking the floor'):'Collector'}</span></div><button class="btn ghost sm" data-act="walkToPeer" data-id="${p.uid}">Walk there</button><button class="btn gold sm" data-act="tradeReal" data-id="${p.uid}">Their cards</button></div>`).join(''):'<p class="mute">Send friends the site link. Anyone with an account who enters this show shows up here, walking the same floor.</p>'}</div>`)};
ACT.walkToPeer=uid=>{const r=MP.ra[uid];closeModal();if(!r)return;player.userData.path=[{x:r.av.position.x+1.2,z:r.av.position.z+1.2}]};
function ensureRA(uid,info){let r=MP.ra[uid];if(r||!scene)return r;const p=info||MP.peers[uid]||{name:'Collector'};
  const lk=p.look||MP.profiles[uid]?.look?.av,av=makeAvatar(lk||{shirt:new THREE.Color(p.color||'#3db5ff').getHex()});av.userData.name=p.name;av.userData.real=uid;
  const tag=tagSprite(p.name+(p.role==='vendor'?' · vendor':''),'rgba(5,9,18,.82)','#ffffff');tag.position.y=2.6;tag.scale.multiplyScalar(.78);av.add(tag);
  av.visible=false;scene.add(av);r=MP.ra[uid]={av,uid,name:p.name,t:null,sp:0,lean:0,lvl:0,lk:JSON.stringify(lk||null)};return r}
function liveInv(d){if(!d||!d.uid||d.uid===MP.uid||!Array.isArray(d.rows))return;MP.listings[d.uid]=d.rows;const v=VBY['u_'+d.uid];if(!v){if(S.view==='market')try{renderMarketBody()}catch(e){}return}
  const before=new Map(v.inv.filter(c=>!c.sold).map(c=>[c.id,c.price])),mine=new Set(S.deal[v.id]||[]);realParty(d.uid);const after=new Map(v.inv.filter(c=>!c.sold).map(c=>[c.id,c.price]));
  const gone=[...before.keys()].filter(id=>!after.has(id)),added=[...after.keys()].filter(id=>!before.has(id));
  gone.forEach(id=>{if(mine.has(id)){const c=v.inv.find(x=>x.id===id);toast(`${c?c.name:'A card in your deal'} just sold`)}});
  if(VW&&VW.vid===v.id&&gone.includes(VW.cid))toast('That card just sold');
  try{if(added.length||gone.length){const b=booths.find(b=>b.v===v);if(b&&S.view==='room'){if(added.length)rebuildBooth(v);else{gone.forEach(id=>{if(slabMeshes[id])slabMeshes[id].visible=false;if(CARO[id])CARO[id].visible=false});syncBooth(v)}}}}catch(e){}
  try{renderInv(v)}catch(e){}if(S.view==='market')try{renderMarketBody()}catch(e){}}
function onMsg(ev,d){if(!d||d.uid===MP.uid||d.from===MP.uid)return;if(ev==='inv')return liveInv(d);if(ev==='q')return onQ(d);if(ev==='stg')return onStg(d);
  if(ev==='pos'){const r=ensureRA(d.uid,MP.peers[d.uid]||{name:d.n,color:d.c,role:d.role});if(!r)return;const first=!r.t;r.t=d;if(first){r.av.position.set(d.x,d.y||0,d.z);r.av.rotation.y=d.r}r.av.visible=true;r.seen=performance.now()}
  else if(ev==='say'){const r=MP.ra[d.uid];if(r&&player&&r.av.position.distanceTo(player.position)<16){say(r.av,d.text,4200);nlog(d.n||r.name,d.text)}}
  else if(ev==='talk')onTalk(d);
  else if(ev==='rtc')onRtc(d);
  else if(ev==='booth')refreshBoothsLive();}
function mpFrame(now){if(S.view!=='room'||!player||!MP.room)return;const dt=Math.min(.05,(now-(MP.lastF||now))/1000);MP.lastF=now;
  for(const r of Object.values(MP.ra)){if(!r.t)continue;const a=r.av,t=r.t,k=Math.min(1,dt*9);const dx=t.x-a.position.x,dz=t.z-a.position.z;
    if(Math.hypot(dx,dz)>8){a.position.set(t.x,t.y||0,t.z)}else{a.position.x+=dx*k;a.position.z+=dz*k;a.position.y+=((t.y||0)-a.position.y)*k}
    let dr=t.r-a.rotation.y;dr=Math.atan2(Math.sin(dr),Math.cos(dr));a.rotation.y+=dr*k;a.userData.leanT=t.l||0;walkAnim(a,t.sp||0,dt);if(t.s)seatPose(a,true);else if(a.userData.seated)seatPose(a,false);
    if(peerLevel(r.uid)>.04)setSpeaking(a,180);
    if(now-r.seen>6000)a.visible=false}
  if(now-MP.sendT>110){const p=player.position,ry=player.rotation.y,mv=Math.hypot(p.x-MP.last.x,p.z-MP.last.z),idle=now-MP.sendT>1000;
    if(mv>.02||Math.abs(ry-MP.last.r)>.04||idle){const sp=mv/((now-MP.sendT)/1000);MP.room.send('pos',{uid:MP.uid,n:ME.name,c:ME.color,role:ME.role,x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2),r:+ry.toFixed(3),sp:+Math.min(8,sp).toFixed(2),l:player.userData.leanT||0,s:S.sat?1:0});MP.last={x:p.x,z:p.z,r:ry};MP.sendT=now}}
  if(now-(MP.boothT||0)>1000){MP.boothT=now;boothWatch()}}
function boothWatch(){const b=typeof myBooth==='function'&&myBooth();if(!b||S.op)return;for(const r of Object.values(MP.ra)){const p=r.av.position,d=Math.hypot(p.x-b.x,p.z-(b.z+2));
  if(d<2.4){r.atBooth=(r.atBooth||0)+1;if(r.atBooth===2&&window.runVisitor)runVisitor(r.name);if(r.atBooth===2&&!(MP.alerted[r.uid]>Date.now())){MP.alerted[r.uid]=Date.now()+60000;showBoothAlert(r.av)}}else r.atBooth=0}}
window.mpNear=p=>{for(const r of Object.values(MP.ra)){if(r.av.visible&&r.av.position.distanceTo(p)<2.2)return r}return null};
const _vf=voiceFrame;window.voiceFrame=function(now){_vf(now);try{mpFrame(now)}catch(e){console.error(e)}};
const _enterVenue=ACT.enterVenue;
const _buildWorld=buildWorld;window.buildWorld=function(){_buildWorld();try{booths.forEach(b=>{if(b.v.real){b.vendorAv.visible=false;if(b.served)b.served.visible=false}});joinRoom(showData.id)}catch(e){console.error(e)}};
const _leaveWorld=leaveWorld;window.leaveWorld=function(){if(VOICE.call&&VOICE.call.kind==='real')endReal(false);leaveRoom();_leaveWorld();const D=showData;if(D&&D._baseVendors)D.vendors=[...D._baseVendors]};
const _op=operateBooth;window.operateBooth=function(){_op();MP.room&&MP.room.track({op:true})};
const _lb=leaveBooth;window.leaveBooth=function(){_lb();MP.room&&MP.room.track({op:false})};
const _prox=FORMS.prox;FORMS.prox=f=>{const t=f.msg.value.trim();if(t&&MP.room)MP.room.send('say',{uid:MP.uid,n:ME.name,text:t.slice(0,200)});_prox(f)};

/* ================= real offers, orders and sales ================= */
async function newRow(o){try{return await NET.createOffer({by_user:MP.uid,show_key:MP.roomKey||null,...o})}catch(e){toast('Couldn’t send that: '+NET.friendly(e));return null}}
async function setRow(id,patch){try{const r=await NET.updateOffer(id,patch);processRow(r);return r}catch(e){toast('Couldn’t update that: '+NET.friendly(e));return null}}
function chatTo(v,m){(S.chat[v.id]=S.chat[v.id]||[]).push(m);try{renderLog(v)}catch(e){}}
const _respond=respond;
window.respond=function(v,c,amt){if(!v.real)return _respond(v,c,amt);
  newRow({kind:'offer',buyer:MP.uid,seller:v.uid,buyer_name:ME.name,seller_name:v.person||v.name,cards:[cardRef(c)],amount:amt}).then(r=>{if(r)chatTo(v,{f:'sys',t:`Offer of ${money(amt)} sent to ${v.person||v.name}. Their answer shows up here${v.online?'':' when they’re back online'}.`})})};
const _lotOffer=FORMS.lotOffer;
FORMS.lotOffer=f=>{const v=VBY[f.dataset.id];if(!v||!v.real)return _lotOffer(f);const cs=pickCards(v),amt=Math.round(parseFloat(f.amt.value.replace(/[$,]/g,''))*100)/100;if(!(amt>0)||!cs.length)return toast('Enter an offer for the lot');
  newRow({kind:'offer',buyer:MP.uid,seller:v.uid,buyer_name:ME.name,seller_name:v.person||v.name,cards:cs.map(cardRef),amount:amt}).then(r=>{if(!r)return;S.lot[v.id]={msg:`Lot offer of ${money(amt)} sent to ${v.person||v.name}. You’ll see their answer here.`};renderLot(v)})};
const _vwHold=ACT.vwHold;ACT.vwHold=async()=>{const v=VBY[VW.vid],c=findCard(VW.vid,VW.cid);if(!v||!v.real)return _vwHold();if(!c||c.sold)return;
  const r=await newRow({kind:'hold',buyer:MP.uid,seller:v.uid,buyer_name:ME.name,seller_name:v.person||v.name,cards:[cardRef(c)],amount:+c.price});if(r)toast(`Asked ${v.person||v.name} to hold it for 15 minutes`)};
ACT.ofTrade=id=>{const o=S.offers.find(x=>x.id===id);if(!o||!o.real)return;if(o.cds.some(c=>!c||c.sold))return toast('One of those cards already sold');
  /* seller perspective: I give o.cds, I get o.give, cash from them = +amount, so my cash = -amount */
  bookTrade(o.party,o.cds,o.give,-(+o.real.amount||0));S.offers=S.offers.filter(x=>x!==o);renderOffers();try{syncBooth(VBY.me)}catch(e){}refreshView&&refreshView();
  setRow(o.real.id,{status:'completed',by_user:MP.uid});toast(`Trade done with ${o.real.buyer_name}. Your cards to ship are on your packing list.`)};
FORMS.ofTradeCash=f=>{const o=S.offers.find(x=>x.id===f.dataset.id);if(!o||!o.real)return;const dir=f.dir?f.dir.value:'them',a=Math.abs(parseFloat(String(f.amt.value).replace(/[$,]/g,''))||0);if(dir!=='even'&&!a)return toast('Enter a cash amount');const v=dir==='even'?0:dir==='me'?-a:a;setRow(o.real.id,{status:'countered',amount:v,by_user:MP.uid});S.offers=S.offers.filter(x=>x!==o);renderOffers();toast(`Countered: ${v>0?money(v)+' cash from them':v<0?money(-v)+' cash from you':'straight up'}`)};
ACT.ofHold=id=>{const o=S.offers.find(x=>x.id===id);if(!o||!o.real)return;const until=Date.now()+15*60000;o.cds.forEach(c=>c.hold={uid:o.real.buyer,name:o.real.buyer_name,until});save(true);try{syncBooth(VBY.me)}catch(e){}
  setRow(o.real.id,{status:'accepted',by_user:MP.uid,note:String(until)});S.offers=S.offers.filter(x=>x!==o);renderOffers();toast(`Holding it for ${o.real.buyer_name} until ${new Date(until).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}`)};
const _trTake=ACT.trTake;ACT.trTake=vid=>{const v=VBY[vid];if(!v||!v.real)return _trTake(vid);const T=tradeOf(v);if(!T.counterRow)return;const id=T.counterRow;T.counterRow=null;T.pendingRow=id;T.msg='Accepted. Waiting for them to finish the trade…';T.counter=null;renderVBody(v);
  NET.updateOffer(id,{status:'accepted',by_user:MP.uid}).then(r=>processRow(r)).catch(e=>toast('Couldn’t update that: '+NET.friendly(e)))};
async function cancelTradeRow(v,quiet){const T=tradeOf(v),id=T.pendingRow||T.counterRow;T.pendingRow=null;T.counterRow=null;T.counter=null;ME.inv.forEach(c=>{if(c.pendTrade===v.id){c.pending=false;delete c.pendTrade}});if(!id)return;const r=MP.rows[id];const ids=((r&&r.ship&&r.ship.give)||[]).map(x=>x.id);ME.inv.forEach(c=>{if(ids.includes(c.id)){c.pending=false;delete c.pendTrade}});
  try{await NET.updateOffer(id,{status:'cancelled',by_user:MP.uid})}catch(e){}if(!quiet)toast('Trade cancelled')}
const _trCancel=ACT.trCancel;ACT.trCancel=async vid=>{const v=VBY[vid];if(!v||!v.real)return _trCancel(vid);await cancelTradeRow(v);const T=tradeOf(v);T.msg=null;renderVBody(v)};
ACT.openTrade=async vid=>{const v=VBY[vid];if(!v)return;if(v.real)await openReal(v.uid,'show');else openTable(v,'show');setTimeout(()=>tvPanel('trade'),60)};
const _trSend=ACT.trSend;ACT.trSend=async vid=>{const v=VBY[vid];if(!v||!v.real)return _trSend(vid);if(needTurn(v))return toast(`Get in ${v.person||v.name}’s line to deal first`);{const T0=tradeOf(v);if(T0.pendingRow||T0.counterRow)await cancelTradeRow(v,true)}
  const {T,getC,giveC}=tradeParts(v),c=+T.cash||0;if(!getC.length)return toast('Pick something from their table first');
  const r=await newRow({kind:'trade',buyer:MP.uid,seller:v.uid,buyer_name:ME.name,seller_name:v.person||v.name,cards:getC.map(cardRef),amount:c,ship:{give:giveC.map(x=>({...cardRef(x),grade:x.grade,cost:x.cost}))}});
  if(!r)return;giveC.forEach(x=>{x.pending=true;x.pendTrade=v.id});T.pendingRow=r.id;T.msg=`Trade sent to ${v.person||v.name}. Their answer pops up here and on your screen.`;T.counter=null;MP.trades=MP.trades||{};MP.trades[r.id]=vid;renderVBody(v);toast('Trade proposal sent')};
const _doPitch=doPitch;
window.doPitch=function(v,c,k){if(!v.real)return _doPitch(v,c,k);if(needTurn(v))return toast(`Get in ${v.person||v.name}’s line to deal first`);S.pitch[k]={msg:`Pitched to ${v.person||v.name} at ${money(c.price)}. Their answer pops up when they respond.`,wait:true};
  newRow({kind:'pitch',buyer:v.uid,seller:MP.uid,buyer_name:v.person||v.name,seller_name:ME.name,cards:[cardRef(c)],amount:c.price})};
const _doBundle=doBundle;
window.doBundle=function(v,cs,amt){if(!v.real)return _doBundle(v,cs,amt);if(needTurn(v))return toast(`Get in ${v.person||v.name}’s line to deal first`);S.bundle[v.id]={ids:cs.map(c=>c.id),wait:true,msg:`Bundle of ${cs.length} pitched to ${v.person||v.name} at ${money(amt)}. Their answer pops up when they respond.`};
  newRow({kind:'pitch',buyer:v.uid,seller:MP.uid,buyer_name:v.person||v.name,seller_name:ME.name,cards:cs.map(cardRef),amount:amt})};
const _placeOrder=placeOrder;
window.placeOrder=ACT.placeOrder=async function(){if(!CO||CO.done)return;const {v,cs,tot,opts}=CO;if(!v.real)return _placeOrder();CO.done=true;
  const o=opts.find(x=>x.id===CO.ship),addr=($('#addr')?.value||CO.addr).trim();
  const r=await newRow({kind:'order',buyer:MP.uid,seller:v.uid,buyer_name:ME.name,seller_name:v.person||v.name,cards:cs.map(cardRef),amount:tot,ship:{id:o.id,payer:CO.payer,cost:o.cost,addr}});if(!r)return;
  cs.forEach(c=>{c.held=false;c.pending=true});S.deal[v.id]=(S.deal[v.id]||[]).filter(id=>!cs.some(c=>c.id===id));try{renderInv(v)}catch(e){}
  openModal(`<div class="sec"><span class="eyebrow">Order sent</span><h2>Waiting for ${esc(v.person||v.name)}</h2><p>${cs.length} card${cs.length>1?'s':''} for ${money(tot)}${CO.payer==='buyer'?` plus ${money(o.cost)} shipping`:''}. ${v.online?'They’re online, so it should confirm in a moment.':'It confirms as soon as they’re back online.'} The cards land in your binder when it does.</p><p class="mute" style="font-size:12.5px">Demo money. Nothing is charged.</p><button class="btn gold" data-act="closeModal" style="justify-self:start">Keep shopping</button></div>`)};
/* seller: fulfill an order or an accepted deal */
function myCards(r){return r.cards.map(ref=>ME.inv.find(c=>c.id===ref.id&&!c.sold))}
MP.done=new Set();
function fulfill(r){if(MP.done.has(r.id))return;MP.done.add(r.id);const cds=myCards(r);if(cds.some(c=>!c))return setRow(r.id,{status:'declined',note:'Already sold',by_user:MP.uid});if(cds.some(c=>c.hold&&c.hold.until>Date.now()&&c.hold.uid&&c.hold.uid!==r.buyer))return setRow(r.id,{status:'declined',note:'On hold for another buyer',by_user:MP.uid});
  const party=realParty(r.buyer,r.buyer_name),opts=shipFor(cds,+r.amount),ship=opts.find(o=>o.id===r.ship?.id)||opts.find(o=>o.id===(+r.amount>=500?'pri':'bmwt'))||opts[0],payer=r.ship?.payer||'buyer';
  const res=completeSale(party,cds,+r.amount,ship,payer);if(Array.isArray(party.inv))party.inv=party.inv.filter(c=>!cds.some(x=>x.id===c.id&&c.owner===undefined));
  S.offers=S.offers.filter(o=>o.id!=='r_'+r.id);renderOffers();rerenderOpen();refreshView();try{logSale(r.buyer_name,cds,+r.amount)}catch(e){}
  toast(`Sold to ${r.buyer_name}: ${cds.length} card${cds.length>1?'s':''} for ${money(+r.amount)} · ${res.profit>=0?'profit':'loss'} ${signed(res.profit)}. It’s on your packing list.`);
  setRow(r.id,{status:'completed',by_user:MP.uid,ship:{id:ship.id,payer,cost:ship.cost,addr:r.ship?.addr||''}})}
function dockAdd(r){const cds=myCards(r);if(cds.some(c=>!c))return setRow(r.id,{status:'declined',note:'Already sold',by_user:MP.uid});
  const party=realParty(r.buyer,r.buyer_name);S.offers=S.offers.filter(o=>o.id!=='r_'+r.id);
  if(r.kind==='trade'){const give=(r.ship&&r.ship.give)||[];S.offers.unshift({id:'r_'+r.id,real:r,party,cds,cd:cds[0],amt:+r.amount,max:1e12,tries:0,kind:'trade',give,via:'Trade offer'});S.offersOpen=true;renderOffers();return toast(`${r.buyer_name} wants to trade for your ${cds.length>1?cds.length+' cards':cds[0].name}`)}
  if(r.kind==='hold'){S.offers.unshift({id:'r_'+r.id,real:r,party,cds,cd:cds[0],amt:+r.amount,max:1e12,tries:0,kind:'hold',via:'Hold request'});S.offersOpen=true;renderOffers();return toast(`${r.buyer_name} asked you to hold your ${cds[0].name}`)}
  S.offers.unshift({id:'r_'+r.id,real:r,party,cds,cd:cds[0],amt:+r.amount,max:1e12,tries:0,via:r.kind==='pitch'?`${r.buyer_name} countered your pitch`:`From ${r.buyer_name} · real person`,msg:r.note||''});
  S.offersOpen=true;renderOffers();toast(`${r.buyer_name} offered ${money(+r.amount)} for ${cds.length>1?cds.length+' of your cards':'your '+cds[0].name}`)}
function dockRemove(r){S.offers=S.offers.filter(o=>o.id!=='r_'+r.id);renderOffers()}
/* buyer: cards arrive when the seller confirms */
function receive(r){if(MP.got&&MP.got.has(r.id))return;(MP.got=MP.got||new Set()).add(r.id);
  const n=r.cards.length,amt=+r.amount,shipPaid=r.ship&&r.ship.payer==='buyer'?+r.ship.cost||0:0,al=allocate(r.cards,amt),no='SR-'+r.id.slice(0,5).toUpperCase(),ts=Date.now();
  r.cards.forEach((c,i)=>{const share=+(shipPaid*(amt?al[i]/amt:1/n)).toFixed(2),total=+(al[i]+share).toFixed(2);
    const L={no,fromName:r.seller_name,fromCity:'',toAddr:r.ship?.addr||ME.name,svc:'USPS GROUND ADVANTAGE',l:'G',cost:+(r.ship?.cost||0),payer:r.ship?.payer||'buyer',trk:genTrk(),cardName:n>1?`${n} cards`:c.name,grade:n>1?'lot':c.grade};
    ME.ledger.unshift({id:n>1?`${no}-${i+1}`:no,order:no,ts,side:'buy',card:{name:c.name,year:c.year,set:c.set,num:c.num,grade:c.grade,...(c.img?{img:c.img}:{})},party:r.seller_name,price:al[i],ship:share,total,where:S.view==='room'?showData.name:'Marketplace',label:L});
    ME.inv.unshift(mkMine({name:c.name,year:c.year,set:c.set,num:c.num,grade:c.grade,cost:total,price:c.price||al[i],mkt:c.mkt||c.price,forSale:false,from:r.seller_name}));const m=ME.inv[0];if(c.img)m.img=JSON.parse(JSON.stringify(c.img))});
  const v=VBY['u_'+r.seller];if(v){v.inv=v.inv.filter(c=>!r.cards.some(x=>x.id===c.id));try{renderInv(v)}catch(e){}chatTo(v,{f:'sys',t:`${r.seller_name} confirmed order ${no}. ${n>1?n+' cards are':'The card is'} in your binder.`})}
  save(true);renderTabs();refreshView();toast(`${r.seller_name} confirmed your order. ${n>1?n+' cards are':'The card is'} in your binder.`);
  NET.updateOffer(r.id,{received:true}).catch(()=>{})}
/* buyer: a counter or a pitch to answer */
function buyerNote(r){MP.notes=MP.notes.filter(x=>x.id!==r.id);MP.notes.push(r);const v=VBY['u_'+r.seller];
  if(v)chatTo(v,{f:'v',t:r.kind==='pitch'?`${r.seller_name} offers you ${r.cards.length>1?r.cards.length+' cards':r.cards[0].name} for ${money(+r.amount)}.`:`${r.seller_name} countered at ${money(+r.amount)}.`,btn:{act:'rAccept',id:r.id,label:`Accept ${money(+r.amount)}`}});
  showNote()}
function showNote(){const el=$('#dealNote'),r=MP.notes[0];if(!r){el.hidden=true;return}const names=r.cards.map(c=>c.name).join(', ');
  el.innerHTML=`<div class="av" style="background:${MP.profiles[r.seller]?.color||'#3db5ff'}">${initials(r.seller_name||'?')}</div><div style="min-width:0"><b>${r.kind==='pitch'?`${esc(r.seller_name)} offers you ${r.cards.length>1?r.cards.length+' cards':'a card'}`:`${esc(r.seller_name)} countered`}: ${money(+r.amount)}</b><span class="sub">${esc(names)}</span></div><button class="chbtn" data-act="rLater" data-id="${r.id}" aria-label="Later">×</button>
   <div class="acts"><button class="btn gold sm" data-act="rAccept" data-id="${r.id}">Accept ${money(+r.amount)}</button>${(()=>{const list=r.cards.reduce((t,c)=>t+(+c.price||0),0),k1=r.cards.length===1?`c:u_${r.seller}|${r.cards[0].id}`:`lot:u_${r.seller}`,mine=S.mine['r:'+r.id]||S.mine[k1];return mine&&mine<+r.amount?qcHTML('rCounter',r.id,list,+r.amount,mine):qoHTML('rCounter',r.id,+r.amount).replace('Quick offer','Quick counter')})()}<form data-form="rCounter" data-id="${r.id}" style="display:flex;gap:6px;flex:1 1 160px"><div class="amt sm" style="flex:1"><span class="mute">$</span><input name="amt" inputmode="decimal" placeholder="Custom" aria-label="Custom counter amount" autocomplete="off"></div><button class="btn ghost sm">Counter</button></form><button class="btn ghost sm" data-act="rDecline" data-id="${r.id}">Decline</button></div>`;el.hidden=false}
ACT.rAccept=id=>{const r=MP.rows[id];if(!r)return;MP.notes=MP.notes.filter(x=>x.id!==id);showNote();setRow(id,{status:'accepted',by_user:MP.uid});toast(`Accepted. ${r.seller_name} confirms and the cards land in your binder.`)};
ACT.rDecline=id=>{const r=MP.rows[id];MP.notes=MP.notes.filter(x=>x.id!==id);showNote();setRow(id,{status:'declined',by_user:MP.uid});if(r)toast(`Declined ${r.seller_name}’s ${r.kind==='pitch'?'offer':'counter'}`)};
ACT.rLater=id=>{MP.notes=MP.notes.filter(x=>x.id!==id).concat(MP.notes.filter(x=>x.id===id));$('#dealNote').hidden=true};
FORMS.rCounter=f=>{const id=f.dataset.id,amt=Math.round(parseFloat(f.amt.value.replace(/[$,]/g,''))*100)/100;if(!(amt>0))return toast('Enter a number');MP.notes=MP.notes.filter(x=>x.id!==id);showNote();setRow(id,{status:'countered',amount:amt,by_user:MP.uid});toast(`Counter of ${money(amt)} sent`)};
function processRow(r,initial){if(!r||!r.id||!MP.uid)return;const prev=MP.rows[r.id];if(prev&&prev.updated_at&&r.updated_at&&r.updated_at<prev.updated_at)return;if(prev&&['completed','declined','cancelled'].includes(prev.status)&&!['completed','declined','cancelled'].includes(r.status))return;MP.rows[r.id]=r;try{if(LINE.serving&&(r.buyer===LINE.serving||r.seller===LINE.serving))LINE.last=Date.now()}catch(e){}
  if(r.status==='cancelled'){MP.notes=MP.notes.filter(x=>x.id!==r.id);try{showNote()}catch(e){}if(r.buyer===MP.uid&&r.kind==='trade'){const ids=((r.ship&&r.ship.give)||[]).map(x=>x.id);ME.inv.forEach(c=>{if(ids.includes(c.id)){c.pending=false;delete c.pendTrade}})}if(r.buyer===MP.uid&&r.by_user!==MP.uid&&!initial){const v=VBY['u_'+r.seller];if(v){(r.cards||[]).forEach(x=>{const c=v.inv.find(y=>y.id===x.id);if(c)c.pending=false})}}}
  const key=r.id+'|'+r.status+'|'+r.amount+'|'+r.received;if(MP.seen.has(key))return;MP.seen.add(key);
  const seller=r.seller===MP.uid,buyer=r.buyer===MP.uid,mine=r.by_user===MP.uid,old=Date.now()-Date.parse(r.updated_at||r.created_at)>7*864e5;
  if(seller){if(r.status==='pending'&&r.kind==='order')return fulfill(r);
    if(r.status==='accepted'&&!mine&&r.kind==='trade'){if(MP.done.has(r.id))return;MP.done.add(r.id);const cds=myCards(r);if(cds.some(c=>!c))return setRow(r.id,{status:'declined',note:'Already sold',by_user:MP.uid});bookTrade(realParty(r.buyer,r.buyer_name),cds,(r.ship&&r.ship.give)||[],-(+r.amount||0));try{syncBooth(VBY.me)}catch(e){}refreshView&&refreshView();setRow(r.id,{status:'completed',by_user:MP.uid});return toast(`Trade done with ${r.buyer_name}`)}
    if(r.status==='accepted'&&!mine)return fulfill(r);
    if(old)return;
    if((r.status==='pending'&&(r.kind==='offer'||r.kind==='hold'||r.kind==='trade'))||(r.status==='countered'&&!mine))return dockAdd(r);
    if(r.status==='declined'&&!mine){dockRemove(r);if(!initial)toast(`${r.buyer_name} passed on your ${r.kind==='pitch'?'pitch':'counter'}`);return}
    if(r.status==='cancelled'||r.status==='completed')return dockRemove(r)}
  if(buyer&&r.kind==='trade'){const v=VBY['u_'+r.seller];
    if(r.status==='completed'&&!r.received){if(MP.got&&MP.got.has(r.id))return;(MP.got=MP.got||new Set()).add(r.id);const ids=((r.ship&&r.ship.give)||[]).map(x=>x.id),give=ME.inv.filter(c=>ids.includes(c.id)&&!c.sold);
      bookTrade(v||{name:r.seller_name,city:''},give,r.cards,+r.amount);if(v){v.inv.forEach(c=>{if(r.cards.some(x=>x.id===c.id))c.sold=true});const T=tradeOf(v);T.done=`${r.seller_name} accepted. You got ${r.cards.map(c=>c.name).join(', ')}. Your cards to ship are on your packing list.`;T.msg=null;T.pendingRow=null;T.counterRow=null;try{renderInv(v);renderVBody(v)}catch(e){}}
      refreshView&&refreshView();toast(`${r.seller_name} accepted your trade`);NET.updateOffer(r.id,{received:true}).catch(()=>{});return}
    if(r.status==='declined'&&!mine&&!initial){const ids=((r.ship&&r.ship.give)||[]).map(x=>x.id);ME.inv.forEach(c=>{if(ids.includes(c.id))c.pending=false});if(v){const T=tradeOf(v);T.pendingRow=null;T.counterRow=null;T.counter=null;T.msg=`${r.seller_name} passed on that trade${r.note?': '+r.note:''}.`;try{renderVBody(v)}catch(e){}chatTo(v,{f:'v',t:`${r.seller_name} passed on your trade.`})}toast(`${r.seller_name} passed on your trade`)}
    if(r.status==='countered'&&!mine&&!initial){if(v){const T=tradeOf(v);T.counter=+r.amount;T.msg=`${r.seller_name} would do it for ${+r.amount>0?money(+r.amount)+' cash from you':+r.amount<0?money(-r.amount)+' cash to you':'straight up'}.`;T.counterRow=r.id;T.pendingRow=null;try{renderVBody(v)}catch(e){}chatTo(v,{f:'v',t:`${r.seller_name} countered your trade: ${+r.amount>0?money(+r.amount)+' cash from you':+r.amount<0?money(-r.amount)+' cash to you':'straight up'}.`,btn:{act:'openTrade',id:v.id,label:'Open trade'}})}toast(`${r.seller_name} countered your trade. Open their table → Trade to answer.`)}
    return}
  if(buyer&&r.kind==='hold'){if(initial||mine)return;const v=VBY['u_'+r.seller],until=+(r.note||0);
    if(r.status==='accepted'){if(v)v.inv.forEach(c=>{if(r.cards.some(x=>x.id===c.id))c.hold={uid:MP.uid,name:ME.name,until}});if(v)chatTo(v,{f:'v',t:`${r.seller_name}: I’ll hold it for you until ${new Date(until).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}.`});toast(`${r.seller_name} is holding it for you until ${new Date(until).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}`);rerenderOpen()}
    else if(r.status==='declined')toast(`${r.seller_name} can’t hold that one right now`);return}
  if(buyer){if(r.status==='completed'&&!r.received)return receive(r);
    if(old)return;
    if((r.status==='countered'&&!mine)||(r.status==='pending'&&r.kind==='pitch'&&!mine))return buyerNote(r);
    if(r.status==='declined'&&!mine&&!initial){const v=VBY['u_'+r.seller];if(v){v.inv.forEach(c=>{if(r.cards.some(x=>x.id===c.id))c.pending=false});chatTo(v,{f:'sys',t:`${r.seller_name} declined${r.note?': '+r.note:''}.`})}toast(`${r.seller_name} declined ${r.kind==='order'?'the order':'your offer'}${r.note?' ('+r.note+')':''}`)}}}
/* seller answers to real offers from the offers dock */
const _confirmSale=confirmSale;
window.confirmSale=ACT.confirmSale=function(){if(!SO||SO.done)return;const o=S.offers.find(x=>x.id===SO.offerId),real=o&&o.real,ship=SO.opts.find(x=>x.id===SO.ship),payer=SO.payer;_confirmSale();
  if(real)setRow(real.id,{status:'completed',by_user:MP.uid,amount:SO.price,ship:{id:ship.id,payer,cost:ship.cost}})};
const _confirmAll=confirmAll;
window.confirmAll=ACT.confirmAll=function(){const rows=(S.allRows||[]).filter(r=>r.o.real).map(r=>({row:r.o.real,ship:r.ship,amt:r.o.amt}));_confirmAll();
  rows.forEach(x=>setRow(x.row.id,{status:'completed',by_user:MP.uid,amount:x.amt,ship:{id:x.ship.id,payer:'buyer',cost:x.ship.cost}}))};
const _ofDecline=ACT.ofDecline;ACT.ofDecline=id=>{const o=S.offers.find(x=>x.id===id);if(o&&o.real)setRow(o.real.id,{status:'declined',by_user:MP.uid});_ofDecline(id)};
const _ofCounter=FORMS.ofCounter;FORMS.ofCounter=f=>{const o=S.offers.find(x=>x.id===f.dataset.id);if(!o||!o.real)return _ofCounter(f);const amt=Math.round(parseFloat(f.amt.value.replace(/[$,]/g,''))*100)/100;if(!(amt>0))return toast('Enter a number');
  setRow(o.real.id,{status:'countered',amount:amt,by_user:MP.uid});S.offers=S.offers.filter(x=>x!==o);renderOffers();toast(`Counter of ${money(amt)} sent to ${o.real.buyer_name}`)};

/* ================= marketplace: real people's tables ================= */
const _rmb=renderMarketBody;
window.renderMarketBody=function(){_rmb();const host=$('#mkbody');if(!host||MP.mkLoading)return;MP.mkLoading=true;
  NET.listings().then(async ls=>{MP.mkLoading=false;const by={};ls.forEach(l=>{if(l.owner!==MP.uid)(by[l.owner]=by[l.owner]||[]).push(l)});await loadParties(Object.keys(by).filter(u=>!MP.profiles[u]));
    Object.entries(by).forEach(([u,a])=>MP.listings[u]=a);const people=Object.keys(by);if(!$('#mkbody'))return;$('#realmk')?.remove();
    $('#mkbody').insertAdjacentHTML('afterbegin',`<div id="realmk"><div class="sectionlabel">Real people selling · ${people.length}</div>${people.length?`<div class="reallist">${people.map(u=>{const p=MP.profiles[u]||{name:'Collector'},a=by[u],on=!!MP.online[u],lo=Math.min(...a.map(l=>+l.price)),hi=Math.max(...a.map(l=>+l.price));
      return `<div class="realrow"><div class="vava" style="background:${p.color||'#3db5ff'};width:38px;height:38px;font-size:14px">${initials(p.table_name||p.name)}</div><div class="who"><b>${esc(p.role==='vendor'&&p.table_name?p.table_name:p.name)}</b><span><span class="dot ${on?'on':''}"></span> ${on?'Online now':'Offline · offers wait for them'} · ${a.length} card${a.length>1?'s':''} · ${money(lo)}${hi>lo?'–'+money(hi):''}</span></div><button class="btn gold sm" data-act="visitReal" data-id="${u}">Visit</button></div>`}).join('')}</div>`:'<p class="mute" style="margin-bottom:18px">No one else is selling yet. Cards you mark “For sale” in My Cards show up here for everyone.</p>'}</div>`)}).catch(()=>{MP.mkLoading=false})};
ACT.visitReal=uid=>openReal(uid,'market');

/* ================= real voice calls (WebRTC mesh, up to 6 people) ================= */
const RTC=window.RTC={peers:{},req:null};
const ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}];
function sendRoom(ev,p){if(MP.room)MP.room.send(ev,{...p,from:MP.uid})}
function peerLevel(uid){return RTC.peers[uid]?.level||(window.STGP&&STGP[uid]?.level)||0}
function realCall(){const c=VOICE.call;return c&&c.kind==='real'?c:null}
function memberIds(c,all){return Object.keys(c.members).filter(u=>all||c.members[u].state!=='ringing')}
function pName(uid){return MP.peers[uid]?.name||realCall()?.members[uid]?.name||'Someone'}
function callLabel(c){const ids=Object.keys(c.members);if(!ids.length)return 'Call';const n=c.members[ids[0]].name;return ids.length>1?`${n} +${ids.length-1}`:n}
const _callPeople=callPeople;window.callPeople=function(c){if(!c||c.kind!=='real')return _callPeople(c);
  return Object.entries(c.members).map(([u,m])=>({key:'u:'+u,name:m.name,color:MP.peers[u]?.color||m.color||'#5a6a8a',state:m.state,talking:peerLevel(u)>.04,cards:true}))};
const _callCands=callCandidates;window.callCandidates=function(c){if(!c||c.kind!=='real')return _callCands(c);
  return Object.values(MP.peers).filter(p=>!c.members[p.uid]).map(p=>{const r=MP.ra[p.uid],d=r&&player?r.av.position.distanceTo(player.position):null;return {key:'u:'+p.uid,name:p.name,color:p.color,sub:(p.role==='vendor'?'Vendor':'Collector')+(d!=null&&r.av.visible?` · ${Math.round(d)} m away`:''),d:d??999}}).sort((a,b)=>a.d-b.d).slice(0,8)};
function ringTimer(uid){setTimeout(()=>{const c=realCall();if(!c||!c.members[uid]||c.members[uid].state!=='ringing')return;sendRoom('talk',{t:'cancel',to:uid,call:c.id});const n=c.members[uid].name;delete c.members[uid];
  if(!Object.keys(c.members).length){VOICE.call=null;renderCall();vNote(n,'No answer')}else{renderCall();toast(`No answer from ${n}`)}},25000)}
window.talkReal=function(uid){const p=MP.peers[uid];if(!p)return toast('They’re not in this show right now');
  const c0=VOICE.call;if(c0&&c0.kind==='real')return inviteReal(uid);if(c0)return toast('End your current call first');
  const wait=(VOICE.cool['u:'+uid]||0)-Date.now();if(wait>0)return vNote(p.name,'Not right now'),toast(`${p.name} said not right now. Try again in ${Math.ceil(wait/1000)}s.`);
  const id=Math.random().toString(36).slice(2,10)+Date.now().toString(36);
  VOICE.call={kind:'real',id,state:'ringing',uid,name:p.name,members:{[uid]:{name:p.name,color:p.color,state:'ringing'}}};renderCall();requestMic();
  sendRoom('talk',{t:'req',to:uid,call:id,name:ME.name,with:[]});ringTimer(uid)};
function inviteReal(uid){const c=realCall(),p=MP.peers[uid];if(!c||!p)return;if(c.members[uid])return toast(`${p.name} is already in the call`);
  if(Object.keys(c.members).length>=5)return toast('Calls max out at 6 people');
  const wait=(VOICE.cool['u:'+uid]||0)-Date.now();if(wait>0)return toast(`${p.name} said not right now. Try again in ${Math.ceil(wait/1000)}s.`);
  c.members[uid]={name:p.name,color:p.color,state:'ringing'};c.adding=false;renderCall();toast(`Asking ${p.name} to join…`);
  sendRoom('talk',{t:'req',to:uid,call:c.id,name:ME.name,with:memberIds(c).filter(u=>u!==uid).map(u=>({uid:u,name:c.members[u].name}))});ringTimer(uid)}
const _callInvite=ACT.callInvite;ACT.callInvite=k=>{if(k&&k.startsWith('u:'))return inviteReal(k.slice(2));_callInvite(k)};
function sendRoster(c){const ms=[{uid:MP.uid,name:ME.name}].concat(memberIds(c).map(u=>({uid:u,name:c.members[u].name})));memberIds(c).forEach(u=>sendRoom('talk',{t:'roster',to:u,call:c.id,members:ms}))}
function ensurePeers(){const c=realCall();if(!c)return;memberIds(c).forEach(u=>{if(!RTC.peers[u])startPeer(u,MP.uid<u)})}
function dropMember(uid,msg){const c=realCall();if(!c||!c.members[uid])return;const n=c.members[uid].name;delete c.members[uid];closePeer(uid);
  if(!Object.keys(c.members).length){closeAll();VOICE.call=null;renderCall();toast(msg||`${n} ended the call`)}
  else{if(!memberIds(c).some(u=>c.members[u].state==='live')&&c.state==='live')c.state='connecting';if(c.uid===uid){c.uid=Object.keys(c.members)[0];}c.name=callLabel(c);renderCall();toast(msg||`${n} left the call`)}}
function onTalk(d){if(d.to!==MP.uid)return;const from=d.from,name=d.name||MP.peers[from]?.name||'Someone',c=realCall();
  if(d.t==='req'){if(c&&c.id===d.call)return;if(VOICE.req&&!VOICE.call)clearReq();
    if(VOICE.call||!vprefs().requests)return sendRoom('talk',{t:'no',to:from,call:d.call,name:ME.name,busy:!!VOICE.call});
    RTC.req={from,call:d.call,name,with:d.with||[]};const others=(d.with||[]).map(x=>x.name),el=$('#vreq');
    el.innerHTML=`<div class="av" style="background:${MP.peers[from]?.color||'#5a6a8a'}">${initials(name)}</div><div><b>${others.length?`${esc(name)} invited you to a call`:`${esc(name)} wants to talk`}</b><span class="sub">${others.length?`With ${esc(others.join(', '))} · real voice`:'Real voice call · only you two hear it'}</span></div><span></span><div class="acts"><button class="btn gold sm" data-act="rtYes" data-id="${from}">${others.length?'Join':'Accept'}</button><button class="btn ghost sm" data-act="rtNo" data-id="${from}">Not right now</button></div>`;el.hidden=false;
    clearTimeout(RTC.reqT);RTC.reqT=setTimeout(()=>{if(RTC.req&&RTC.req.from===from){RTC.req=null;el.hidden=true}},24000)}
  else if(d.t==='cancel'){if(RTC.req&&RTC.req.from===from&&RTC.req.call===d.call){RTC.req=null;$('#vreq').hidden=true}}
  else if(d.t==='yes'){if(!c||c.id!==d.call||!c.members[from])return;c.members[from].state='connecting';if(c.state==='ringing'){c.state='connecting'}renderCall();sendRoster(c);ensurePeers()}
  else if(d.t==='no'){if(!c||c.id!==d.call||!c.members[from]||c.members[from].state!=='ringing')return;VOICE.cool['u:'+from]=Date.now()+30000;delete c.members[from];
    const txt=d.busy?'On another call':'Not right now';if(!Object.keys(c.members).length){VOICE.call=null;renderCall();vNote(name,txt)}else{renderCall();toast(`${name}: ${txt}`)}}
  else if(d.t==='roster'){if(!c||c.id!==d.call)return;(d.members||[]).forEach(m=>{if(m.uid===MP.uid||c.members[m.uid])return;c.members[m.uid]={name:m.name,color:MP.peers[m.uid]?.color,state:'connecting'};if(c.state==='live')toast(`${m.name} joined the call`)});c.name=callLabel(c);renderCall();ensurePeers()}
  else if(d.t==='end'||d.t==='leave'){if(c&&(!d.call||c.id===d.call))dropMember(from,Object.keys(c.members).length>1?`${name} left the call`:`${name} ended the call`)}}
ACT.rtYes=async uid=>{const q=RTC.req;RTC.req=null;$('#vreq').hidden=true;const p=MP.peers[uid];if(!p||!q)return;
  const ms={[uid]:{name:p.name,color:p.color,state:'connecting'}};q.with.forEach(x=>{if(x.uid!==MP.uid)ms[x.uid]={name:x.name,color:MP.peers[x.uid]?.color,state:'connecting'}});
  VOICE.call={kind:'real',id:q.call,state:'connecting',uid,name:p.name,members:ms};VOICE.call.name=callLabel(VOICE.call);renderCall();await requestMic();sendRoom('talk',{t:'yes',to:uid,call:q.call,name:ME.name});ensurePeers()};
ACT.rtNo=uid=>{const q=RTC.req;RTC.req=null;$('#vreq').hidden=true;sendRoom('talk',{t:'no',to:uid,call:q?.call,name:ME.name});toast(`You told ${MP.peers[uid]?.name||'them'}: Not right now`)};
function startPeer(uid,caller){const c=realCall();if(!c)return null;closePeer(uid);
  const pc=new RTCPeerConnection({iceServers:ICE}),P=RTC.peers[uid]={pc,uid,call:c.id,queue:[],level:0,chain:Promise.resolve()};
  pc.onicecandidate=e=>{if(e.candidate)sendRoom('rtc',{to:uid,call:P.call,cand:e.candidate.toJSON()})};
  pc.ontrack=e=>{const st=e.streams[0]||new MediaStream([e.track]);if(!P.audio){P.audio=new Audio();P.audio.autoplay=true;P.audio.playsInline=true}P.audio.srcObject=st;P.audio.play().catch(()=>toast('Tap anywhere to hear them'));
    try{const C=window.AudioContext||window.webkitAudioContext;RTC.ctx=RTC.ctx||new C();const src=RTC.ctx.createMediaStreamSource(st);P.an=RTC.ctx.createAnalyser();P.an.fftSize=512;P.buf=new Uint8Array(512);src.connect(P.an)}catch(err){}};
  const onState=()=>{const s=pc.connectionState,ice=pc.iceConnectionState,c=realCall();if(!c||RTC.peers[uid]!==P||!c.members[uid])return;
    if(s==='connected'||ice==='connected'||ice==='completed'){if(c.members[uid].state==='live')return;c.members[uid].state='live';if(c.state!=='live'){c.state='live';c.start=c.start||Date.now()}renderCall()}
    else if(s==='failed'||ice==='failed'){dropMember(uid,`Voice couldn’t connect to ${c.members[uid].name} on this network. Use chat instead.`)}};
  pc.onconnectionstatechange=onState;pc.oniceconnectionstatechange=onState;
  P.chain=P.chain.then(async()=>{await requestMic();if(VOICE.stream)VOICE.stream.getAudioTracks().forEach(t=>{t.enabled=!(realCall()&&realCall().muted);pc.addTrack(t,VOICE.stream)});else pc.addTransceiver('audio',{direction:'recvonly'});
    if(caller){const off=await pc.createOffer();await pc.setLocalDescription(off);sendRoom('rtc',{to:uid,call:P.call,sdp:pc.localDescription.toJSON()})}}).catch(e=>console.error(e));
  return P}
function onRtc(d){if(d.to!==MP.uid)return;const c=realCall();if(!c||d.call!==c.id)return;let P=RTC.peers[d.from];
  if(!P){if(!c.members[d.from])c.members[d.from]={name:pName(d.from),color:MP.peers[d.from]?.color,state:'connecting'};P=startPeer(d.from,false);if(!P)return}
  P.chain=P.chain.then(async()=>{const pc=P.pc;if(d.sdp){await pc.setRemoteDescription(d.sdp);if(d.sdp.type==='offer'){const ans=await pc.createAnswer();await pc.setLocalDescription(ans);sendRoom('rtc',{to:d.from,call:P.call,sdp:pc.localDescription.toJSON()})}
      for(const x of P.queue)await pc.addIceCandidate(x).catch(()=>{});P.queue=[]}
    if(d.cand){if(pc.remoteDescription)await pc.addIceCandidate(d.cand).catch(()=>{});else P.queue.push(d.cand)}}).catch(e=>console.error(e))}
function closePeer(uid){const P=RTC.peers[uid];if(!P)return;try{P.pc.close()}catch(e){}if(P.audio){P.audio.srcObject=null}delete RTC.peers[uid]}
function closeAll(){Object.keys(RTC.peers).forEach(closePeer)}
function endReal(silent,msg){const c=realCall();if(c&&!silent)Object.keys(c.members).forEach(u=>sendRoom('talk',{t:c.members[u].state==='ringing'?'cancel':'leave',to:u,call:c.id,name:ME.name}));closeAll();VOICE.call=null;renderCall();if(msg)toast(msg)}
window.endReal=endReal;
const _endCall=endCall;window.endCall=function(msg){const c=realCall();if(c){const g=Object.keys(c.members).length>1;return endReal(false,msg||(g?'You left the call':`Call with ${c.name} ended`))}return _endCall(msg)};
ACT.endCall=()=>endCall();
const _callMute=ACT.callMute;ACT.callMute=()=>{_callMute();const c=realCall();if(c&&VOICE.stream)VOICE.stream.getAudioTracks().forEach(t=>t.enabled=!c.muted)};
const _callCards=ACT.callCards;ACT.callCards=id=>{const c=realCall();if(c){c.min=true;c.adding=false;renderCall();const u=id&&id.startsWith('u:')?id.slice(2):c.uid;return openReal(u,'show')}_callCards(id)};
const _talkTo=ACT.talkTo;ACT.talkTo=n=>{const r=Object.values(MP.peers).find(p=>p.name===n);if(r)return talkReal(r.uid);_talkTo(n)};
const _boothVoice=ACT.boothVoice;ACT.boothVoice=id=>{const v=VBY[id];if(v&&v.real)return talkReal(v.uid);_boothVoice(id)};
setInterval(()=>{for(const P of Object.values(RTC.peers)){if(P.an){P.an.getByteTimeDomainData(P.buf);let s=0;for(let i=0;i<P.buf.length;i++){const x=(P.buf[i]-128)/128;s+=x*x}P.level=Math.sqrt(s/P.buf.length)}else P.level=0}
  const c=realCall();if(c&&c.state==='live')callTickUI(c)},150);
document.addEventListener('pointerdown',()=>{for(const P of Object.values(RTC.peers)){if(P.audio&&P.audio.paused&&P.audio.srcObject)P.audio.play().catch(()=>{})}},true);


/* ================= deal line: one person at a time at real tables ================= */
const LINE=MP.line={serving:null,sname:'',since:0,last:0,queue:[],paused:false};MP.lines={};
const IDLE_MS=4*60000;
function hostOpen(){return ME.role!=='vendor'||!!S.op}
function lineState(){return {t:'state',host:MP.uid,serving:LINE.serving,sname:LINE.sname,queue:LINE.queue.map(q=>({uid:q.uid,name:q.name})),open:hostOpen()&&!LINE.paused}}
function lineSend(){if(MP.room)sendRoom('q',lineState());try{renderOffers()}catch(e){}}
function lineNext(){if(!LINE.serving&&LINE.queue.length&&hostOpen()&&!LINE.paused){const n=LINE.queue.shift();LINE.serving=n.uid;LINE.sname=n.name;LINE.since=LINE.last=Date.now();toast(`Now serving ${n.name}`);try{runVisitor&&runVisitor(n.name)}catch(e){}}lineSend()}
function openRowsWith(uid,mineOnly){return Object.values(MP.rows).filter(r=>((r.buyer===uid&&r.seller===MP.uid)||(r.seller===uid&&r.buyer===MP.uid))&&['pending','countered'].includes(r.status)&&r.kind!=='order'&&(!mineOnly||r.by_user===MP.uid))}
async function closeDealsWith(uid,note){const open=openRowsWith(uid);for(const r of open){try{const u=await NET.updateOffer(r.id,{status:'cancelled',note:note||'Deal closed',by_user:MP.uid});processRow(u)}catch(e){}}return open.length}
async function lineEnd(reason){const u=LINE.serving;if(!u)return;const nm=LINE.sname;LINE.serving=null;LINE.sname='';await closeDealsWith(u,'Deal closed');sendRoom('q',{t:'ended',to:u,host:MP.uid,reason:reason||''});if(reason==='idle')toast(`${nm}’s turn timed out`);lineNext()}
function onQ(d){if(!d)return;
  if(d.t==='state'){const host=d.host;if(!host||host===MP.uid)return;MP.lines[host]=d;const v=VBY['u_'+host];if(!v)return;const was=S.q[v.id];
    v.lineLen=(d.queue||[]).length+(d.serving?1:0);v.lineOpen=d.open;
    if(d.serving===MP.uid){S.q[v.id]={state:'turn',real:true};if(!was||was.state!=='turn')realTurnPrompt(v)}
    else{const i=(d.queue||[]).findIndex(q=>q.uid===MP.uid);if(i>=0)S.q[v.id]={state:'waiting',pos:i+1,real:true};else if(was&&was.real&&!(was.state==='waiting'&&Date.now()-(was.at||0)<4000))delete S.q[v.id]}
    try{refreshParty(v);syncBooth(v);if(TV.v===v)tvMeta()}catch(e){}return}
  if(d.to!==MP.uid)return;const from=d.from;
  if(d.t==='join'){if(LINE.serving===from||LINE.queue.some(q=>q.uid===from))return lineSend();LINE.queue.push({uid:from,name:d.name||MP.peers[from]?.name||'Someone',at:Date.now()});toast(`${d.name||'Someone'} got in your line`);return lineNext()}
  if(d.t==='leave'){LINE.queue=LINE.queue.filter(q=>q.uid!==from);if(LINE.serving===from)return lineEnd('left');return lineSend()}
  if(d.t==='done'){if(LINE.serving===from)return lineEnd('done');return}
  if(d.t==='ask')return lineSend();
  if(d.t==='act'){if(LINE.serving===from)LINE.last=Date.now();return}
  if(d.t==='ended'){const v=VBY['u_'+d.host];if(!v)return;delete S.q[v.id];const T=S.trade&&S.trade[v.id];if(T){T.pendingRow=null;T.counterRow=null;T.counter=null}
    ME.inv.forEach(c=>{if(c.pendTrade===v.id){c.pending=false;delete c.pendTrade}});
    toast(d.reason==='idle'?`Your turn at ${v.name} ended after a few quiet minutes`:d.reason==='host'?`${v.person||v.name} ended your turn`:d.reason==='left'?`You left ${v.name}’s line`:`Thanks for stopping by ${v.name}`);try{refreshParty(v);syncBooth(v)}catch(e){}}}
function realTurnPrompt(v){vNote(v.person||v.name,'You’re up');const el=$('#vreq');if(!el)return;
  el.innerHTML=`<div class="av" style="background:${v.color}">${initials(v.name)}</div><div><b>You’re up at ${esc(v.name)}</b><span class="sub">Make offers, lots or trades now. Close the deal or tap Done when you’re finished.</span></div><button class="chbtn" data-act="vreqX" aria-label="Close">×</button><div class="acts"><button class="btn gold sm" data-act="goDeal" data-id="${v.uid}">Go to their table</button></div>`;el.hidden=false;clearTimeout(realTurnPrompt.t);realTurnPrompt.t=setTimeout(()=>{el.hidden=true},12000)}
ACT.vreqX=()=>{$('#vreq').hidden=true};
ACT.goDeal=uid=>{$('#vreq').hidden=true;openReal(uid,'show')};
setInterval(()=>{if(S.view!=='room'||!MP.room)return;if(LINE.serving&&Date.now()-LINE.last>IDLE_MS)return lineEnd('idle');if(!LINE.serving&&LINE.queue.length&&hostOpen())return lineNext();if(LINE.serving||LINE.queue.length)lineSend()},8000);
/* gate dealing at real tables to your turn; buy now always works */
const _canTalk=canTalk;window.canTalk=function(v,ctx){if(v&&v.real)return ctx==='market'||S.q[v.id]?.state==='turn';return _canTalk(v,ctx)};
const needTurn=v=>v&&v.real&&S.view==='room'&&S.q[v.id]?.state!=='turn';
const _joinLine=ACT.joinLine;ACT.joinLine=id=>{const v=VBY[id];if(!v||!v.real)return _joinLine(id);sendRoom('q',{t:'join',to:v.uid,name:ME.name});S.q[id]={state:'waiting',pos:(v.lineLen||0)+1,real:true,at:Date.now()};refreshParty(v);toast(`You’re in ${v.person||v.name}’s line`)};
const _leaveLine=ACT.leaveLine;ACT.leaveLine=id=>{const v=VBY[id];if(!v||!v.real)return _leaveLine(id);sendRoom('q',{t:'leave',to:v.uid});delete S.q[id];refreshParty(v)};
async function finishDeal(v,thenFn){const open=openRowsWith(v.uid);
  if(!open.length){thenFn&&thenFn();return}
  openModal(`<div class="sec"><span class="eyebrow">Open deal</span><h2>Finish your deal with ${esc(v.person||v.name)} first</h2><p class="mute">You have ${open.length} open ${open.length>1?'deals':'deal'} with them${open.some(r=>r.by_user!==MP.uid)?', including one waiting on your answer':''}. Close ${open.length>1?'them':'it'} out so nothing gets accepted later when nobody’s expecting it.</p>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn gold" data-act="dealWithdraw" data-id="${v.id}">${open.some(r=>r.by_user!==MP.uid)?'Decline and leave':'Withdraw and leave'}</button><button class="btn ghost" data-act="closeModal">Keep dealing</button></div></div>`);MP.afterWithdraw=thenFn}
ACT.dealWithdraw=async id=>{const v=VBY[id];closeModal();if(!v)return;for(const r of openRowsWith(v.uid)){try{const u=await NET.updateOffer(r.id,{status:'cancelled',note:'Withdrawn',by_user:MP.uid});processRow(u)}catch(e){}}const T=S.trade&&S.trade[v.id];if(T){T.pendingRow=null;T.counterRow=null;T.counter=null;T.msg=null}
  ME.inv.forEach(c=>{if(c.pendTrade===v.id){c.pending=false;delete c.pendTrade}});toast('Offers withdrawn');const f=MP.afterWithdraw;MP.afterWithdraw=null;f&&f()};
const _doneTurn=ACT.doneTurn;ACT.doneTurn=id=>{const v=VBY[id];if(!v||!v.real)return _doneTurn(id);finishDeal(v,()=>{sendRoom('q',{t:'done',to:v.uid});delete S.q[id];refreshParty(v);toast(`Thanks for stopping by ${v.name}`)})};
const _closeTable=closeTable;window.closeTable=function(){const v=TV.v;if(v&&v.real&&S.view==='room'&&!MP.skipOpen){const open=openRowsWith(v.uid);if(open.length)return finishDeal(v,()=>{MP.skipOpen=true;try{window.closeTable()}finally{MP.skipOpen=false}})}
  if(v&&v.real&&S.q[v.id]?.state==='turn'){sendRoom('q',{t:'done',to:v.uid});delete S.q[v.id];toast(`You stepped away from ${v.name}, so your turn ended`)}return _closeTable()};
ACT.closeTable=()=>window.closeTable();
/* host: end turn, pause */
ACT.lineEndTurn=()=>lineEnd('host');ACT.linePause=()=>{LINE.paused=!LINE.paused;if(!LINE.paused)lineNext();else lineSend();toast(LINE.paused?'Line paused. Nobody new gets called up.':'Line open')};
const _renderOffers2=renderOffers;window.renderOffers=function(){_renderOffers2();const el=$('#offers');if(!el||S.view!=='room')return;if(!(LINE.serving||LINE.queue.length||LINE.paused))return;
  const mins=LINE.serving?Math.floor((Date.now()-LINE.since)/60000):0;
  el.insertAdjacentHTML('afterbegin',`<div class="linebar">${LINE.serving?`<span><i></i>Now serving <b>${esc(LINE.sname)}</b> · ${mins} min</span>`:`<span>${LINE.paused?'Line paused':'Nobody up right now'}</span>`}<span class="mute">${LINE.queue.length} waiting${!hostOpen()?' · step behind your table to call the next person':''}</span><span class="acts">${LINE.serving?'<button class="btn ghost sm" data-act="lineEndTurn">End turn</button>':''}<button class="btn ghost sm" data-act="linePause">${LINE.paused?'Resume line':'Pause line'}</button></span></div>`)};
document.head.insertAdjacentHTML('beforeend',`<style>.linebar{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;background:var(--panel);border:1px solid var(--go);border-radius:12px;padding:8px 11px;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.45)}.linebar i{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--go);margin-right:6px}.linebar .acts{display:flex;gap:6px;margin-left:auto}</style>`);

const _op2=window.operateBooth;window.operateBooth=function(){const r=_op2.apply(this,arguments);setTimeout(lineNext,300);return r};
const _lb2=window.leaveBooth;window.leaveBooth=function(){const r=_lb2.apply(this,arguments);setTimeout(lineSend,300);return r};

/* ================= who's online + activity pop-ups ================= */
document.head.insertAdjacentHTML('beforeend',`<style>
.onl{display:inline-flex;align-items:center;gap:7px;font-family:var(--f-body,Figtree),sans-serif;font-style:normal;text-transform:none;font-weight:700;font-size:13px;color:var(--ink);background:rgba(60,207,126,.1);border:1px solid rgba(60,207,126,.35);border-radius:999px;padding:4px 11px;cursor:pointer;white-space:nowrap;margin-left:6px}
.onl i{width:8px;height:8px;border-radius:50%;background:var(--go);box-shadow:0 0 0 0 rgba(60,207,126,.6);animation:onlp 2s infinite;margin:0!important}
@keyframes onlp{0%{box-shadow:0 0 0 0 rgba(60,207,126,.55)}70%{box-shadow:0 0 0 7px rgba(60,207,126,0)}100%{box-shadow:0 0 0 0 rgba(60,207,126,0)}}
.onl.onla{margin:0;cursor:default}
.onl[hidden],#authOnl[hidden]{display:none!important}
.realn{display:inline-flex;align-items:center;gap:6px;color:var(--go)}.realn i{width:7px;height:7px;border-radius:50%;background:var(--go)}
#feedPop{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:30;width:min(340px,calc(100vw - 32px));background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:0 16px 40px rgba(0,0,0,.55);padding:11px 12px;display:grid;grid-template-columns:auto 1fr auto;gap:11px;align-items:center;transform:translateY(16px);opacity:0;transition:transform .35s ease,opacity .35s ease;pointer-events:none}
#feedPop.on{transform:none;opacity:1;pointer-events:auto}
#feedPop .fa{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;font-weight:800;font-size:13px;color:#fff;flex:none}
#feedPop b{display:block;font-size:13.5px;line-height:1.3}#feedPop .fs{font-size:12px;color:var(--mute);margin-top:2px;display:block}
#feedPop .fs em{font-style:normal;color:var(--go);font-weight:700}
#feedPop .slab{transform:scale(.8);transform-origin:center}
body.hasdock #feedPop{bottom:calc(76px + env(safe-area-inset-bottom,0px))}
</style>`);
document.body.insertAdjacentHTML('beforeend','<div id="feedPop" role="status" aria-live="polite"></div>');
const LIVE=window.LIVE={count:0,list:[],feed:[],shown:new Set(),q:[],t:null,watch:null};
try{(JSON.parse(sessionStorage.getItem('sr:seen')||'[]')).forEach(x=>LIVE.shown.add(x))}catch(e){}
function lobbySync(list){const by={};list.forEach(p=>{if(p&&p.uid)by[p.uid]=p});MP.online={};Object.values(by).forEach(p=>{if(p.uid!==MP.uid)MP.online[p.uid]=p});LIVE.list=Object.values(by);LIVE.count=LIVE.list.length;paintOnline()}
function onlineText(n){return `${n.toLocaleString()} ${n===1?'user':'users'} online`}
function paintOnline(){const n=LIVE.count;let c=$('#onl');const brand=$('#topbar .brand');if(!c&&brand){brand.insertAdjacentHTML('beforeend','<button class="onl" id="onl" data-act="whoOnline"><i></i><span></span></button>');c=$('#onl')}
  if(c){c.hidden=!n;c.querySelector('span').textContent=onlineText(n)}const a=$('#authOnl');if(a){a.hidden=!n;a.querySelector('.onl>span').textContent=n?`${onlineText(n)} right now`:''}
  if(S.view==='shows')paintShowCounts()}
function inShow(key){return LIVE.list.filter(p=>p.show===key).length}
function paintShowCounts(){document.querySelectorAll('.shows article').forEach(a=>{const b=a.querySelector('[data-id]');const s=b&&SHOWS.find(x=>x.id===b.dataset.id);if(!s)return;const n=inShow(s.id),f=a.querySelector('.facts');if(!f)return;let el=f.querySelector('.realn');
    if(!n){el&&el.remove();return}if(!el){f.insertAdjacentHTML('beforeend','<span class="realn"><i></i><span></span></span>');el=f.querySelector('.realn')}el.lastChild.textContent=`${n} real ${n===1?'person':'people'} inside`});
  const hb=$('.hostbar .mute');if(hb){const live=SHOWS.filter(s=>s.db&&s.live).length;hb.textContent=`${live} live show${live===1?'':'s'} made by people on Slab Row · ${onlineText(LIVE.count)}`}}
ACT.whoOnline=()=>{const ps=LIVE.list.slice().sort((a,b)=>(b.uid===MP.uid)-(a.uid===MP.uid));const where=p=>{if(!p.show)return 'Browsing';const s=SHOWS.find(x=>x.id===p.show);return s?`At ${s.name}`:'At a show'};
  openModal(`<div class="sec"><span class="eyebrow">Live right now</span><h2>${onlineText(ps.length)}</h2><p class="mute" style="margin:0 0 10px">Real signed-in people only. The crowd you see walking around at shows is extra.</p>${ps.map(p=>`<div class="realrow"><div class="vava" style="background:${MP.profiles[p.uid]?.color||p.color||'#3db5ff'};width:34px;height:34px;font-size:13px">${initials(p.name||'?')}</div><div class="who"><b>${esc(p.name||'Collector')}${p.uid===MP.uid?' (you)':''}</b><span>${esc(where(p))}</span></div>${p.show&&p.uid!==MP.uid&&SHOWS.find(x=>x.id===p.show)?`<button class="btn ghost sm" data-act="enter" data-id="${p.show}">Join them</button>`:''}</div>`).join('')}</div>`)};
/* listen-only presence before sign-in, so the sign-in screen shows the real count */
function watchLobby(){if(LIVE.watch||MP.lobby)return;try{LIVE.watch=NET.channel('lobby',null,{sync:lobbySync})}catch(e){}}
window.joinLobby=async function(){const w=LIVE.watch;LIVE.watch=null;if(w){try{await w.leave()}catch(e){}}MP.lobby=NET.channel('lobby',{uid:MP.uid,name:ME.name,show:MP.roomKey||null},{sync:lobbySync,msg:(ev,d)=>{if(ev==='inv'&&d&&d.uid!==MP.uid)liveInv(d)}})};
/* activity feed: sign-ups, new shows, notable sales */
function notable(amount,cards){amount=+amount||0;const tens=(cards||[]).some(c=>/\b10\b/.test(c.grade||''));return amount>=100||(tens&&amount>=40)||((cards||[]).length>=3&&amount>=150)}
function cardLine(c){return [c.year,c.set,c.name,c.grade&&c.grade!=='Raw'?c.grade:''].filter(Boolean).join(' ')}
function logSale(buyer,cards,amount){if(!notable(amount,cards))return;const seller=ME.role==='vendor'&&ME.table?ME.table:ME.name;
  NET.addActivity('sale',{buyer:buyer||'Someone',seller,amount:+amount,n:cards.length,cards:cards.slice(0,3).map(c=>({name:c.name,year:c.year||'',set:c.set||'',grade:c.grade||''})),show:S.view==='room'&&showData?showData.name:null}).catch(()=>{})}
window.logSale=logSale;
function ago(t){const s=Math.max(0,(Date.now()-Date.parse(t))/1000);return s<60?'just now':s<3600?`${Math.floor(s/60)} min ago`:s<86400?`${Math.floor(s/3600)} hr ago`:`${Math.floor(s/86400)} d ago`}
function feedHTML(a){const d=a.data||{},col=a.kind==='sale'?'#3db5ff':a.kind==='show'?'#ff7a2f':'#3ccf7e';
  if(a.kind==='sale'){const c=(d.cards||[])[0]||{},one=d.n===1;return `<div class="fa" style="background:${col}">$</div><div style="min-width:0"><b>${esc(d.buyer)} picked up ${one?esc(cardLine(c)):`${d.n} cards`}</b><span class="fs"><em>${money(d.amount)}</em> from ${esc(d.seller)}${d.show?` at ${esc(d.show)}`:''} · ${ago(a.created_at)}</span></div>`}
  if(a.kind==='show')return `<div class="fa" style="background:${col}">${initials(d.host||'?')}</div><div style="min-width:0"><b>${esc(d.host)} is hosting ${esc(d.name)}</b><span class="fs">New show on Slab Row · ${ago(a.created_at)}</span></div>`;
  return `<div class="fa" style="background:${col}">${initials(d.name||'?')}</div><div style="min-width:0"><b>${esc(d.name)} just joined Slab Row</b><span class="fs">New account · ${ago(a.created_at)}</span></div>`}
function feedOK(a){if(!a||!a.data)return false;if(MP.uid&&a.actor===MP.uid)return false;if(a.kind==='sale')return notable(a.data.amount,a.data.cards);return a.kind==='join'||a.kind==='show'}
function feedView(){return (S.view==='shows'||S.view==='auth')&&$('#modal').hidden&&document.visibilityState==='visible'}
function feedNext(){clearTimeout(LIVE.t);if(!feedView()){LIVE.t=setTimeout(feedNext,4000);return}
  const a=LIVE.q.shift()||LIVE.feed.find(x=>!LIVE.shown.has(x.kind+x.id));if(!a){LIVE.t=setTimeout(feedNext,15000);return}
  LIVE.shown.add(a.kind+a.id);try{sessionStorage.setItem('sr:seen',JSON.stringify([...LIVE.shown].slice(-200)))}catch(e){}
  const el=$('#feedPop');document.body.classList.toggle('hasdock',!!$('#offers .odock'));el.innerHTML=feedHTML(a)+'<button class="chbtn" data-act="feedX" aria-label="Dismiss">×</button>';el.classList.add('on');
  LIVE.t=setTimeout(()=>{el.classList.remove('on');LIVE.t=setTimeout(feedNext,rnd(7000,12000))},6000)}
ACT.feedX=()=>{$('#feedPop').classList.remove('on');clearTimeout(LIVE.t);LIVE.t=setTimeout(feedNext,15000)};
async function startFeed(){if(LIVE.started)return;LIVE.started=true;
  try{const rows=await NET.activity(40);const wk=Date.now()-7*864e5;LIVE.feed=rows.filter(a=>feedOK(a)&&Date.parse(a.created_at)>wk)}catch(e){LIVE.feed=[]}
  try{NET.onActivity(a=>{if(!feedOK(a))return;LIVE.feed.unshift(a);LIVE.q.push(a);if(!$('#feedPop').classList.contains('on')){clearTimeout(LIVE.t);LIVE.t=setTimeout(feedNext,600)}})}catch(e){}
  LIVE.t=setTimeout(feedNext,2500)}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')$('#feedPop')?.classList.remove('on')});
/* hook into the app */
function authHook(){const p=$('.authcard .mute');if(p&&!$('#authOnl'))p.insertAdjacentHTML('afterend','<div id="authOnl" hidden><span class="onl onla"><i></i><span></span></span></div>');watchLobby();paintOnline();startFeed()}
const _rs2=window.renderShows;window.renderShows=function(){_rs2();paintShowCounts();startFeed()};
const _authForm=FORMS.authForm;FORMS.authForm=async f=>{const signup=authMode==='signup',name=(f.name?.value||'').trim();await _authForm(f);if(signup&&MP.uid)NET.addActivity('join',{name:ME?.name||name}).catch(()=>{})};
const _cs2=window.confirmSale;window.confirmSale=ACT.confirmSale=function(){if(!SO||SO.done)return;const o=S.offers.find(x=>x.id===SO.offerId),real=o&&o.real,price=SO.price,cds=o?o.cds.slice():[];_cs2();if(real)logSale(real.buyer_name,cds,price)};
const _ca2=window.confirmAll;window.confirmAll=ACT.confirmAll=function(){const rows=(S.allRows||[]).filter(r=>r.o.real).map(r=>({b:r.o.real.buyer_name,cds:r.o.cds.slice(),amt:r.o.amt}));_ca2();rows.forEach(x=>logSale(x.b,x.cds,x.amt))};


/* ================= live stage: host, speakers, raise hand, live audio =================
   The host's browser is the source of truth for who is on stage. Audio is a mesh:
   every speaker sends their mic to every other speaker and to everyone standing or
   sitting in the stage area; the audience only listens. Fine for a few speakers and a
   few dozen listeners; a relay service (LiveKit/Daily) is the step up for big crowds. */
const STG=window.STG={host:null,hostName:'',speakers:[],hands:[],invites:[],muted:{},live:false,seen:0};
const STGP=window.STGP={};let stgRole=null,stgZoneWas=false,stgTapNeeded=false;
/* speakers' cameras: small, low-bitrate video so a phone can send it to a room */
async function stgCam(){if(STG.cam||STG.camErr)return STG.cam;try{STG.cam=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:320},height:{ideal:240},frameRate:{ideal:15,max:20},facingMode:'user'}});
    const v=document.createElement('video');v.muted=true;v.playsInline=true;v.autoplay=true;v.srcObject=STG.cam;v.play().catch(()=>{});STG.myVid=v;STG.cam.getVideoTracks().forEach(t=>t.enabled=!STG.camOff?.[MP.uid]);renderStage(true)}
  catch(e){STG.camErr=e?.name||'blocked';toast('Camera isn’t available, so people will see your initials.')}return STG.cam}
function stgCamStop(){try{STG.cam&&STG.cam.getTracks().forEach(t=>t.stop())}catch(e){}STG.cam=null;STG.myVid=null;STG.camErr=null}
const streamOf=u=>u===MP.uid?STG.cam:(STGP[u]?.vstream||null);
const vidOf=u=>u===MP.uid?STG.myVid:STGP[u]?.vid;
const hasVid=u=>{const v=vidOf(u);return !!(v&&v.readyState>=2&&v.videoWidth&&!STG.camOff?.[u])};
const STAGE_SPOTS=[0,-1.6,1.6,-3.2,3.2,-4.8],STAGE_MAX=6;
const stgInZone=p=>!!p&&p.z<-20.2&&Math.abs(p.x)<24.5&&!(p.y>2.5);
const meInStage=()=>S.view==='room'&&!!player&&stgInZone(player.position);
const amSpk=()=>STG.live&&STG.speakers.some(x=>x.uid===MP.uid);
const amHost=()=>STG.live&&STG.host===MP.uid;
const roleOf=u=>STG.live&&STG.speakers.some(x=>x.uid===u)?'spk':'aud';
function peerInStage(u){const r=MP.ra[u];return !!(r&&r.t&&performance.now()-(r.seen||0)<9000&&stgInZone(r.t))}
function crowdIds(){return Object.keys(MP.peers).filter(u=>u!==MP.uid&&peerInStage(u)&&roleOf(u)==='aud')}
function canHostHere(){const sh=SHOWS.find(x=>x.id===showData?.id);if(sh&&sh.db&&sh.hostId)return sh.hostId===MP.uid;return true}
function stgState(){return {host:STG.host,hostName:STG.hostName,speakers:STG.speakers,hands:STG.hands,invites:STG.invites,muted:STG.muted,camOff:STG.camOff||{},live:STG.live}}
function stgSend(p){sendRoom('stg',p)}
function stgPush(){if(STG.host!==MP.uid)return;stgSend({t:'state',s:stgState()});STG.seen=Date.now();stgApply()}
function onStg(d){const from=d.from;
  if(d.t==='rtc'){if(d.to===MP.uid)onStageRtc(d);return}
  if(d.t==='state'){const x=d.s;if(!x)return;
    if(STG.host===MP.uid&&STG.live&&x.live&&x.host!==MP.uid&&MP.uid<x.host){stgPush();return}/* two hosts at once: lower id keeps it */
    if(!x.live&&STG.live&&STG.host!==from)return;/* an old host's "ended" can't end someone else's stage */
    const was={spk:amSpk(),inv:STG.invites.includes(MP.uid),live:STG.live};
    Object.assign(STG,{host:x.host,hostName:x.hostName||'',speakers:x.speakers||[],hands:x.hands||[],invites:x.invites||[],muted:x.muted||{},camOff:x.camOff||{},live:!!x.live,seen:Date.now()});
    stgApply(was);return}
  if(d.t==='sync'){if(amHost())stgSend({t:'state',s:stgState()});return}
  if(d.to!==MP.uid||!amHost())return;/* everything below is a request to the host */
  const name=d.name||nameOf(from);
  if(d.t==='hand'){STG.hands=STG.hands.filter(h=>h.uid!==from);if(d.on&&roleOf(from)!=='spk'){STG.hands.push({uid:from,name,q:String(d.q||'').slice(0,140),t:Date.now()});toast(`✋ ${name} raised a hand`)}stgPush()}
  else if(d.t==='accept'){if(!STG.invites.includes(from))return;STG.invites=STG.invites.filter(u=>u!==from);STG.hands=STG.hands.filter(h=>h.uid!==from);
    if(STG.speakers.length>=STAGE_MAX){toast(`The stage is full (${STAGE_MAX} speakers)`);return stgPush()}if(!STG.speakers.some(x=>x.uid===from))STG.speakers.push({uid:from,name});toast(`${name} is on stage`);stgPush()}
  else if(d.t==='decline'){STG.invites=STG.invites.filter(u=>u!==from);toast(`${name}: not right now`);stgPush()}
  else if(d.t==='leave'){STG.speakers=STG.speakers.filter(x=>x.uid!==from);STG.hands=STG.hands.filter(h=>h.uid!==from);stgPush()}
  else if(d.t==='mute'){STG.muted[from]=!!d.on;stgPush()}
  else if(d.t==='cam'){(STG.camOff=STG.camOff||{})[from]=!!d.off;stgPush()}}
/* react to a new stage state: walk up, step down, show the invite, redraw */
function stgApply(was={}){
  {const me=roleOf(MP.uid);if(me!==stgRole){Object.keys(STGP).forEach(closeSP);stgRole=me}}
  if(amSpk()){const i=STG.speakers.findIndex(x=>x.uid===MP.uid);if(!S.stg||S.stg.i!==i)goOnStage(i,!S.stg)}
  else if(S.stg)stepOffStage(STG.live?'You’re back in the audience':'The stage ended');
  if(STG.invites.includes(MP.uid)&&!was.inv){toast(`${STG.hostName||'The host'} invited you on stage`);try{navigator.vibrate&&navigator.vibrate(80)}catch(e){}}
  if(was.live&&!STG.live&&!amHost())toast('The stage ended');
  if(VOICE.stream&&amSpk())VOICE.stream.getAudioTracks().forEach(t=>t.enabled=!STG.muted[MP.uid]);
  if(STG.cam&&amSpk())STG.cam.getVideoTracks().forEach(t=>t.enabled=!STG.camOff?.[MP.uid]);
  if(!amSpk()&&STG.cam)stgCamStop();
  renderStage(true)}
function goOnStage(i,first){if(S.sat)standUp();if(S.tv)try{closeTable()}catch(e){}if(S.side)try{closeDrawer()}catch(e){}
  const x=STAGE_SPOTS[i]??0;player.userData.path=[];player.userData.vy=0;player.position.set(x,1.1,-43.1);player.rotation.y=0;seatPose(player,false);
  S.stg={i,x,cx:0,cy:5.2,cz:-49.2};cam.fp=false;cam.yaw=Math.PI;cam.look=.3;
  if(first){stgCam();requestMic().then(ok=>{if(VOICE.stream)VOICE.stream.getAudioTracks().forEach(t=>t.enabled=!STG.muted[MP.uid]);if(!ok)toast('Your mic is off, so the crowd can’t hear you. Allow the microphone to talk.')});toast(amHost()?'You’re live. Everyone at the stage can hear you.':'You’re on stage. Everyone at the stage can hear you.')}}
function stepOffStage(msg){const x=S.stg?S.stg.x:0;S.stg=null;try{resizeWorld()}catch(e){}player.position.set(x,0,-40.9);player.rotation.y=Math.PI;cam.yaw=0;cam.look=.1;if(msg)toast(msg)}
/* ---- host controls ---- */
ACT.stgStart=()=>{if(STG.live&&STG.host!==MP.uid)return toast(`${STG.hostName} is already hosting the stage`);if(!canHostHere())return toast('Only this show’s host can start the stage');
  Object.assign(STG,{live:true,host:MP.uid,hostName:ME.name,speakers:[{uid:MP.uid,name:ME.name}],hands:[],invites:[],muted:{},camOff:{}});STG.invT={};stgPush()};
ACT.stgEnd=()=>{if(!amHost())return;closeModal();STG.live=false;STG.speakers=[];STG.hands=[];STG.invites=[];stgPush();toast('You ended the stage')};
ACT.stgBring=uid=>{if(!amHost())return;if(STG.speakers.length+STG.invites.length>=STAGE_MAX)return toast(`The stage holds ${STAGE_MAX} speakers. Move someone down first.`);
  if(!STG.invites.includes(uid)){STG.invites.push(uid);(STG.invT=STG.invT||{})[uid]=Date.now()}toast(`Invited ${nameOf(uid)} up`);stgPush();if(!$('#modal').hidden)stgPanel()};
ACT.stgDown=uid=>{if(!amHost()||uid===MP.uid)return;STG.speakers=STG.speakers.filter(x=>x.uid!==uid);stgPush();if(!$('#modal').hidden)stgPanel()};
ACT.stgDismiss=uid=>{if(!amHost())return;STG.hands=STG.hands.filter(h=>h.uid!==uid);STG.invites=STG.invites.filter(u=>u!==uid);stgPush();if(!$('#modal').hidden)stgPanel()};
ACT.stgPanel=()=>stgPanel();
function stgPanel(){if(!amHost())return;const crowd=crowdIds().filter(u=>!STG.hands.some(h=>h.uid===u)),mins=t=>{const m=Math.floor((Date.now()-t)/60000);return m<1?'just now':m+' min'};
  const row=(u,name,sub,btns)=>`<div class="stgrow"><i class="av" style="background:${MP.peers[u]?.color||'#5a6a8a'}">${esc(initials(name))}</i><div><b>${esc(name)}</b>${sub?`<small>${sub}</small>`:''}</div><span>${btns}</span></div>`;
  openModal(`<div class="sec"><h2>Your stage</h2><p class="mute">${STG.speakers.length} on stage · ${crowdIds().length+0} in the crowd</p></div>
   <div class="sec"><div class="sectionlabel" style="margin:0">Hands up · ${STG.hands.length}</div>${STG.hands.length?STG.hands.map(h=>row(h.uid,h.name,`${h.q?`“${esc(h.q)}” · `:''}${mins(h.t)}`,STG.invites.includes(h.uid)?'<span class="mute" style="font-size:13px">Invited…</span>':`<button class="btn gold sm" data-act="stgBring" data-id="${h.uid}">Bring up</button><button class="btn ghost sm" data-act="stgDismiss" data-id="${h.uid}" aria-label="Lower hand">✕</button>`)).join(''):'<p class="mute" style="font-size:14px">No hands up yet. People at the stage can tap “Raise hand.”</p>'}</div>
   <div class="sec"><div class="sectionlabel" style="margin:0">On stage · ${STG.speakers.length}/${STAGE_MAX}</div>${STG.speakers.map(x=>row(x.uid,x.name,x.uid===STG.host?'Host':STG.muted[x.uid]?'Muted':'',x.uid===MP.uid?'':`<button class="btn ghost sm" data-act="stgDown" data-id="${x.uid}">Move to crowd</button>`)).join('')}</div>
   ${crowd.length?`<div class="sec"><div class="sectionlabel" style="margin:0">In the crowd</div>${crowd.slice(0,30).map(u=>row(u,nameOf(u),'',STG.invites.includes(u)?'<span class="mute" style="font-size:13px">Invited…</span>':`<button class="btn ghost sm" data-act="stgBring" data-id="${u}">Invite up</button>`)).join('')}</div>`:''}
   <div class="sec"><button class="btn ghost" data-act="stgEnd" style="color:var(--orange)">End the stage for everyone</button></div>`)}
/* ---- everyone else ---- */
ACT.stgHand=()=>{if(!STG.live)return;const up=STG.hands.some(h=>h.uid===MP.uid);if(up){stgSend({t:'hand',to:STG.host,on:false,name:ME.name});STG.hands=STG.hands.filter(h=>h.uid!==MP.uid);renderStage(true);return toast('Hand lowered')}
  openModal(`<div class="sec"><h2>Raise your hand</h2><p class="mute">${esc(STG.hostName)} will see it and can bring you up on stage to talk.</p>
   <form data-form="stgHand" style="display:grid;gap:10px"><input name="q" maxlength="140" placeholder="What do you want to ask? (optional)" autocomplete="off"><button class="btn gold">✋ Raise hand</button></form></div>`);setTimeout(()=>$('#modal input[name=q]')?.focus(),60)};
FORMS.stgHand=f=>{const q=f.q.value.trim();closeModal();if(!STG.live)return;stgSend({t:'hand',to:STG.host,on:true,q,name:ME.name});STG.hands=STG.hands.filter(h=>h.uid!==MP.uid).concat({uid:MP.uid,name:ME.name,q,t:Date.now()});renderStage(true);toast('Hand raised. Hang tight.')};
ACT.stgAccept=()=>{if(!STG.invites.includes(MP.uid))return;stgSend({t:'accept',to:STG.host,name:ME.name});requestMic();renderStage(true,'accepting')};
ACT.stgDecline=()=>{stgSend({t:'decline',to:STG.host,name:ME.name});STG.invites=STG.invites.filter(u=>u!==MP.uid);renderStage(true)};
ACT.stgLeave=()=>{if(amHost())return stgPanel();stgSend({t:'leave',to:STG.host,name:ME.name});STG.speakers=STG.speakers.filter(x=>x.uid!==MP.uid);stgApply()};
ACT.stgMute=()=>{if(!amSpk())return;const on=!STG.muted[MP.uid];STG.muted[MP.uid]=on;if(VOICE.stream)VOICE.stream.getAudioTracks().forEach(t=>t.enabled=!on);if(amHost())stgPush();else{stgSend({t:'mute',to:STG.host,on});renderStage(true)}};
ACT.stgCamT=()=>{if(!amSpk())return;const off=!STG.camOff?.[MP.uid];(STG.camOff=STG.camOff||{})[MP.uid]=off;if(STG.cam)STG.cam.getVideoTracks().forEach(t=>t.enabled=!off);else if(!off)stgCam();if(amHost())stgPush();else{stgSend({t:'cam',to:STG.host,off});renderStage(true)}};
ACT.stgTap=()=>{stgTapNeeded=false;Object.values(STGP).forEach(P=>P.audio&&P.audio.play().catch(()=>{}));renderStage(true)};
/* ---- live audio ---- */
function closeSP(u){const P=STGP[u];if(!P)return;try{P.pc.close()}catch(e){}if(P.audio)P.audio.srcObject=null;if(P.vid)P.vid.srcObject=null;delete STGP[u]}
function startSP(u,caller,pid){closeSP(u);const pc=new RTCPeerConnection({iceServers:ICE}),P=STGP[u]={pc,uid:u,pid:pid||Math.random().toString(36).slice(2,10),rr:roleOf(u),q:[],level:0,t0:Date.now(),chain:Promise.resolve()};
  pc.onicecandidate=e=>{if(e.candidate)stgSend({t:'rtc',to:u,pid:P.pid,cand:e.candidate.toJSON()})};
  pc.ontrack=e=>{if(e.track.kind==='video'){const ms=new MediaStream([e.track]);P.vstream=ms;const v=P.vid||document.createElement('video');v.muted=true;v.playsInline=true;v.autoplay=true;v.srcObject=ms;v.play().catch(()=>{});P.vid=v;v.onloadeddata=()=>renderStage(true);return}
    const st=new MediaStream([e.track]);if(!P.audio){P.audio=new Audio();P.audio.autoplay=true;P.audio.playsInline=true}P.audio.srcObject=st;P.audio.play().catch(()=>{stgTapNeeded=true;renderStage(true)});
    try{const C=window.AudioContext||window.webkitAudioContext;RTC.ctx=RTC.ctx||new C();const src=RTC.ctx.createMediaStreamSource(st);P.an=RTC.ctx.createAnalyser();P.an.fftSize=512;P.buf=new Uint8Array(512);src.connect(P.an)}catch(err){}};
  pc.onconnectionstatechange=()=>{P.state=pc.connectionState;if(pc.connectionState==='failed')closeSP(u);if(pc.connectionState==='connected'&&P.vsnd){try{const p=P.vsnd.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];p.encodings[0].maxBitrate=180000;P.vsnd.setParameters(p).catch(()=>{})}catch(e){}}};
  P.chain=P.chain.then(async()=>{if(roleOf(MP.uid)==='spk'){await requestMic();await stgCam();if(pc.signalingState==='closed'||STGP[u]!==P)return;if(VOICE.stream)VOICE.stream.getAudioTracks().forEach(t=>{t.enabled=!STG.muted[MP.uid];pc.addTrack(t,VOICE.stream)});else if(caller)pc.addTransceiver('audio',{direction:'recvonly'});
      if(STG.cam)STG.cam.getVideoTracks().forEach(t=>{const snd=pc.addTrack(t,STG.cam);P.vsnd=snd})}
    else if(caller)pc.addTransceiver('audio',{direction:'recvonly'});
    if(caller&&pc.signalingState!=='closed'&&STGP[u]===P){const off=await pc.createOffer();await pc.setLocalDescription(off);stgSend({t:'rtc',to:u,pid:P.pid,sdp:pc.localDescription.toJSON()})}}).catch(e=>{if(pc.signalingState!=='closed')console.error(e)});
  return P}
function onStageRtc(d){let P=STGP[d.from];
  if(d.sdp&&d.sdp.type==='offer'){if(!STG.live||(!meInStage()&&!amSpk()))return;P=startSP(d.from,false,d.pid)}
  if(!P||P.pid!==d.pid)return;
  P.chain=P.chain.then(async()=>{const pc=P.pc;if(pc.signalingState==='closed'||STGP[d.from]!==P)return;if(d.sdp){await pc.setRemoteDescription(d.sdp);if(d.sdp.type==='offer'){const a=await pc.createAnswer();await pc.setLocalDescription(a);stgSend({t:'rtc',to:d.from,pid:P.pid,sdp:pc.localDescription.toJSON()})}
      for(const x of P.q)await pc.addIceCandidate(x).catch(()=>{});P.q=[]}
    if(d.cand){if(pc.remoteDescription)await pc.addIceCandidate(d.cand).catch(()=>{});else P.q.push(d.cand)}}).catch(e=>{if(P.pc.signalingState!=='closed')console.error(e)})}
function stageTargets(){if(!STG.live||!(meInStage()||amSpk()))return [];const ids=Object.keys(MP.peers).filter(u=>u!==MP.uid);
  return roleOf(MP.uid)==='spk'?ids.filter(u=>roleOf(u)==='spk'||peerInStage(u)):ids.filter(u=>roleOf(u)==='spk')}
function stageTick(){
  if(S.view!=='room'||!MP.room){if(STG.live&&amHost()){STG.live=false;stgPush()}else if(amSpk())stgSend({t:'leave',to:STG.host,name:ME.name});Object.keys(STGP).forEach(closeSP);if(S.stg)S.stg=null;if(STG.cam)stgCamStop();STG.live=false;stgRole=null;renderStage();return}
  const inZ=meInStage();if(inZ&&!stgZoneWas)stgSend({t:'sync'});stgZoneWas=inZ;
  if(amHost()){let ch=false;const here=u=>u===MP.uid||!!MP.peers[u];
    const sp=STG.speakers.filter(x=>here(x.uid)),hd=STG.hands.filter(h=>here(h.uid)&&roleOf(h.uid)!=='spk'),iv=STG.invites.filter(u=>here(u)&&Date.now()-((STG.invT||{})[u]||Date.now())<45000);
    if(sp.length!==STG.speakers.length||hd.length!==STG.hands.length||iv.length!==STG.invites.length){STG.speakers=sp;STG.hands=hd;STG.invites=iv;ch=true}
    if(ch||Date.now()-STG.seen>5000)stgPush()}
  else if(STG.live&&(Date.now()-STG.seen>16000||(STG.host&&!MP.peers[STG.host]&&Date.now()-STG.seen>6000))){const was={live:true,spk:amSpk()};STG.live=false;STG.speakers=[];stgApply(was)}
  const me=roleOf(MP.uid);if(me!==stgRole){Object.keys(STGP).forEach(closeSP);stgRole=me}
  const want=new Set(stageTargets());
  for(const u of Object.keys(STGP)){const P=STGP[u];if(!want.has(u)||P.rr!==roleOf(u)||(P.state!=='connected'&&Date.now()-P.t0>9000))closeSP(u)}
  for(const u of want){if(STGP[u])continue;if(me==='spk'&&(roleOf(u)==='aud'||MP.uid<u))startSP(u,true)}
  renderStage()}
setInterval(stageTick,1000);
setInterval(()=>{for(const P of Object.values(STGP)){if(P.an){P.an.getByteTimeDomainData(P.buf);let x=0;for(let i=0;i<P.buf.length;i++){const v=(P.buf[i]-128)/128;x+=v*v}P.level=Math.sqrt(x/P.buf.length)}}
  if(amSpk()&&!STG.muted[MP.uid]&&VOICE.an){const l=micLevel();STG.myLevel=l;if(l>.045&&player)setSpeaking(player,200)}else STG.myLevel=0;
  document.querySelectorAll('#stgTiles [data-u]').forEach(el=>{const u=el.dataset.u,l=u===MP.uid?STG.myLevel:peerLevel(u);el.classList.toggle('talk',l>.04&&!STG.muted[u])})},160);
document.addEventListener('pointerdown',()=>{for(const P of Object.values(STGP)){if(P.audio&&P.audio.paused&&P.audio.srcObject)P.audio.play().catch(()=>{})}},true);
/* ---- what people see ---- */
const STGCSS=document.createElement('style');STGCSS.textContent=`
#stgTiles{position:absolute;z-index:3;left:50%;transform:translateX(-50%);top:calc(12px + env(safe-area-inset-top,0px));display:flex;gap:10px;align-items:flex-start;max-width:calc(100vw - 20px);overflow-x:auto;padding:8px 12px;background:rgba(4,7,14,.72);border:1px solid rgba(120,150,210,.25);border-radius:16px;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);pointer-events:auto}
#stgTiles .live{display:grid;justify-items:center;align-content:center;gap:2px;font-family:var(--f-mono);font-size:10px;letter-spacing:.14em;color:#ff8a8f;padding-right:4px;border-right:1px solid rgba(120,150,210,.2);margin-right:2px;min-width:58px;align-self:stretch}
#stgTiles .live b{font-size:15px;color:var(--ink);letter-spacing:0;font-family:var(--f-body)}
.stile{display:grid;justify-items:center;gap:3px;width:62px;flex:none}
.stile i{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:15px;color:#fff;box-shadow:0 0 0 2px rgba(255,255,255,.12);transition:box-shadow .12s}
.stile.talk i{box-shadow:0 0 0 3px var(--go),0 0 16px rgba(60,207,126,.6)}
.stile b{font-size:11.5px;font-weight:700;max-width:62px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stile small{font-size:10px;color:var(--mute);line-height:1}.stile.me b{color:var(--gold)}
#stgBar{position:absolute;z-index:4;left:50%;transform:translateX(-50%);bottom:calc(58px + env(safe-area-inset-bottom,0px));display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 24px);background:rgba(6,10,20,.92);border:1px solid rgba(120,150,210,.3);border-radius:999px;padding:7px 8px 7px 16px;pointer-events:auto;box-shadow:0 12px 30px rgba(0,0,0,.5)}
#stgBar.inv{border-color:var(--gold);border-radius:16px;padding:10px 12px}
#stgBar .t{font-weight:700;font-size:14px}#stgBar .t small{display:block;font-weight:500;color:var(--mute);font-size:12px}
#stgBar .btn{border-radius:999px;padding:9px 16px}
.stgrow{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid var(--line)}.stgrow:last-child{border:0}
.stgrow .av{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:13px;color:#fff}
.stgrow b{display:block;font-size:15px}.stgrow small{color:var(--mute);font-size:12.5px}.stgrow>span{display:flex;gap:6px}
#stgBar .btn.ico{padding:8px 11px;font-size:16px}
.stile i{position:relative;overflow:hidden}.stile i video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:50%}
body.onstage #joy,body.onstage .mobilebar{display:none!important}
#stgPip{position:absolute;z-index:4;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(64px + env(safe-area-inset-bottom,0px));width:260px;display:grid;gap:6px;pointer-events:none}
#stgPip .pm{position:relative;aspect-ratio:4/3;border-radius:14px;overflow:hidden;background:#0b1222;border:2px solid rgba(120,150,210,.35);box-shadow:0 12px 30px rgba(0,0,0,.55)}
#stgPip .pm.talk{border-color:var(--go);box-shadow:0 0 0 2px var(--go),0 12px 30px rgba(0,0,0,.55)}
#stgPip .pm video{width:100%;height:100%;object-fit:cover;display:block}#stgPip .pm.novid video{display:none}
#stgPip .pm i{display:none;position:absolute;inset:0;margin:auto;width:64px;height:64px;border-radius:50%;place-items:center;font-style:normal;font-weight:800;font-size:22px;color:#fff}#stgPip .pm.novid i{display:grid}
#stgPip .pm b{position:absolute;left:8px;bottom:6px;background:rgba(0,0,0,.6);padding:2px 8px;border-radius:999px;font-size:12px}
#stgPip .pt{display:flex;gap:6px;overflow-x:auto}#stgPip .ptt{position:relative;width:56px;flex:none;display:grid;justify-items:center;gap:2px}
#stgPip .ptt video,#stgPip .ptt span{width:56px;height:42px;border-radius:8px;object-fit:cover;display:grid;place-items:center;font-weight:800;font-size:13px;color:#fff;border:2px solid transparent}
#stgPip .ptt video+span{display:none}#stgPip .ptt.talk video,#stgPip .ptt.talk span{border-color:var(--go)}#stgPip .ptt small{font-size:10.5px;color:var(--mute);max-width:56px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (max-width:720px),(pointer:coarse){#stgPip{width:min(46vw,190px);bottom:calc(214px + env(safe-area-inset-bottom,0px))}}
body.stagelive #next,body.stagelive #onscreen,body.stagelive #caption,body.stagelive #whochip{display:none!important}
body.stginv #offers{display:none!important}
body.stagelive #offers{top:auto!important;bottom:calc(214px + env(safe-area-inset-bottom,0px))!important}
@media (min-width:721px) and (pointer:fine){body.stagelive #offers{bottom:calc(112px + env(safe-area-inset-bottom,0px))!important}}
@media (max-width:720px),(pointer:coarse){#stgTiles{top:calc(64px + env(safe-area-inset-top,0px));gap:6px;padding:6px 8px}.stile{width:54px}.stile i{width:38px;height:38px;font-size:13px}#stgTiles .live{min-width:46px}
  #stgBar{bottom:calc(154px + env(safe-area-inset-bottom,0px));flex-wrap:nowrap;gap:6px;padding:6px 6px 6px 12px;white-space:nowrap}#stgBar.inv{flex-wrap:wrap;white-space:normal}#stgBar .btn{padding:8px 12px;font-size:13.5px}#stgBar .t{font-size:13px}#stgBar .t small{font-size:11px}body.stagelive .prompt{bottom:calc(214px + env(safe-area-inset-bottom,0px))!important}}`;
document.head.appendChild(STGCSS);
let stgLastHTML='';
function renderStage(force,mode){let tiles=$('#stgTiles'),bar=$('#stgBar');const w=$('#world');if(!w)return;
  if(!tiles){w.insertAdjacentHTML('beforeend','<div id="stgTiles" hidden></div><div id="stgBar" hidden></div>');tiles=$('#stgTiles');bar=$('#stgBar')}
  const show=S.view==='room'&&(meInStage()||amSpk());document.body.classList.toggle('stagelive',show&&STG.live);document.body.classList.toggle('onstage',!!(show&&amSpk()));stgPip();
  if(!show){tiles.hidden=bar.hidden=true;stgLastHTML='';document.body.classList.remove('stginv');return}
  const colorOf=u=>u===MP.uid?(ME.color||ACC_HEX()):(MP.peers[u]?.color||'#5a6a8a');
  const listening=crowdIds().length+(amSpk()?0:1),hands=STG.hands.length;
  const T=STG.live?`<div class="live"><span>● LIVE</span><b>${listening}</b><span>${listening===1?'LISTENER':'LISTENING'}</span></div>`+STG.speakers.map(x=>`<div class="stile ${x.uid===MP.uid?'me':''}" data-u="${x.uid}"><i style="background:${colorOf(x.uid)}">${esc(initials(x.name))}</i><b>${x.uid===MP.uid?'You':esc(x.name)}</b><small>${STG.muted[x.uid]?'🔇 muted':x.uid===STG.host?'Host':'&nbsp;'}</small></div>`).join(''):'';
  const myHand=STG.hands.some(h=>h.uid===MP.uid),inv=STG.invites.includes(MP.uid),muted=!!STG.muted[MP.uid];
  const camOff=!!STG.camOff?.[MP.uid]||!STG.cam,micCam=`<button class="btn ${muted?'gold':'ghost'} ico" data-act="stgMute" aria-label="${muted?'Unmute':'Mute'}">${muted?'🔇':'🎙'}</button><button class="btn ${camOff?'gold':'ghost'} ico" data-act="stgCamT" aria-label="${camOff?'Turn camera on':'Turn camera off'}">${camOff?'🚫📷':'📷'}</button>`;
  let B='',cls='';
  if(!STG.live)B=canHostHere()?`<span class="t">Nothing live on stage<small>Go live and talk to everyone here</small></span><button class="btn gold" data-act="stgStart">🎙 Start the stage</button>`:`<span class="t">Nothing live on stage right now<small>The host will start it soon</small></span>`;
  else if(amHost())B=`${micCam}<button class="btn gold" data-act="stgPanel">✋ Hands${hands?` · ${hands}`:''}</button><button class="btn ghost" data-act="stgPanel">Manage</button>`;
  else if(amSpk())B=`${micCam}<button class="btn ghost" data-act="stgLeave">Leave stage</button>`;
  else if(inv){cls='inv';B=mode==='accepting'?`<span class="t">Heading up…</span>`:`<span class="t">${esc(STG.hostName)} invited you on stage<small>Everyone here will hear you</small></span><button class="btn gold" data-act="stgAccept">Go on stage</button><button class="btn ghost" data-act="stgDecline">Not now</button>`}
  else B=`${stgTapNeeded?`<button class="btn gold" data-act="stgTap">🔊 Tap to hear the stage</button>`:`<span class="t">🔊 Listening${myHand?'<small>Your hand is up</small>':''}</span>`}<button class="btn ${myHand?'ghost':'gold'}" data-act="stgHand">${myHand?'Lower hand':'✋ Raise hand'}</button>`;
  document.body.classList.toggle('stginv',cls==='inv');
  const html=T+'|'+cls+'|'+B+'|'+STG.speakers.map(x=>!!streamOf(x.uid)).join();if(!force&&html===stgLastHTML)return;stgLastHTML=html;
  tiles.innerHTML=T;tiles.hidden=!STG.live;bar.className=cls;bar.innerHTML=B;bar.hidden=false;attachTileVids()}
function attachTileVids(){document.querySelectorAll('#stgTiles .stile').forEach(el=>{const u=el.dataset.u,ms=streamOf(u),i=el.querySelector('i');if(!i)return;const old=i.querySelector('video');if(!ms||STG.camOff?.[u]){if(old)old.remove();return}if(old&&old.srcObject===ms)return;const v=old||document.createElement('video');v.muted=true;v.playsInline=true;v.autoplay=true;v.srcObject=ms;v.play().catch(()=>{});if(!old)i.appendChild(v)})}
function ACC_HEX(){return '#3db5ff'}
/* speakers see everyone's camera bottom-left: whoever is talking big, everyone small */
let pipActive=null,pipLoud={};
function stgPip(){let el=$('#stgPip');const on=S.view==='room'&&amSpk()&&STG.speakers.length>0;
  if(!el){if(!on)return;$('#world').insertAdjacentHTML('beforeend','<div id="stgPip" hidden><div class="pm"><video muted playsinline autoplay></video><b></b><i></i></div><div class="pt"></div></div>');el=$('#stgPip')}
  el.hidden=!on;if(!on)return;
  const now=Date.now();STG.speakers.forEach(x=>{const l=x.uid===MP.uid?(STG.myLevel||0):peerLevel(x.uid);if(l>.045&&!STG.muted[x.uid])pipLoud[x.uid]=now});
  const cand=STG.speakers.filter(x=>x.uid!==MP.uid&&now-(pipLoud[x.uid]||0)<1500).sort((a,b)=>(pipLoud[b.uid]||0)-(pipLoud[a.uid]||0));
  if(cand[0])pipActive=cand[0].uid;else if(!STG.speakers.some(x=>x.uid===pipActive))pipActive=(STG.speakers.find(x=>x.uid!==MP.uid)||STG.speakers[0]).uid;
  const m=el.querySelector('.pm'),mv=m.querySelector('video'),ms=streamOf(pipActive),sp=STG.speakers.find(x=>x.uid===pipActive);
  if(mv.srcObject!==ms){mv.srcObject=ms||null;if(ms)mv.play().catch(()=>{})}
  m.classList.toggle('novid',!hasVid(pipActive));m.classList.toggle('talk',now-(pipLoud[pipActive]||0)<700);
  m.querySelector('b').textContent=sp?(pipActive===MP.uid?'You':sp.name):'';const ini=m.querySelector('i');ini.textContent=sp?initials(sp.name):'';ini.style.background=pipActive===MP.uid?(ME.color||'#3db5ff'):(MP.peers[pipActive]?.color||'#5a6a8a');
  const pt=el.querySelector('.pt'),key=STG.speakers.map(x=>x.uid+(streamOf(x.uid)?1:0)+(STG.camOff?.[x.uid]?1:0)).join();
  if(pt.dataset.k!==key){pt.dataset.k=key;pt.innerHTML=STG.speakers.map(x=>`<div class="ptt" data-u="${x.uid}"><span>${esc(initials(x.name))}</span><small>${x.uid===MP.uid?'You':esc(x.name.split(' ')[0])}</small></div>`).join('');
    pt.querySelectorAll('.ptt').forEach(t=>{const u=t.dataset.u,s=streamOf(u);t.querySelector('span').style.background=u===MP.uid?(ME.color||'#3db5ff'):(MP.peers[u]?.color||'#5a6a8a');if(s&&!STG.camOff?.[u]){const v=document.createElement('video');v.muted=true;v.playsInline=true;v.autoplay=true;v.srcObject=s;v.play().catch(()=>{});t.prepend(v)}})}
  pt.querySelectorAll('.ptt').forEach(t=>t.classList.toggle('talk',now-(pipLoud[t.dataset.u]||0)<700))}
setInterval(()=>{if(S.view==='room'&&amSpk())stgPip()},300);
function drawCover(x,v,dx,dy,dw,dh){const vw=v.videoWidth,vh=v.videoHeight,s=Math.max(dw/vw,dh/vh),sw=dw/s,sh=dh/s;try{x.drawImage(v,(vw-sw)/2,(vh-sh)/2,sw,sh,dx,dy,dw,dh)}catch(e){}}
function rr(x,X,Y,W,H,r){x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+W,Y,X+W,Y+H,r);x.arcTo(X+W,Y+H,X,Y+H,r);x.arcTo(X,Y+H,X,Y,r);x.arcTo(X,Y,X+W,Y,r);x.closePath()}
/* the big screen behind the stage shows who's speaking */
window.stageScreen=function(x,w,h,t){if(!STG.live||!STG.speakers.length)return false;
  x.fillStyle='#05080f';x.fillRect(0,0,w,h);const g=x.createRadialGradient(w/2,h*.45,40,w/2,h*.45,w*.7);g.addColorStop(0,'#13223f');g.addColorStop(1,'#05080f');x.fillStyle=g;x.fillRect(0,0,w,h);
  x.fillStyle='#ff3b47';x.beginPath();x.arc(70,62,11,0,7);x.fill();x.fillStyle='#fff';x.font='800 34px Montserrat, Arial';x.textAlign='left';x.textBaseline='middle';x.fillText('LIVE ON STAGE',94,63);
  x.font='600 24px Figtree, Arial';x.fillStyle='#8f9bb6';x.textAlign='right';x.fillText(`Hosted by ${STG.hostName}`,w-60,63);
  const n=STG.speakers.length,cols=n<=3?n:Math.ceil(n/2),rows=n<=3?1:2,TW=Math.min(380,(w-120-(cols-1)*28)/cols),TH=TW*.75,gy=rows===1?h*.5-TH/2-20:118,rowH=TH+70;
  STG.speakers.forEach((sp,i)=>{const r=Math.floor(i/cols),c=i%cols,inRow=Math.min(cols,n-r*cols),X=w/2-(inRow*TW+(inRow-1)*28)/2+c*(TW+28),Y=gy+r*rowH,u=sp.uid,l=u===MP.uid?STG.myLevel:peerLevel(u),talk=l>.04&&!STG.muted[u];
    x.save();rr(x,X,Y,TW,TH,18);x.clip();x.fillStyle=u===MP.uid?(ME.color||'#3db5ff'):(MP.peers[u]?.color||'#5a6a8a');x.fillRect(X,Y,TW,TH);
    if(hasVid(u))drawCover(x,vidOf(u),X,Y,TW,TH);else{x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font=`800 ${Math.round(TH*.36)}px Montserrat, Arial`;x.fillText(initials(sp.name),X+TW/2,Y+TH/2+4)}
    x.restore();if(talk){x.strokeStyle='#3ccf7e';x.lineWidth=10;rr(x,X-5,Y-5,TW+10,TH+10,22);x.stroke()}
    x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='700 28px Figtree, Arial';x.fillText(sp.name.length>18?sp.name.slice(0,17)+'…':sp.name,X+TW/2,Y+TH+28);
    x.font='500 20px Figtree, Arial';x.fillStyle=STG.muted[u]?'#ff6b74':'#8f9bb6';x.fillText(STG.muted[u]?'Muted':u===STG.host?'Host':'Speaker',X+TW/2,Y+TH+54)});
  const hands=STG.hands.length;x.textAlign='center';x.font='600 24px Figtree, Arial';x.fillStyle='#8f9bb6';x.fillText(hands?`✋ ${hands} hand${hands>1?'s':''} up`:'Raise your hand to ask a question',w/2,h-48);return true};
/* the stage drawer shows the real stage when it's live */
const _rsess=window.renderSession;window.renderSession=function(el,key){if(key!=='stage'||!STG.live)return _rsess(el,key);
  el.innerHTML=`<div class="sec"><span class="eyebrow" style="color:var(--red)">● Live on stage</span><h3 style="font-size:23px;margin-top:4px">Hosted by ${esc(STG.hostName)}</h3><p class="mute">${STG.speakers.map(x=>esc(x.name)).join(', ')} ${STG.speakers.length>1?'are':'is'} talking. Everyone at the stage hears them.</p>
   ${amSpk()?'':`<button class="btn gold" data-act="stgHand" style="justify-self:start">${STG.hands.some(h=>h.uid===MP.uid)?'Lower hand':'✋ Raise hand'}</button>`}
   ${S.sat?'<button class="btn ghost sm" data-act="standUp" style="justify-self:start">Stand up</button>':''}</div>`};

/* ================= start ================= */
(async()=>{$('#topbar').hidden=true;$('#app').innerHTML='<div class="auth"><p class="mute">Loading…</p></div>';
  let s=null;try{s=await NET.session()}catch(e){}
  if(s){try{await afterLogin(s)}catch(e){console.error(e);renderAuth('Couldn’t load your account: '+NET.friendly(e))}}else renderAuth()})();
})();

/* shows list keeps itself fresh, no Refresh button */
setInterval(async()=>{if(S.view!=='shows'||!MP.uid||!$('#modal').hidden||document.hidden)return;try{await refreshShows();if(S.view==='shows'&&$('#modal').hidden)renderShows()}catch(e){}},30000);
