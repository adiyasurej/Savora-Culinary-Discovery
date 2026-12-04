"use strict";

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const API = "https://www.themealdb.com/api/json/v1/1/";
const FALLBACK = "assets/plate.svg";
const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const KEYS = {theme:"savora_theme",saved:"savora_saved",plans:"savora_plans",history:"savora_history",views:"savora_views"};
const cache = new Map();
let toastTimer, detailRequest = 0, detailMeal = null;
const esc = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const read = (key, fallback=[]) => {
  try { const value=JSON.parse(localStorage.getItem(key)); return value===null || (Array.isArray(fallback)&&!Array.isArray(value)) ? fallback : value; }
  catch { return fallback; }
};
function save(key,value){
  try {localStorage.setItem(key,JSON.stringify(value));return true;}
  catch {toast("Browser storage is unavailable or full.","error");return false;}
}
function toast(message,type=""){
  const el=$("#toast");el.textContent=message;el.className="show "+type;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.className="",3200);
}
function status(el,message,type=""){
  el.textContent=message;el.className="status "+type;
}
function imageURL(value){
  try {const u=new URL(value);if(u.protocol==="https:"&&["www.themealdb.com","themealdb.com"].includes(u.hostname)) return u.href;}catch{}
  return FALLBACK;
}
function images(container){
  container.querySelectorAll("img").forEach(img=>{
    const fallback=()=>{if(!img.src.endsWith("/"+FALLBACK))img.src=FALLBACK;};
    img.addEventListener("error",fallback,{once:true});
    if(img.complete&&!img.naturalWidth)fallback();
  });
}
function uid(){return window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;}
function dateLabel(value){return new Date(value).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});}
function pct(n){return Math.round(n*100);}
function quizPercent(a){return a.total>0?pct(a.score/a.total):0;}
function bestScore(){return Math.max(0,...read(KEYS.history).map(quizPercent));}
function shuffle(items){const out=[...items];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
async function api(endpoint,params={},signal){
  const url=new URL(endpoint,API);Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v));
  const controller=new AbortController();
  const abort=()=>controller.abort();
  if(signal?.aborted)abort();else signal?.addEventListener("abort",abort,{once:true});
  const timeout=setTimeout(abort,12000);
  try{
    const response=await fetch(url,{signal:controller.signal});
    if(!response.ok)throw new Error(`HTTP ${response.status}`);
    const data=await response.json();
    if(!data || !("meals" in data) && !("categories" in data))throw new Error("Unexpected response");
    return data;
  }finally{clearTimeout(timeout);signal?.removeEventListener("abort",abort);}
}
function remember(meals){meals.forEach(m=>{if(m.idMeal){const id=String(m.idMeal),old=cache.get(id);if(!old?.strInstructions||m.strInstructions)cache.set(id,m);}});return meals;}
function layout(){
  const links=[["home","Discover","index.html"],["explore","Recipes","explore.html"],["collection","Cookbook","collection.html"],["planner","Meal planner","planner.html"],["quiz","Quiz","quiz.html"],["dashboard","Dashboard","dashboard.html"]];
  const brand='<a class="brand" href="index.html"><img src="assets/logo.svg" alt=""><span><strong>SAVORA</strong><small>CULINARY DISCOVERY</small></span></a>';
  $("#header").innerHTML=`<nav class="nav wrap" aria-label="Main navigation">${brand}<div class="nav-links" id="nav-links">${links.map(([key,name,url])=>`<a href="${url}" ${document.body.dataset.page===key?'class="active" aria-current="page"':""}>${name}</a>`).join("")}</div><div class="nav-actions"><button class="round" id="theme" aria-label="Switch theme">☾</button><button class="round" id="menu" aria-label="Open navigation" aria-controls="nav-links" aria-expanded="false">☰</button></div></nav>`;
  $("#footer").innerHTML=`<div class="wrap"><div class="footer-top"><div>${brand}<p>A culinary discovery experience built for learning, inspiration and everyday cooking.</p></div><div class="footer-links">${links.map(([,n,u])=>`<a href="${u}">${n}</a>`).join("")}</div></div><div class="footer-bottom">© ${new Date().getFullYear()} SAVORA · Educational internship project · Recipe data and photography: <a href="https://www.themealdb.com/" target="_blank" rel="noopener noreferrer">TheMealDB</a> · Personal data is stored in this browser.</div></div>`;
  const menu=$("#menu"), nav=$("#nav-links");
  function closeMenu(){nav.classList.remove("open");menu.setAttribute("aria-expanded","false");menu.setAttribute("aria-label","Open navigation");menu.textContent="☰";}
  menu.onclick=()=>{if(nav.classList.contains("open")){closeMenu();return;}nav.classList.add("open");menu.setAttribute("aria-expanded","true");menu.setAttribute("aria-label","Close navigation");menu.textContent="×";};
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenu();});
  let theme=read(KEYS.theme,"light")==="dark"?"dark":"light";
  function apply(){document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme;$("#theme").textContent=theme==="dark"?"☀":"☾";$("#theme").setAttribute("aria-label",theme==="dark"?"Switch to light mode":"Switch to dark mode");}
  apply();$("#theme").onclick=()=>{theme=theme==="dark"?"light":"dark";apply();save(KEYS.theme,theme);};
}
function isSaved(id){return read(KEYS.saved).some(m=>String(m.idMeal)===String(id));}
function savedButton(id){
  const on=isSaved(id);
  return `<button class="save-btn" data-save="${esc(id)}" aria-pressed="${on}">${on?"♥ Saved":"♡ Save"}</button>`;
}
function card(m){
  return `<article class="recipe-card"><div class="card-media"><img src="${esc(imageURL(m.strMealThumb))}" alt="${esc(m.strMeal)}" loading="lazy"><span class="card-tag">${esc(m.strCategory||"Recipe")}</span></div><div class="card-copy"><h3>${esc(m.strMeal)}</h3><p>${esc(m.strArea||"Discover the ingredients and method")}</p><div class="card-actions"><button class="btn secondary" data-view="${esc(m.idMeal)}">View recipe →</button>${savedButton(m.idMeal)}</div></div></article>`;
}
function renderCards(el,meals){remember(meals);el.innerHTML=meals.map(card).join("");images(el);}
function syncButtons(){
  $$("[data-save]").forEach(btn=>{const on=isSaved(btn.dataset.save);btn.setAttribute("aria-pressed",String(on));btn.textContent=on?"♥ Saved":"♡ Save";});
}
function toggleSave(id){
  const list=read(KEYS.saved), exists=list.some(m=>String(m.idMeal)===String(id));
  const meal=cache.get(String(id))||detailMeal;
  if(!exists&&(!meal||String(meal.idMeal)!==String(id))){toast("Open the recipe before saving.","error");return;}
  const next=exists?list.filter(m=>String(m.idMeal)!==String(id)):[meal,...list];
  if(save(KEYS.saved,next)){syncButtons();toast(exists?"Recipe removed from cookbook.":"Recipe saved to your cookbook.");if(document.body.dataset.page==="collection")renderCollection();}
}
function markViewed(meal){
  const list=read(KEYS.views).filter(v=>String(v.id)!==String(meal.idMeal));
  save(KEYS.views,[{id:String(meal.idMeal),name:meal.strMeal,date:new Date().toISOString()},...list]);
}
function detailMarkup(meal,complete){
  const ingredients=Array.from({length:20},(_,i)=>i+1).filter(i=>meal[`strIngredient${i}`]?.trim()).map(i=>`<li><label><input type="checkbox"><span>${esc(`${meal[`strMeasure${i}`]||""} ${meal[`strIngredient${i}`]}`.trim())}</span></label></li>`).join("");
  let source="";
  try{const u=new URL(meal.strSource||"");if(u.protocol==="https:"||u.protocol==="http:")source=`<a class="link" target="_blank" rel="noopener noreferrer" href="${esc(u.href)}">Original recipe source ↗</a>`;}catch{}
  return `<img class="detail-image" src="${esc(imageURL(meal.strMealThumb))}" alt="${esc(meal.strMeal)}"><div class="detail-copy"><span class="eyebrow">${esc([meal.strArea,meal.strCategory].filter(Boolean).join(" · ")||"RECIPE")}</span><h2 id="dialog-title">${esc(meal.strMeal)}</h2><div class="actions">${savedButton(meal.idMeal)}<a class="btn secondary" href="planner.html?meal=${encodeURIComponent(meal.strMeal)}">Plan this meal →</a></div>${complete?`<h3>Ingredients</h3>${ingredients?`<ul class="ingredients">${ingredients}</ul>`:"<p>Ingredients unavailable.</p>"}<h3>Cooking instructions</h3><p class="instructions">${esc(meal.strInstructions||"Instructions unavailable.")}</p>`:'<p class="status error top-space">Full recipe details are unavailable right now. Try again with an internet connection.</p>'}<p class="top-space"><small>Recipe data and photography: TheMealDB. Check ingredients for allergens and use safe food handling.</small></p>${source}</div>`;
}
async function openRecipe(id){
  const dialog=$("#recipe-dialog"), body=$("#dialog-body"), token=++detailRequest;
  const known=cache.get(String(id))||read(KEYS.saved).find(m=>String(m.idMeal)===String(id));
  detailMeal=null;
  if(!dialog.open)dialog.showModal();
  body.innerHTML='<div class="detail-copy"><h2 id="dialog-title">Recipe details</h2><p class="status loading" role="status">Fetching recipe details…</p></div>';
  let meal=known;
  try{if(!meal?.strInstructions){const data=await api("lookup.php",{i:id});meal=data.meals?.[0]||known;}}
  catch{ /* saved summary remains usable if the lookup fails */ }
  if(token!==detailRequest||!dialog.open)return;
  if(!meal){body.innerHTML='<div class="detail-copy"><h2 id="dialog-title">Recipe unavailable</h2><p>Could not load details. Close this window and try again.</p></div>';return;}
  detailMeal=meal;remember([meal]);markViewed(meal);
  // Upgrade an existing saved summary when full details become available.
  const saved=read(KEYS.saved);
  if(meal.strInstructions&&saved.some(m=>String(m.idMeal)===String(id)&&!m.strInstructions))
    save(KEYS.saved,saved.map(m=>String(m.idMeal)===String(id)?meal:m));
  body.innerHTML=detailMarkup(meal,Boolean(meal.strInstructions));images(body);
}
function sharedEvents(){
  const dialog=$("#recipe-dialog");
  $("#close-dialog").onclick=()=>dialog.close();
  dialog.addEventListener("close",()=>{detailRequest++;detailMeal=null;});
  document.addEventListener("click",e=>{
    const view=e.target.closest("[data-view]"), fav=e.target.closest("[data-save]");
    if(view)openRecipe(view.dataset.view);
    if(fav)toggleSave(fav.dataset.save);
  });
}
const slides=[
  {title:"The Italian table",caption:"Pasta, bright tomatoes and timeless flavours.",label:"01 / ITALIAN INSPIRATION",image:"https://www.themealdb.com/images/media/meals/ustsqw1468250014.jpg",search:"Arrabiata"},
  {title:"Spices of India",caption:"Discover the warmth of traditional cooking.",label:"02 / INDIAN INSPIRATION",image:"https://www.themealdb.com/images/media/meals/wyxwsp1486979827.jpg",search:"Chicken Handi"},
  {title:"Taste of Japan",caption:"Thoughtfully prepared dishes with bold flavours.",label:"03 / JAPANESE INSPIRATION",image:"https://www.themealdb.com/images/media/meals/tyywsw1505930373.jpg",search:"Chicken Karaage"}
];
function carousel(){
  let index=0, playing=!matchMedia("(prefers-reduced-motion: reduce)").matches, interval;
  const holder=$("#slides");
  function show(){
    const s=slides[index];
    holder.innerHTML=`<article class="slide" aria-label="Slide ${index+1} of ${slides.length}"><img src="${esc(imageURL(s.image))}" alt="${esc(s.title)}"><div class="slide-copy"><span class="eyebrow">${esc(s.label)}</span><h2>${esc(s.title)}</h2><p>${esc(s.caption)}</p><a class="btn secondary top-space" href="explore.html?q=${encodeURIComponent(s.search)}">Explore this dish →</a></div></article>`;
    images(holder);
    $$("#dots button").forEach((b,i)=>{b.classList.toggle("active",i===index);b.setAttribute("aria-pressed",String(i===index));});
  }
  function move(delta){index=(index+delta+slides.length)%slides.length;show();}
  function schedule(){clearInterval(interval);if(playing)interval=setInterval(()=>{if(!document.hidden&&!$(".carousel").matches(":hover")&&!$(".carousel").contains(document.activeElement))move(1);},5500);$("#pause").textContent=playing?"Ⅱ":"▶";$("#pause").setAttribute("aria-label",playing?"Pause slideshow":"Play slideshow");}
  $("#dots").innerHTML=slides.map((_,i)=>`<button aria-label="Show slide ${i+1}" aria-pressed="false" data-slide="${i}"></button>`).join("");
  $("#dots").onclick=e=>{const b=e.target.closest("[data-slide]");if(b){index=Number(b.dataset.slide);show();schedule();}};
  $("#prev").onclick=()=>{move(-1);schedule();};$("#next").onclick=()=>{move(1);schedule();};
  $("#pause").onclick=()=>{playing=!playing;schedule();};
  $(".carousel").addEventListener("keydown",e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1);schedule();}});
  show();schedule();
}
function home(){
  carousel();
  const button=$("#refresh-featured"), el=$("#featured"), st=$("#home-status");
  async function load(random=false){
    button.disabled=true;status(st,"Fetching fresh recipes from TheMealDB…","loading");
    try{
      const requests=random?[api("random.php"),api("random.php"),api("random.php")]:[api("search.php",{s:"Arrabiata"}),api("search.php",{s:"Chicken Handi"}),api("search.php",{s:"Chicken Karaage"})];
      const data=await Promise.allSettled(requests);
      const unique=new Map();
      data.forEach(r=>{const m=r.status==="fulfilled"?r.value.meals?.[0]:null;if(m)unique.set(m.idMeal,m);});
      if(!unique.size)throw new Error("Unavailable");
      renderCards(el,[...unique.values()]);status(st,`${unique.size} featured recipes loaded from TheMealDB.${data.some(r=>r.status==="rejected")?" Some requests failed.":""}`,"success");
    }catch{status(st,"Could not fetch recipes. Check your connection and select Refresh featured recipes.","error");}
    finally{button.disabled=false;}
  }
  button.onclick=()=>load(true);load();
}
function explore(){
  const mode=$("#mode"), query=$("#query"), choice=$("#choice"), st=$("#explore-status"), results=$("#results");
  const categoryFallback=["Beef","Breakfast","Chicken","Dessert","Lamb","Miscellaneous","Pasta","Pork","Seafood","Side","Starter","Vegan","Vegetarian"];
  const areaFallback=["American","British","Canadian","Chinese","French","Indian","Italian","Japanese","Mexican","Thai"];
  let meals=[],limit=12,request=0,controller,optionRequest=0, title="Explore recipes";
  const q=new URLSearchParams(location.search).get("q");if(q)query.value=q.slice(0,80);
  function render(){
    let items=[...meals];
    const sort=$("#sort").value;if(sort!=="default")items.sort((a,b)=>(sort==="az"?1:-1)*a.strMeal.localeCompare(b.strMeal));
    renderCards(results,items.slice(0,limit));
    $("#more").hidden=items.length<=limit;
    $("#results-title").textContent=title;
    status(st,items.length?`Showing ${Math.min(limit,items.length)} of ${items.length} recipes · Source: TheMealDB`:"No matching recipes. Try a different search.",items.length?"success":"");
  }
  async function setMode(){
    const m=mode.value, token=++optionRequest, pick=m==="category"||m==="area";
    $("#query-label").hidden=pick;$("#choice-label").hidden=!pick;query.disabled=pick;query.required=!pick;choice.disabled=!pick;
    query.placeholder=m==="ingredient"?"e.g. rice":"e.g. pasta";
    if(!pick)return;
    const fallback=m==="category"?categoryFallback:areaFallback;
    function options(values){const previous=choice.value;choice.replaceChildren(...values.map(v=>new Option(v,v)));if(values.includes(previous))choice.value=previous;}
    options(fallback);
    try{const data=await api("list.php",m==="category"?{c:"list"}:{a:"list"});const key=m==="category"?"strCategory":"strArea";const values=(data.meals||[]).map(v=>v[key]).filter(Boolean);if(token===optionRequest&&values.length)options(values);}
    catch{ /* built-in choices remain available */ }
  }
  async function search(random=false){
    const m=mode.value,term=(m==="category"||m==="area"?choice.value:query.value).trim();
    if(!random&&!term){status(st,"Enter a search term.","error");return;}
    const token=++request;controller?.abort();controller=new AbortController();
    results.replaceChildren();$("#more").hidden=true;status(st,"Searching the live recipe database…","loading");
    try{
      const keys={ingredient:"i",category:"c",area:"a"};
      const data=random?await api("random.php",{},controller.signal):m==="name"?await api("search.php",{s:term},controller.signal):await api("filter.php",{[keys[m]]:term},controller.signal);
      if(token!==request)return;
      meals=remember(Array.isArray(data.meals)?data.meals:[]);limit=12;title=random?"Surprise discovery":`${term} recipes`;render();
    }catch{if(token!==request)return;meals=[];$("#results-title").textContent="Search unavailable";status(st,"Unable to reach TheMealDB. Check your internet connection and try Search recipes again.","error");}
  }
  mode.onchange=setMode;setMode();
  $("#search-form").onsubmit=e=>{e.preventDefault();search();};
  $("#surprise").onclick=()=>search(true);
  $$(".chip[data-search]").forEach(b=>b.onclick=()=>{mode.value="name";setMode();query.value=b.dataset.search;search();});
  $("#sort").onchange=()=>{if(meals.length)render();};
  $("#more").onclick=()=>{limit+=12;render();};
  search();
}
function renderCollection(){
  const list=read(KEYS.saved), q=$("#saved-search").value.trim().toLowerCase();
  const filtered=list.filter(m=>`${m.strMeal} ${m.strCategory||""} ${m.strArea||""}`.toLowerCase().includes(q));
  $("#collection-title").textContent=`Your favourites (${list.length})`;
  renderCards($("#saved-grid"),filtered);
  status($("#collection-status"),filtered.length?`${filtered.length} saved recipe${filtered.length===1?"":"s"}`:list.length?"No saved recipes match your search.":"Your cookbook is empty. Explore recipes and select Save.");
}
function collection(){ $("#saved-search").oninput=renderCollection;renderCollection(); }
function planner(){
  let plans=read(KEYS.plans);const input=$("#meal-name"), select=$("#plan-saved");
  read(KEYS.saved).forEach(m=>select.add(new Option(m.strMeal,m.strMeal)));
  select.onchange=()=>{if(select.value)input.value=select.value;};
  const fromRecipe=new URLSearchParams(location.search).get("meal");if(fromRecipe)input.value=fromRecipe.slice(0,90);
  function render(){
    $("#plan-title").textContent=`Your week · ${plans.length} planned meals`;
    $("#week").innerHTML=DAYS.map(day=>{const items=plans.filter(p=>p.day===day);return `<article class="panel day-card"><h3>${day}</h3>${items.length?items.map(p=>`<div class="meal-row"><div><small>${esc(p.slot)}</small><strong>${esc(p.name)}</strong></div><button class="remove" data-remove-plan="${esc(p.id)}" aria-label="Remove ${esc(p.name)}">Remove</button></div>`).join(""):"<p>No meals planned.</p>"}</article>`;}).join("");
  }
  $("#plan-form").onsubmit=e=>{e.preventDefault();const name=input.value.trim();if(!name){toast("Enter a meal name.","error");return;}const item={id:uid(),day:$("#day").value,slot:$("#slot").value,name};const next=[...plans,item];if(save(KEYS.plans,next)){plans=next;input.value="";select.value="";render();toast("Meal added to your week.");}};
  $("#week").onclick=e=>{const b=e.target.closest("[data-remove-plan]");if(b){const next=plans.filter(p=>p.id!==b.dataset.removePlan);if(save(KEYS.plans,next)){plans=next;render();toast("Meal removed.");}}};
  $("#clear-plan").onclick=()=>{if(plans.length&&confirm("Clear all meals from your weekly plan?")&&save(KEYS.plans,[])){plans=[];render();toast("Meal plan cleared.");}};
  render();
}
const questions=[
  ["Ingredients","Which herb is traditionally used in pesto alla genovese?","Basil",["Mint","Dill","Coriander"],"Fresh basil gives classic Genoese pesto its signature flavour."],
  ["Ingredients","Which grain is used to make traditional risotto?","Rice",["Barley","Wheat","Millet"],"Risotto traditionally uses starchy rice varieties such as Arborio."],
  ["Ingredients","What is the main ingredient in hummus?","Chickpeas",["Lentils","Peas","Potatoes"],"Chickpeas are blended with tahini, lemon and other seasonings."],
  ["Ingredients","Which spice provides a golden colour to many Indian dishes?","Turmeric",["Cardamom","Clove","Black pepper"],"Turmeric contains the yellow pigment curcumin."],
  ["Ingredients","Which ingredient is made from fermented soybeans?","Miso",["Polenta","Couscous","Tahini"],"Miso is a Japanese fermented paste commonly made from soybeans."],
  ["World cuisine","Which country is associated with paella?","Spain",["Greece","Japan","Mexico"],"Paella originates in Valencia, Spain."],
  ["World cuisine","Kimchi is most closely associated with which cuisine?","Korean",["Italian","French","Greek"],"Kimchi is a traditional Korean fermented vegetable dish."],
  ["World cuisine","Which cuisine is associated with tacos?","Mexican",["Thai","British","Indian"],"Tacos are a traditional Mexican dish."],
  ["World cuisine","Ratatouille originates from which country?","France",["India","Portugal","Canada"],"Ratatouille is a vegetable dish associated with Provence."],
  ["World cuisine","Which country is known for the dish dosai or dosa?","India",["Italy","Brazil","Egypt"],"Dosa is particularly associated with South Indian cuisine."],
  ["Techniques","What does simmering describe?","Gentle bubbling below a full boil",["Cooking without heat","Rapid deep frying","Freezing food"],"Simmering uses gentle heat with small bubbles."],
  ["Techniques","What is the purpose of kneading bread dough?","Develop gluten structure",["Remove all moisture","Freeze the yeast","Sweeten the flour"],"Kneading helps develop an elastic gluten network."],
  ["Techniques","What does blanching vegetables usually involve?","Brief boiling followed by cooling",["Slow roasting overnight","Grinding into powder","Cooking only in oil"],"Blanching briefly cooks food and cooling slows further cooking."],
  ["Techniques","Which method cooks food using water vapour?","Steaming",["Grilling","Baking","Searing"],"Steaming transfers heat through hot water vapour."],
  ["Techniques","What does a julienne cut produce?","Thin matchstick-shaped pieces",["Large cubes","Circular slices only","A smooth purée"],"Julienne is a thin, elongated vegetable cut."]
];
function historyMarkup(items){return items.length?items.map(a=>`<div class="history-row"><div><strong>${esc(a.topic)}</strong><br><small>${esc(dateLabel(a.date))}</small></div><strong>${quizPercent(a)}%</strong></div>`).join(""):"<p>No completed attempts yet.</p>";}
function quiz(){
  let items=[],idx=0,score=0,answered=false,timer,deadline,topic="All";
  function updateHistory(){$("#quiz-best").textContent=bestScore()+"%";$("#quiz-history").innerHTML=historyMarkup(read(KEYS.history).slice(0,5));}
  function stop(){clearInterval(timer);}
  function tick(){const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));$("#timer").textContent=`${left}s remaining`;if(left===0)answer(null);}
  function show(){
    answered=false;const [,q,correct,wrong]=items[idx];
    $("#question-number").textContent=`Question ${idx+1} of ${items.length}`;$("#live-score").textContent=`Score: ${score}`;
    $("#quiz-progress").style.width=`${(idx+1)/items.length*100}%`;$("#question").textContent=q;
    $("#answers").replaceChildren(...shuffle([correct,...wrong]).map(value=>{const b=document.createElement("button");b.className="answer";b.textContent=value;b.onclick=()=>answer(value);return b;}));
    status($("#feedback"),"");$("#next-question").disabled=true;$("#next-question").textContent=idx===items.length-1?"See results →":"Next question →";
    deadline=Date.now()+20000;stop();tick();timer=setInterval(tick,200);$("#question").focus();
  }
  function answer(value){
    if(answered)return;
    if(value!==null&&Date.now()>=deadline)value=null;
    answered=true;stop();const correct=items[idx][2], explanation=items[idx][4];
    if(value===correct)score++;
    $$(".answer").forEach(b=>{b.disabled=true;if(b.textContent===correct)b.classList.add("correct");else if(b.textContent===value)b.classList.add("wrong");});
    status($("#feedback"),(value===null?"Time is up. ":value===correct?"Correct! ":"Not quite. ")+explanation,value===correct?"success":"");
    $("#live-score").textContent=`Score: ${score}`;$("#next-question").disabled=false;
  }
  function finish(){
    stop();$("#quiz-play").hidden=true;$("#quiz-end").hidden=false;
    const result={date:new Date().toISOString(),topic,score,total:items.length};
    const stored=save(KEYS.history,[result,...read(KEYS.history)].slice(0,100));
    $("#final-score").textContent=`${score} / ${items.length} correct`;
    $("#final-message").textContent=`Your score is ${quizPercent(result)}%. ${stored?"Your result is saved in your learning history.":"Your score could not be saved."}`;
    updateHistory();
  }
  $("#start-quiz").onclick=()=>{topic=$("#topic").value;items=shuffle(questions.filter(q=>topic==="All"||q[0]===topic)).slice(0,5);idx=0;score=0;$("#quiz-start").hidden=true;$("#quiz-end").hidden=true;$("#quiz-play").hidden=false;show();};
  $("#next-question").onclick=()=>{if(!answered)return;idx++;if(idx>=items.length)finish();else show();};
  $("#retry").onclick=()=>{$("#quiz-end").hidden=true;$("#quiz-start").hidden=false;};
  window.addEventListener("pagehide",stop);updateHistory();
}
function bar(label,value,max=100,suffix=""){const width=max?Math.min(100,Math.max(0,value/max*100)):0;return `<div><div class="bar-label"><span>${esc(label)}</span><strong>${esc(value)}${suffix}</strong></div><div class="bar-track"><div style="width:${width}%"></div></div></div>`;}
function dashboard(){
  const saved=read(KEYS.saved), views=read(KEYS.views), plans=read(KEYS.plans), history=read(KEYS.history);
  $("#dashboard-date").textContent=new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
  $("#metric-saved").textContent=saved.length;$("#metric-views").textContent=views.length;$("#metric-plans").textContent=plans.length;$("#metric-best").textContent=bestScore()+"%";
  const average=history.length?Math.round(history.reduce((sum,a)=>sum+quizPercent(a),0)/history.length):0;
  $("#average-score").textContent=average+"%";$("#score-ring").style.setProperty("--pct",average+"%");
  $("#attempt-summary").textContent=`${history.length} completed quiz attempt${history.length===1?"":"s"}.`;
  $("#score-bars").innerHTML=history.length?history.slice(0,5).map((a,i)=>bar(`Attempt ${history.length-i}`,quizPercent(a),100,"%")).join(""):"<p>Take your first quiz to see analytics.</p>";
  const cats=new Map();saved.forEach(m=>{const key=m.strCategory||"Uncategorised";cats.set(key,(cats.get(key)||0)+1);});
  $("#category-bars").innerHTML=cats.size?[...cats.entries()].sort((a,b)=>b[1]-a[1]).map(([label,n])=>bar(label,n,saved.length)).join(""):"<p>Save recipes to build your taste profile.</p>";
  $("#recent").innerHTML=views.length?views.slice(0,6).map(v=>`<div class="history-row"><span>${esc(v.name)}</span><button class="btn secondary" data-view="${esc(v.id)}">Open</button></div>`).join(""):"<p>Explore a recipe to start your activity history.</p>";
  $("#export").onclick=()=>{const data={exportedAt:new Date().toISOString(),saved:read(KEYS.saved),plans:read(KEYS.plans),quizHistory:read(KEYS.history),viewed:read(KEYS.views)};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="savora-data.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("Your culinary data was exported.");};
}
document.addEventListener("DOMContentLoaded",()=>{
  layout();sharedEvents();
  const init={home,explore,collection,planner,quiz,dashboard}[document.body.dataset.page];if(init)init();
});
