require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("./db");
(async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 14) {
    console.error("Vendos ADMIN_EMAIL dhe ADMIN_PASSWORD me të paktën 14 karaktere në .env.");
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 12);
  db.prepare(`INSERT INTO users(email,password_hash,role) VALUES(?,?, 'admin')
    ON CONFLICT(email) DO UPDATE SET password_hash=excluded.password_hash, role='admin'`)
    .run(email.toLowerCase(), hash);
  console.log("Administratori u krijua/përditësua:", email);
  process.exit(0);
})();
