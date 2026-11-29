const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });

const enc = new TextEncoder();
const b64u = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));

async function passwordHash(password, saltHex) {
  const salt = saltHex ? Uint8Array.from(saltHex.match(/.{1,2}/g).map(x => parseInt(x,16))) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({name:"PBKDF2", salt, iterations:210000, hash:"SHA-256"}, key, 256);
  return { salt: [...salt].map(x=>x.toString(16).padStart(2,"0")).join(""), hash: b64u(bits) };
}
async function sign(payload, secret) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), {name:"HMAC", hash:"SHA-256"}, false, ["sign"]);
  const body = b64u(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(body));
  return body + "." + b64u(sig);
}
async function verify(token, secret) {
  try {
    const [body, sig] = token.split(".");
    const key = await crypto.subtle.importKey("raw", enc.encode(secret), {name:"HMAC", hash:"SHA-256"}, false, ["verify"]);
    const ok = await crypto.subtle.verify("HMAC", key, fromB64u(sig), enc.encode(body));
    if (!ok) return null;
    const p = JSON.parse(new TextDecoder().decode(fromB64u(body)));
    return p.exp > Date.now() ? p : null;
  } catch { return null; }
}
function cookieValue(request, name) {
  const c = request.headers.get("Cookie") || "";
  const item = c.split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="));
  return item ? item.slice(name.length+1) : "";
}
async function currentUser(request, env) {
  const token = cookieValue(request, "betal_session");
  if (!token || !env.SESSION_SECRET) return null;
  const p = await verify(token, env.SESSION_SECRET);
  if (!p) return null;
  return await env.DB.prepare("SELECT id,email,role FROM users WHERE id=?").bind(p.uid).first();
}
async function audit(env, actor, action, details = "") {
  await env.DB.prepare("INSERT INTO audit_logs(actor_email,action,details) VALUES(?,?,?)")
    .bind(actor || "system", action, details).run();
}
function corsHeaders() {
  return { "access-control-allow-origin": "*", "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type" };
}
async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (request.method === "OPTIONS") return new Response(null, {headers:corsHeaders()});
  if (path === "/api/health" && request.method === "GET") return json({ok:true, app:"BET.AL", mode:"DEMO", wageringEnabled:false});
  if (path === "/api/events" && request.method === "GET") {
    const {results=[]} = await env.DB.prepare("SELECT id,sport,league,home,away,starts_at,status,is_demo FROM events ORDER BY starts_at LIMIT 100").all();
    return json({events:results, mode:"DEMO"});
  }
  if (path === "/api/register" && request.method === "POST") {
    const body = await request.json().catch(()=>({}));
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12) return json({error:"Vendos email të vlefshëm dhe fjalëkalim me të paktën 12 karaktere."},400);
    const existing = await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
    if (existing) return json({error:"Ky email ekziston."},409);
    const p = await passwordHash(password);
    const result = await env.DB.prepare("INSERT INTO users(email,password_hash,role) VALUES(?,?,'user')").bind(email, p.salt+":"+p.hash).run();
    await audit(env,email,"register");
    return json({ok:true,id:result.meta.last_row_id},201);
  }
  if (path === "/api/login" && request.method === "POST") {
    const body = await request.json().catch(()=>({}));
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const user = await env.DB.prepare("SELECT * FROM users WHERE email=?").bind(email).first();
    if (!user || !user.password_hash.includes(":")) return json({error:"Email ose fjalëkalim i pasaktë."},401);
    const [salt, expected] = user.password_hash.split(":");
    const actual = await passwordHash(password,salt);
    if (actual.hash !== expected) return json({error:"Email ose fjalëkalim i pasaktë."},401);
    const token = await sign({uid:user.id,exp:Date.now()+7*24*60*60*1000},env.SESSION_SECRET);
    await audit(env,email,"login");
    return new Response(JSON.stringify({ok:true,user:{email:user.email,role:user.role}}),{headers:{
      "content-type":"application/json",
      "set-cookie":`betal_session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`,
      "cache-control":"no-store"
    }});
  }
  if (path === "/api/logout" && request.method === "POST") {
    return new Response(JSON.stringify({ok:true}),{headers:{"content-type":"application/json","set-cookie":"betal_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0"}});
  }
  if (path === "/api/me" && request.method === "GET") {
    const user = await currentUser(request,env);
    return user ? json({user}) : json({user:null},401);
  }
  if (path.startsWith("/api/admin/")) {
    const user = await currentUser(request,env);
    if (!user || user.role !== "admin") return json({error:"Nuk ke autorizim."},403);
    if (path === "/api/admin/summary" && request.method === "GET") {
      const users = await env.DB.prepare("SELECT COUNT(*) AS count FROM users").first();
      const events = await env.DB.prepare("SELECT COUNT(*) AS count FROM events").first();
      const logs = await env.DB.prepare("SELECT id,actor_email,action,details,created_at FROM audit_logs ORDER BY id DESC LIMIT 20").all();
      return json({users:users.count,events:events.count,logs:logs.results});
    }
    if (path === "/api/admin/events" && request.method === "POST") {
      const b = await request.json().catch(()=>({}));
      const fields = [b.sport,b.league,b.home,b.away,b.starts_at].map(x=>String(x||"").trim());
      if (fields.some(x=>!x)) return json({error:"Plotëso të gjitha fushat."},400);
      await env.DB.prepare("INSERT INTO events(sport,league,home,away,starts_at,status,is_demo) VALUES(?,?,?,?,?,'scheduled',1)").bind(...fields).run();
      await audit(env,user.email,"create_demo_event",fields.join(" vs "));
      return json({ok:true},201);
    }
    return json({error:"Nuk u gjet."},404);
  }
  if (path === "/api/bets" || path.startsWith("/api/payments")) {
    return json({error:"Funksioni është i çaktivizuar. Vetëm demo; nuk pranohen baste apo pagesa reale."},403);
  }
  return json({error:"Nuk u gjet."},404);
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try { return await handleApi(request,env); }
      catch (e) { return json({error:"Gabim serveri.",detail: env.ENVIRONMENT === "development" ? String(e) : undefined},500); }
    }
    return env.ASSETS.fetch(request);
  }
};
