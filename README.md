# BET.AL — Cloudflare Workers + D1 (DEMO)

Ky projekt është një demonstrim PWA. Eventet janë fiktive. Nuk përpunon baste, depozita, tërheqje apo pagesa reale.

## 1. Krijo D1
Në Cloudflare Dashboard → Workers & Pages → D1 SQL Database → Create database.
Emri: `bet-al-db`.

Kopjo Database ID te `wrangler.toml`, duke zëvendësuar `PASTE_YOUR_D1_DATABASE_ID_HERE`.

## 2. Vendos secrets
Nga terminali me Wrangler:
```bash
npm install
npx wrangler secret put SESSION_SECRET
```
Vendos një sekret të gjatë e të rastësishëm (minimumi 32 karaktere).

## 3. Migrimi dhe deploy
```bash
npx wrangler d1 migrations apply bet-al-db --remote
npm run deploy
```

Mund të përdorësh edhe Cloudflare Git integration: Workers & Pages → Create → Connect to Git → zgjidh repository. Build command: `npm install`; Deploy command: `npx wrangler deploy`.

## 4. Krijo admin-in e parë
Pasi të jetë deploy dhe migrimi të ketë përfunduar, ekzekuto një herë:
```bash
npx wrangler d1 execute bet-al-db --remote --command="INSERT INTO users(email,password_hash,role) VALUES('admin@example.com','SALT_HEX:PBKDF2_HASH','admin')"
```
Për të krijuar hash-in, përdor këtë komandë lokale Node.js (zëvendëso email dhe fjalëkalimin; ruaje fjalëkalimin privat):
```bash
node -e "const c=require('crypto');const s=c.randomBytes(16);const h=c.pbkdf2Sync('VENDOS_FJALEKALIMIN_12+',''+s,210000,32,'sha256');console.log(s.toString('hex')+':'+h.toString('base64url'))"
```
Fut vlerën e printuar në komandën SQL, duke e vendosur si tekst të plotë te `password_hash`. Pastaj hyr nga faqja me atë email/fjalëkalim. Mos e publiko hash-in ose fjalëkalimin.

## API
- `GET /api/health`
- `GET /api/events`
- `POST /api/register` — email + password (minimum 12 karaktere)
- `POST /api/login`
- `POST /api/logout`
- `GET /api/me`
- `GET /api/admin/summary` — admin only
- `POST /api/admin/events` — admin only, shton event demo

## iPhone PWA
Hape URL-në HTTPS në Safari → Share → Add to Home Screen.

## Siguria dhe kufizimet
- Endpoint-et `/api/bets` dhe `/api/payments/*` kthejnë 403.
- Nuk ka kuota, koeficientë realë, pagesa apo bast real.
- Para çdo përdorimi komercial, kërkohen autorizime ligjore, operator i licencuar, audit sigurie dhe integrim zyrtar i ofruesit.
