const jwt = require("jsonwebtoken");
const db = require("./db");

function requireAuth(req, res, next) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ error: "Duhet të identifikohesh." });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = db.prepare("SELECT id,email,role,status FROM users WHERE id=?").get(payload.sub);
    if (!user || user.status !== "active") return res.status(401).json({error:"Llogaria nuk është aktive."});
    req.user = user;
    next();
  } catch {
    return res.status(401).json({error:"Sesioni ka skaduar."});
  }
}
function requireAdmin(req,res,next) {
  if (!req.user || req.user.role !== "admin") return res.status(403).json({error:"Vetëm administratori."});
  next();
}
module.exports = {requireAuth, requireAdmin};
