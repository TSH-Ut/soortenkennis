"use strict";
const VERSION = "3.1.0-20261227181407417200";
const $ = id => document.getElementById(id);
let birds=[], recordings=[], byBird=new Map(), queue=[], idx=0, score=0, selected=false;
let current=null, questionToken=0, deferredPrompt=null, ready=false;
let roundType="both", roundDifficulty="normal";
const photoCache=new Map();

function loadLocal(key, fallback){
  try {return JSON.parse(localStorage.getItem(key)) ?? fallback;} catch {return fallback;}
}
const oldStats=loadLocal("birdStats",{});
const stats=Object.fromEntries(Object.entries(oldStats && typeof oldStats==="object" ? oldStats : {}).filter(([id,s])=>/^\d+$/.test(id)&&s&&Number.isFinite(s.seen)&&Number.isFinite(s.correct)).map(([id,s])=>[id,{seen:Math.max(0,s.seen),correct:Math.max(0,Math.min(s.correct,s.seen))}]));
const oldFavorites=loadLocal("birdFavorites",[]);
const favorites=new Set(Array.isArray(oldFavorites)?oldFavorites.map(Number).filter(Number.isInteger):[]);
function save(){
  try {localStorage.setItem("birdStats",JSON.stringify(stats));localStorage.setItem("birdFavorites",JSON.stringify([...favorites]));}
  catch {console.warn("Voortgang kon niet lokaal worden opgeslagen.");}
}
function node(tag,text,cls){
  const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;
}
function external(url,label){
  const a=node("a",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;
}
function stopAudio(){
  const a=$("clip");a.pause();a.removeAttribute("src");a.load();current=null;
}
function show(id){
  if(id!=="quiz"){questionToken++;stopAudio();}
  document.querySelectorAll(".screen").forEach(s=>s.hidden=true);
  $(id).hidden=false;window.scrollTo(0,0);
}
function totals(){
  const v=Object.values(stats),a=v.reduce((n,s)=>n+s.seen,0),c=v.reduce((n,s)=>n+s.correct,0);
  $("totalAnswered").textContent=a;$("accuracy").textContent=a?Math.round(c/a*100)+"%":"—";
  $("favCount").textContent=favorites.size;
}
function slug(s){return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");}
function vogelLink(b){return b.vogelbescherming||"https://www.vogelbescherming.nl/ontdek-vogels/kennis-over-vogels/vogelgids/vogel/"+slug(b.name);}
function shuffle(a){
  const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;
}
function clipsFor(b,type){
  const clips=byBird.get(b.id)||[];
  if(type==="both")return clips;
  if(type==="preferred"){const songs=clips.filter(r=>r.type==="zang");return songs.length?songs:clips.filter(r=>r.type==="roep");}
  return clips.filter(r=>r.type===type);
}
function slotsFor(b,type){
  const clips=clipsFor(b,type);
  if(type==="both")return ["zang","roep"].map(t=>shuffle(clips.filter(r=>r.type===t))[0]||null);
  return [shuffle(clips)[0]||null];
}
function eligible(type){return birds.filter(b=>clipsFor(b,type).length);}
function audioModeLabel(type){return type==="both"?"zang én roep per vraag":type==="preferred"?"zang met roep als alternatief":type;}
function questionSet(mode,type,category){
  let set=eligible(type);
  if(mode==="category")set=set.filter(b=>b.category===category);
  if(mode==="mistakes")set=set.filter(b=>(stats[b.id]?.seen||0)>(stats[b.id]?.correct||0));
  if(mode==="favorites")set=set.filter(b=>favorites.has(b.id));
  return set;
}
function refreshHome(){
  if(!ready)return;
  const t=$("soundMode").value,m=$("mode").value,prior=$("category").value;
  const available=eligible(t),cats=[...new Set(birds.map(b=>b.category))];
  $("category").replaceChildren();
  for(const name of cats){
    const count=available.filter(b=>b.category===name).length;
    const o=node("option",name+" ("+count+")");o.value=name;o.disabled=!count;$("category").append(o);
  }
  if(available.some(b=>b.category===prior))$("category").value=prior;
  else $("category").value=available[0]?.category||"";
  $("categoryWrap").hidden=m!=="category";
  const set=questionSet(m,t,$("category").value);
  $("start").disabled=!set.length;
  $("quizAvailability").textContent=set.length?Math.min(10,set.length)+" vragen · "+audioModeLabel(t):"Geen opnames in deze selectie. Kies een andere modus of geluidstype.";
}
function choicesFor(correct){
  const pool=eligible(roundType).filter(b=>b.id!==correct.id);
  const n=roundDifficulty==="easy"?2:3;
  const same=shuffle(pool.filter(b=>b.category===correct.category));
  const other=shuffle(pool.filter(b=>b.category!==correct.category));
  const distractors=roundDifficulty==="hard"?[...same,...other]:shuffle(pool);
  return shuffle([correct,...distractors.slice(0,n)]);
}
function start(){
  if(!ready)return;
  roundType=$("soundMode").value;roundDifficulty=$("difficulty").value;
  const set=questionSet($("mode").value,roundType,$("category").value);
  if(!set.length){refreshHome();return;}
  queue=shuffle(set).slice(0,10).map(b=>({bird:b,slots:slotsFor(b,roundType),active:-1}));
  idx=0;score=0;show("quiz");renderQuestion();
}
function formatTime(seconds){if(!Number.isFinite(seconds)||seconds<0)return "0:00";const n=Math.floor(seconds);return Math.floor(n/60)+":"+String(n%60).padStart(2,"0");}
function controlIds(i){return i===0?["audioTitle","audioStatus","play","replay"]:["audioTitleAlt","audioStatusAlt","playAlt","replayAlt"];}
function audioButtons(){
  if(!current)return;
  const a=$("clip");
  for(let i=0;i<current.slots.length;i++){
    const [title,status,play,replay]=controlIds(i),r=current.slots[i];
    const playing=!!r&&current.active===i&&!a.paused&&!a.ended;
    $(play).textContent=playing?"❚❚":"▶";$(play).disabled=!r;$(replay).disabled=!r;
    $(play).setAttribute("aria-label",(playing?"Pauzeren ":"Afspelen ")+(r?.type||""));
  }
}
function audioTime(){
  if(!current||current.active<0)return;
  const a=$("clip"),r=current.slots[current.active],status=controlIds(current.active)[1];
  const duration=Number.isFinite(a.duration)?a.duration:r.duur_seconden;
  $(status).textContent=formatTime(a.currentTime)+" / "+formatTime(duration);
}
async function toggleAudio(slot=0,restart=false){
  if(!current||!current.slots[slot])return;
  const a=$("clip"),token=questionToken,r=current.slots[slot];
  const status=controlIds(slot)[1];
  const same=current.active===slot;
  if(same&&!restart&&!a.paused&&!a.ended){a.pause();return;}
  try{
    if(!same){
      if(current.active>=0)$(controlIds(current.active)[1]).textContent="Tik op afspelen";
      a.pause();current.active=slot;a.src=r.bestand;a.load();
    }else if(a.error){a.src=r.bestand;a.load();}
    if((restart||a.ended)&&same)a.currentTime=0;
    await a.play();
    if(token===questionToken&&current?.active===slot){audioTime();audioButtons();$("audioHint").textContent="Je kunt elk beschikbaar fragment opnieuw afspelen.";}
  }catch{
    if(token!==questionToken||current?.active!==slot)return;
    $(status).textContent="Afspelen niet gelukt";$("audioHint").textContent="Controleer je verbinding en tik opnieuw op afspelen. Je kunt deze vraag overslaan.";audioButtons();
  }
}
function toPlain(s){
  // Commons returns HTML in artist and credit fields; never insert it into the app.
  return new DOMParser().parseFromString(String(s||""),"text/html").body.textContent.trim();
}
function httpsHost(url,host){
  try {const u=new URL(url);return u.protocol==="https:"&&u.hostname===host;}catch{return false;}
}
function ccPhotoLic(url){
  try{const u=new URL(url);return u.protocol==="https:"&&u.hostname==="creativecommons.org"&&/^\/(licenses\/(by|by-sa)\/(1\.0|2\.0|2\.5|3\.0|4\.0)|publicdomain\/(zero|mark)\/1\.0)(\/|$)/.test(u.pathname);}catch{return false;}
}
async function fetchJSON(url,timeout=10000){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
  try{const r=await fetch(url,{signal:controller.signal});if(!r.ok)throw Error("HTTP "+r.status);return await r.json();}finally{clearTimeout(timer);}
}
async function findPhoto(b){
  // Lokale foto heeft voorrang.
  if(b.photo&&/^photos\/[a-z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(b.photo.url))return b.photo;
  if(photoCache.has(b.id))return photoCache.get(b.id);
  const promise=(async()=>{
    try{
      // Scientific name avoids confusion with similarly named articles.
      const title=b.scientificName||b.name;
      const p=new URLSearchParams({action:"query",titles:title,redirects:"1",prop:"pageimages",piprop:"thumbnail|name",pithumbsize:"480",pilicense:"free",format:"json",origin:"*"});
      const j=await fetchJSON("https://en.wikipedia.org/w/api.php?"+p);
      const page=Object.values(j.query?.pages||{})[0];
      if(!page?.pageimage||!httpsHost(page.thumbnail?.source,"upload.wikimedia.org"))return null;
      const q=new URLSearchParams({action:"query",titles:"File:"+page.pageimage,prop:"imageinfo",iiprop:"url|extmetadata",format:"json",origin:"*"});
      const info=await fetchJSON("https://commons.wikimedia.org/w/api.php?"+q);
      const file=Object.values(info.query?.pages||{})[0];
      const ii=file?.imageinfo?.[0],m=ii?.extmetadata;
      const lic=String(m?.LicenseUrl?.value||"").replace(/^http:\/\//,"https://").replace(/^\/\//,"https://");
      const author=toPlain(m?.Artist?.value||m?.Credit?.value);
      if(!ii||!author||!ccPhotoLic(lic)||!httpsHost(ii.descriptionurl,"commons.wikimedia.org"))return null;
      return {url:page.thumbnail.source,author,title:file.title.replace(/^File:/,""),license:lic,licenseName:toPlain(m.LicenseShortName?.value)||"Licentie",source:ii.descriptionurl,credit:toPlain(m.Attribution?.value||m.Credit?.value)};
    }catch{return null;}
  })();
  photoCache.set(b.id,promise);
  const result=await promise;
  if(!result)photoCache.delete(b.id);
  return result;
}
function photoFor(b,frame,placeholder,credits,token){
  findPhoto(b).then(p=>{
    if(!p||token!==questionToken)return;
    const img=node("img");img.alt="Foto van "+b.name;img.loading="eager";
    img.onload=()=>{
      if(token!==questionToken)return;
      placeholder.hidden=true;img.hidden=false;
      credits.replaceChildren(node("summary","Fotobron"),node("span",p.author+" · "),external(p.license,p.licenseName),node("span"," · "),external(p.source,"Bestand op Commons"));
      if(p.credit&&p.credit!==p.author)credits.append(node("div",p.credit));
      if(p.title)credits.append(node("div",p.title));
      if(p.changes)credits.append(node("div",p.changes));
      credits.hidden=false;
    };
    img.onerror=()=>{img.remove();placeholder.hidden=false;credits.hidden=true;};
    img.hidden=false;placeholder.hidden=true;frame.append(img);img.src=p.url;
  });
}
function renderQuestion(){
  const q=queue[idx];
  if(!q)return;
  questionToken++;const token=questionToken;stopAudio();current=q;selected=false;
  $("counter").textContent="Vraag "+(idx+1)+" / "+queue.length;
  $("progressBar").style.width=(idx/queue.length*100)+"%";
  $("audioCardAlt").hidden=roundType!=="both";
  for(let i=0;i<q.slots.length;i++){
    const [title,status,play,replay]=controlIds(i),r=q.slots[i];
    $(title).textContent=roundType==="both"?(i===0?"Zang":"Roep"):(r?.type==="zang"?"Zang":"Roep");
    $(status).textContent=r?"Tik op afspelen":"Geen opname beschikbaar";
    $(play).disabled=!r;$(replay).disabled=!r;
  }
  $("audioHint").textContent="Tik op afspelen. Je kunt het fragment zo vaak beluisteren als je wilt.";
  $("feedback").hidden=true;$("feedback").replaceChildren();$("next").hidden=true;
  $("skipQuestion").hidden=false;
  q.active=-1;audioButtons();
  updateFavorite(q.bird);
  $("answers").replaceChildren();
  for(const b of choicesFor(q.bird)){
    const wrap=node("div",undefined,"answerWrap"),button=node("button",undefined,"answer");
    button.dataset.id=b.id;
    const frame=node("div",undefined,"photoFrame"),placeholder=node("div",undefined,"photoPlaceholder");
    placeholder.append(node("span","🐦"),node("div","Foto laden…"));frame.append(placeholder);
    const credits=node("details",undefined,"photoCredit");credits.hidden=true;
    button.append(frame,node("strong",b.name));wrap.append(button,credits);
    button.onclick=()=>answer(b,button);$("answers").append(wrap);
    photoFor(b,frame,placeholder,credits,token);
    // If offline or a photo has no verified free licence, a neutral name-only fallback.
    setTimeout(()=>{if(token===questionToken&&!placeholder.hidden)placeholder.lastChild.textContent="Geen foto beschikbaar";},6500);
  }
}
function updateFavorite(b){
  $("fav").textContent=favorites.has(b.id)?"★":"☆";
  $("fav").setAttribute("aria-pressed",String(favorites.has(b.id)));
}
function changeFavorite(b){favorites.has(b.id)?favorites.delete(b.id):favorites.add(b.id);save();totals();}
function licenseName(lic){
  if(lic.includes("/zero/"))return "CC0 1.0";
  const m=lic.match(/licenses\/(by(?:-sa)?)\/([\d.]+)/);
  return m?"CC "+m[1].toUpperCase()+" "+m[2]:"Licentie";
}
function audioCredit(r){
  const d=node("div",undefined,"credit");
  d.append(node("strong","Geluidsbron"),node("p",r.maker+" · "+r.vogel+" · "+r.origineel_type));
  const p=node("p");p.append(external(r.bron,"Xeno-canto XC"+r.id),node("span"," · "),external(r.licentie,licenseName(r.licentie)));d.append(p);
  d.append(node("p",[r.land,r.datum,"Ongewijzigde opname"].filter(Boolean).join(" · ")));
  if(r.opmerkingen){const details=node("details");details.append(node("summary","Opnameopmerkingen"),node("p",r.opmerkingen));d.append(details);}
  return d;
}
function answer(b,btn){
  if(selected||!current)return;
  selected=true;const right=current.bird,ok=b.id===right.id;
  if(ok)score++;
  stats[right.id]??={seen:0,correct:0};stats[right.id].seen++;if(ok)stats[right.id].correct++;save();
  document.querySelectorAll(".answer").forEach(x=>{x.disabled=true;if(Number(x.dataset.id)===right.id)x.classList.add("correct");});
  if(!ok)btn.classList.add("wrong");
  $("feedback").append(node("strong",ok?"Helemaal goed!":"Helaas, dat is niet juist."),node("p","Dit is de "+right.name+"."),external(vogelLink(right),"Bekijk "+right.name+" bij Vogelbescherming ↗"));
  for(const r of current.slots.filter(Boolean))$("feedback").append(audioCredit(r));
  $("feedback").hidden=false;$("skipQuestion").hidden=true;$("next").hidden=false;
  $("next").textContent=idx===queue.length-1?"Bekijk resultaat →":"Volgende vraag →";
  $("progressBar").style.width=((idx+1)/queue.length*100)+"%";totals();
}
let skipped=0;
function advance(skip=false){
  if(!current||(!selected&&!skip))return;
  if(skip)skipped++;
  idx++;if(idx>=queue.length)finish();else renderQuestion();
}
function finish(){
  const count=queue.length-skipped;
  show("result");$("score").textContent=score+"/"+count;
  $("scoreText").textContent=count?Math.round(score/count*100)+"% goed":"Geen vragen beantwoord";
  $("resultDetail").textContent="Je had "+score+" van de "+count+" beantwoorde vragen goed."+(skipped?" "+skipped+" overgeslagen.":"")+" Fouten kun je later opnieuw oefenen.";
  $("progressBar").style.width="100%";totals();
}
function availabilityText(b){
  const clips=byBird.get(b.id)||[],z=clips.filter(r=>r.type==="zang").length,r=clips.filter(r=>r.type==="roep").length;
  return [z?z+" zang":null,r?r+" roep":null].filter(Boolean).join(" · ")||"Nog geen audio";
}
function renderLibrary(){
  const query=$("searchBird").value.trim().toLowerCase();$("birdList").replaceChildren();
  for(const b of [...birds].sort((a,b)=>a.name.localeCompare(b.name,"nl")).filter(b=>(b.name+" "+b.category).toLowerCase().includes(query))){
    const d=node("div",undefined,"birdItem"),info=node("div"),actions=node("div",undefined,"birdActions");
    info.append(node("b",b.name),node("small",b.category),node("small",availabilityText(b),"availability"));
    const fav=node("button",favorites.has(b.id)?"★":"☆","ghost");fav.setAttribute("aria-label","Favoriet: "+b.name);fav.setAttribute("aria-pressed",String(favorites.has(b.id)));
    fav.onclick=()=>{changeFavorite(b);fav.textContent=favorites.has(b.id)?"★":"☆";fav.setAttribute("aria-pressed",String(favorites.has(b.id)));};
    actions.append(fav,external(vogelLink(b),"Vogelgids ↗"));d.append(info,actions);$("birdList").append(d);
  }
}
function renderProgress(){
  const v=Object.values(stats),seen=v.reduce((n,s)=>n+s.seen,0),correct=v.reduce((n,s)=>n+s.correct,0);
  $("pAnswered").textContent=seen;$("pCorrect").textContent=seen?Math.round(correct/seen*100)+"%":"0%";$("pMistakes").textContent=seen-correct;
  const misses=birds.filter(b=>stats[b.id]&&stats[b.id].seen>stats[b.id].correct);
  $("mistakeList").replaceChildren();
  if(!misses.length)$("mistakeList").append(node("p","Nog geen fouten. Begin een quiz om voortgang op te bouwen.","muted"));
  for(const b of misses){
    const row=node("div",undefined,"birdItem"),info=node("div");
    info.append(node("b",b.name),node("small",(stats[b.id].seen-stats[b.id].correct)+" fout(en)"+(!byBird.has(b.id)?" · nog geen audio":"")));
    row.append(info,external(vogelLink(b),"Vogelgids ↗"));$("mistakeList").append(row);
  }
}
function goHome(){show("home");refreshHome();}
async function init(){
  const a=$("clip");
  a.addEventListener("play",()=>{audioButtons();audioTime();});
  a.addEventListener("pause",audioButtons);a.addEventListener("ended",audioButtons);
  a.addEventListener("timeupdate",audioTime);a.addEventListener("loadedmetadata",audioTime);
  a.addEventListener("error",()=>{if(current&&current.active>=0){$(controlIds(current.active)[1]).textContent="Opname niet beschikbaar";$("audioHint").textContent="Tik opnieuw op afspelen of sla de vraag over.";audioButtons();}});
  $("mode").onchange=refreshHome;$("soundMode").onchange=refreshHome;$("category").onchange=refreshHome;
  $("start").onclick=()=>{skipped=0;start();};
  $("play").onclick=()=>toggleAudio(0,false);$("replay").onclick=()=>toggleAudio(0,true);
  $("playAlt").onclick=()=>toggleAudio(1,false);$("replayAlt").onclick=()=>toggleAudio(1,true);
  $("next").onclick=()=>advance(false);$("skipQuestion").onclick=()=>advance(true);
  $("exit").onclick=goHome;
  $("fav").onclick=()=>{if(current){changeFavorite(current.bird);updateFavorite(current.bird);}};
  $("again").onclick=goHome;$("homeFromResult").onclick=goHome;
  $("libraryBtn").onclick=()=>{if(ready){renderLibrary();show("library");}};
  $("progressBtn").onclick=()=>{if(ready){renderProgress();show("progress");}};
  document.querySelectorAll(".backHome").forEach(b=>b.onclick=goHome);$("searchBird").oninput=renderLibrary;
  try{
    [birds,recordings]=await Promise.all([fetchJSON("birds.json?v="+VERSION),fetchJSON("recordings.json?v="+VERSION)]);
    if(!Array.isArray(recordings)||!Array.isArray(birds)||!birds.length)throw Error("Ongeldige gegevens.");
    const ids=new Set(birds.map(b=>b.id));
    for(const r of recordings){
      if(!ids.has(r.bird_id)||!["roep","zang"].includes(r.type)||!/^audio\/[a-z0-9_-]+\/(roep|zang)_XC\d+\.mp3$/.test(r.bestand))continue;
      if(!byBird.has(r.bird_id))byBird.set(r.bird_id,[]);byBird.get(r.bird_id).push(r);
    }
    $("availability").textContent=byBird.size+" soorten met geluid · "+birds.length+" soorten in de vogelbibliotheek";
    $("libraryCount").textContent=birds.length+" SOORTEN";ready=true;totals();refreshHome();
  }catch{
    $("availability").textContent="De vogelgegevens konden niet worden geladen. Vernieuw de pagina of controleer je verbinding.";
    $("quizAvailability").textContent="Nog geen gegevens beschikbaar.";
  }
  if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
}
$("install").onclick=async()=>{if(deferredPrompt){deferredPrompt.prompt();deferredPrompt=null;$("install").hidden=true;}};
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredPrompt=e;$("install").hidden=false;});
init();
