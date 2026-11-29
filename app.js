const $ = s => document.querySelector(s);
async function api(path, options={}) {
  const r = await fetch(path,{...options,headers:{"content-type":"application/json",...(options.headers||{})},credentials:"same-origin"});
  const data = await r.json().catch(()=>({}));
  if(!r.ok) throw new Error(data.error || "Gabim");
  return data;
}
function renderEvents(events){
  const root=$("#events");
  if(!events.length){root.innerHTML="<p>Nuk ka ndeshje demo.</p>";return;}
  root.innerHTML=events.map(e=>`<article class="event"><div class="league">${e.sport} · ${e.league} · DEMO</div><div class="teams"><span>${escapeHtml(e.home)}</span><span class="vs">VS</span><span>${escapeHtml(e.away)}</span></div><div class="date">${new Date(e.starts_at).toLocaleString("sq-AL",{dateStyle:"medium",timeStyle:"short"})}</div></article>`).join("");
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function refresh(){try{const d=await api("/api/events");renderEvents(d.events);}catch{$("#events").textContent="Nuk u ngarkuan ndeshjet.";}}
async function checkUser(){try{const d=await api("/api/me");$("#account").classList.remove("hidden");$("#accountText").textContent=`${d.user.email} · ${d.user.role}`;$("#loginOpen").textContent="Llogaria";}catch{}}
$("#loginOpen").onclick=()=>$("#loginDialog").showModal();
$("#closeDialog").onclick=()=>$("#loginDialog").close();
$("#loginForm").onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);$("#loginMessage").textContent="";try{await api("/api/login",{method:"POST",body:JSON.stringify({email:f.get("email"),password:f.get("password")})});$("#loginDialog").close();await checkUser();}catch(err){$("#loginMessage").textContent=err.message;}};
$("#logout").onclick=async()=>{await api("/api/logout",{method:"POST"});$("#account").classList.add("hidden");$("#loginOpen").textContent="Hyr";};
refresh();checkUser();
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("/service-worker.js").catch(()=>{}));
