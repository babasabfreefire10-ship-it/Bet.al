require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const db = require("./db");
const {requireAuth,requireAdmin} = require("./auth");
const {getEvents} = require("./provider");

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET duhet të ketë të paktën 32 karaktere.");
}
const app = express();
app.use(helmet({contentSecurityPolicy:false}));
app.use(cors({origin:false}));
app.use(express.json({limit:"20kb"}));
app.use(rateLimit({windowMs:15*60*1000,limit:250,standardHeaders:true,legacyHeaders:false}));
app.use(express.static(path.join(__dirname,"..","public")));

const loginLimit = rateLimit({windowMs:15*60*1000,limit:8,message:{error:"Shumë tentativa. Provo më vonë."}});
app.get("/api/health",(req,res)=>res.json({ok:true,mode:"demo",realMoneyWagering:false}));
app.get("/api/events",async(req,res)=>{
  try { res.json({mode:"demo",events:await getEvents()}); }
  catch(e){res.status(503).json({error:"Furnizuesi sportiv nuk është konfiguruar."});}
});
app.post("/api/auth/login",loginLimit,async(req,res)=>{
  const email=String(req.body.email||"").trim().toLowerCase();
  const password=String(req.body.password||"");
  const user=db.prepare("SELECT * FROM users WHERE email=?").get(email);
  if(!user || user.status!=="active" || !(await bcrypt.compare(password,user.password_hash)))
    return res.status(401).json({error:"Email ose fjalëkalim i pasaktë."});
  const token=jwt.sign({sub:user.id},process.env.JWT_SECRET,{expiresIn:"2h"});
  db.prepare("INSERT INTO audit_logs(actor_user_id,action,details) VALUES(?,?,?)").run(user.id,"login","Successful login");
  res.json({token,user:{id:user.id,email:user.email,role:user.role}});
});
app.get("/api/me",requireAuth,(req,res)=>res.json({user:req.user}));
app.get("/api/admin/summary",requireAuth,requireAdmin,(req,res)=>{
  const users=db.prepare("SELECT COUNT(*) n FROM users").get().n;
  const active=db.prepare("SELECT COUNT(*) n FROM users WHERE status='active'").get().n;
  const logs=db.prepare("SELECT id,action,details,created_at FROM audit_logs ORDER BY id DESC LIMIT 20").all();
  res.json({users,active,logs,mode:"demo",realMoneyWagering:false});
});
app.get("/api/admin/users",requireAuth,requireAdmin,(req,res)=>{
  res.json(db.prepare("SELECT id,email,role,status,created_at FROM users ORDER BY id DESC LIMIT 200").all());
});
app.patch("/api/admin/users/:id/status",requireAuth,requireAdmin,(req,res)=>{
  const status=req.body.status;
  if(!["active","suspended"].includes(status)) return res.status(400).json({error:"Status i pavlefshëm."});
  const result=db.prepare("UPDATE users SET status=? WHERE id=? AND role!='admin'").run(status,req.params.id);
  if(!result.changes) return res.status(404).json({error:"Përdoruesi nuk u gjet ose është admin."});
  db.prepare("INSERT INTO audit_logs(actor_user_id,action,details) VALUES(?,?,?)").run(req.user.id,"user_status",`${req.params.id}:${status}`);
  res.json({ok:true});
});
app.post("/api/wagers",(req,res)=>res.status(403).json({
  error:"Bastet me para reale janë të çaktivizuara. Kërkohet operator i licencuar, kontratë dhe miratim ligjor."
}));
app.get("/api/operator/status",(req,res)=>res.json({
  configured:Boolean(process.env.LICENSED_OPERATOR_BASE_URL && process.env.LICENSED_OPERATOR_API_KEY),
  wageringEnabled:false,
  message:"Integrimi i operatorit nuk është aktivizuar."
}));
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"..","public","index.html")));
const port=Number(process.env.PORT||3000);
app.listen(port,()=>console.log(`BET.AL demo running at http://localhost:${port}`));
