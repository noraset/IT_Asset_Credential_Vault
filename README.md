# IT Asset & Credential Vault

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma)
![License](https://img.shields.io/badge/license-MIT-green)

ระบบกลางสำหรับรวบรวมและจัดการข้อมูลระบบ IT ขององค์กร — System, Environment, Component/Endpoint, Server, IP, Domain และ Credential พร้อมการเข้ารหัส AES-256 และ Audit Log ทุกการกระทำ

---

## ตัวอย่างการใช้งาน (Screenshots)

### หน้า Login
![Login](docs/screenshots/01-login.png)

### Dashboard — ภาพรวมระบบทั้งหมด
![Dashboard](docs/screenshots/02-dashboard.png)

### Credential Vault — รายการ credential เข้ารหัส AES-256
![Credential Vault](docs/screenshots/03-credentials.png)

### Reveal Password — แสดงรหัสผ่าน 30 วินาที พร้อม Audit Log อัตโนมัติ
![Reveal Password](docs/screenshots/04-reveal-password.png)

### Audit Log — บันทึกทุก action พร้อม IP และ timestamp
![Audit Log](docs/screenshots/05-audit-log.png)

### System Registry — จัดการระบบ, Environment และ Component/Endpoint
![Systems](docs/screenshots/06-systems.png)

---

## ปัญหาที่แก้ได้ (Problem Statement)

ทีม IT ส่วนใหญ่เก็บ Credential ไว้ใน **Google Sheet, Notepad หรือความจำ** ซึ่งมีความเสี่ยงสูง:

| ปัญหาเดิม | ผลกระทบ |
|---|---|
| Password เก็บแบบ plain text | ถ้า file หลุด ข้อมูลทั้งหมดรั่วทันที |
| ไม่มี Access Control | ทุกคนเห็น PROD password เหมือนกัน |
| ไม่มี Audit Trail | ไม่รู้ว่าใครดู / copy password ไปเมื่อไหร่ |
| ข้อมูลกระจาย หลายที่ | หา URL, IP, DB connection string ไม่เจอตอนเร่งด่วน |
| ไม่มี Expiry Tracking | credential หมดอายุแล้วยังใช้อยู่ ไม่รู้ตัว |

**IT Asset & Credential Vault** แก้ปัญหาเหล่านี้ด้วยระบบเดียว:

- 🔐 **AES-256 encryption** — password เข้ารหัสทุกตัวก่อนบันทึก DB ไม่มี plain text
- 👥 **RBAC 8 roles / 22 permissions** — Viewer ไม่เห็น password, PROD ต้องการสิทธิ์พิเศษ
- 📋 **Audit Log ทุก action** — Reveal, Copy, Login, Export บันทึกพร้อม IP
- 🧩 **Component/Endpoint Registry** — 1 Environment มีหลาย URL / Domain / IP ได้โดยไม่ต้องสร้าง Environment ซ้ำ
- 🔍 **Global Search** — ค้นหา URL, IP, Component, Credential ข้ามระบบด้วย ⌘K
- ⏰ **Expiry Tracking** — แจ้งเตือน credential ที่ใกล้หมดอายุบน Dashboard

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend / Backend | Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 |
| Database | PostgreSQL 16 |
| ORM | Prisma 7 + `@prisma/adapter-pg` |
| Authentication | NextAuth v5 (Credentials provider, JWT sessions) |
| Encryption | AES-256 via `crypto-js` (CBC mode, random IV) |
| Password Hashing | bcryptjs (cost factor 12) |
| Validation | Zod |
| Testing | Vitest |
| Deploy | Docker + Nginx (standalone output) |

---

## Quick Start

### วิธีที่ 1 — Docker Compose (แนะนำ)

ใช้สำหรับ production-like environment หรือทดสอบแบบครบระบบ

```bash
# 1. Clone repo
git clone https://github.com/<your-username>/it-asset-credential-vault.git
cd it-asset-credential-vault

# 2. สร้าง .env จาก template
cp .env.example .env
# แก้ AUTH_SECRET และ ENCRYPTION_KEY ก่อนรัน

# 3. รัน stack ทั้งหมด (PostgreSQL + Next.js + Nginx)
docker compose up -d --build

# 4. Load .env values for host-side Prisma commands
set -a; source .env; set +a

# 5. Apply database migrations จาก host ไปยัง PostgreSQL ใน Docker
DATABASE_URL="postgresql://${POSTGRES_USER:-vault_user}:${POSTGRES_PASSWORD:-vault_pass}@localhost:${POSTGRES_PORT:-5432}/${POSTGRES_DB:-vault_db}?schema=public" \
  npx prisma migrate deploy

# 6. Seed ข้อมูลเริ่มต้น (roles, permissions, superadmin)
DATABASE_URL="postgresql://${POSTGRES_USER:-vault_user}:${POSTGRES_PASSWORD:-vault_pass}@localhost:${POSTGRES_PORT:-5432}/${POSTGRES_DB:-vault_db}?schema=public" \
  npx prisma db seed

```

เปิด [http://localhost](http://localhost) — login ด้วย `superadmin` / `Admin@1234`

---

### วิธีที่ 2 — Local Development

ใช้สำหรับพัฒนา ต้องมี PostgreSQL รันอยู่แล้ว

```bash
# 1. ติดตั้ง dependencies
npm install

# 2. ตั้งค่า environment
cp .env.example .env
# แก้ DATABASE_URL, AUTH_SECRET, ENCRYPTION_KEY

# 3. Apply database migrations
npx prisma migrate deploy

# 4. Seed ข้อมูลเริ่มต้น
npx prisma db seed

# (optional) Seed ข้อมูล mock สำหรับทดสอบ
npx ts-node --project tsconfig.seed.json prisma/seed-mock.ts

# 5. รัน dev server
npm run dev
```

เปิด [http://localhost:3000](http://localhost:3000) — login ด้วย `superadmin` / `Admin@1234`

---

## Environment Variables

| Variable | Required | Description | Example |
|---|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL connection string | `postgresql://user:pass@localhost:5432/vault_db` |
| `AUTH_SECRET` | ✅ | Secret สำหรับ NextAuth JWT (≥32 chars) | `openssl rand -base64 32` |
| `AUTH_URL` | ✅ | URL ของแอป | `http://localhost:3000` |
| `ENCRYPTION_KEY` | ✅ | Key สำหรับ AES-256 (≥32 chars) | `openssl rand -hex 32` |
| `SESSION_TIMEOUT_SECONDS` | ❌ | ระยะเวลา session หมดอายุ | `3600` (default) |
| `TZ` | ❌ | Timezone | `Asia/Bangkok` |
| `POSTGRES_DB` | Docker only | ชื่อ database | `vault_db` |
| `POSTGRES_USER` | Docker only | Database user | `vault_user` |
| `POSTGRES_PASSWORD` | Docker only | Database password | `vault_pass` |

> ⚠️ อย่า commit ไฟล์ `.env` ขึ้น Git — ดู `.gitignore`

---

## Features

### System, Environment & Component Registry
- จัดการระบบ (System) และ Environment ได้หลายรายการต่อ 1 ระบบ (DEV / SIT / UAT / Pre-Prod / PROD)
- Environment ไม่ซ้ำภายใต้ระบบเดียวกันด้วย unique constraint `system_id + environment_name`
- Environment เก็บเฉพาะ summary: Environment, Status, Remark
- Component/Endpoint เก็บ URL, Domain, Public IP, Local IP, Port, Server Name, Server Type
- 1 Environment มีหลาย Component ได้ เช่น Frontend Web, API Service, Gateway, Backoffice, Demo Web, Database, Redis, Queue, SFTP
- Filter ตาม status + อัปเดตใน 7 / 30 วัน
- Soft Delete — ข้อมูลไม่ถูกลบจริง

### Credential Vault
- เก็บ Password / Secret เข้ารหัส AES-256 (CBC + random IV) ก่อนบันทึก Database
- รองรับ 10 ประเภท: Test User, API Key, DB User, SSH, SFTP, Token, Service Account, OAuth, Certificate, Other
- Credential เลือกตามลำดับ System -> Environment -> Component/Endpoint
- Component/Endpoint เป็น optional ถ้าเป็น credential ระดับ Environment จะแสดงเป็น `Environment Level`
- **Reveal Password** — แสดงรหัสผ่าน 30 วินาทีแล้วซ่อนอัตโนมัติ
- **Copy Password / Username** พร้อม Audit Log ทุกครั้ง
- Rate Limit: 10 reveal / 15 นาที ต่อ user
- PROD Credential ต้องการ permission `credential.reveal.prod` แยกต่างหาก

### Role-Based Access Control
- 8 Roles: Super Admin, Admin, Tech Lead, Developer, QA, Infra, Viewer, Auditor
- 22 Permissions ครอบคลุม system, environment, credential, audit, user, role, export
- Permission matrix แสดงบน `/roles`

### Audit Log
- Action Types ครอบคลุม Login, Logout, Create/Update/Disable System/Environment/Component/Credential, Reveal/Copy Password, Export, Change Permission
- เก็บ `beforeData` / `afterData` (passwords redacted) + IP Address + Timestamp
- Filter ตาม user, action, system, ช่วงวันที่
- Reveal/Copy Password บันทึก `systemId`, `environmentId`, `componentId` และ `credentialId`

### Dashboard
- จำนวนระบบ, Environment, Credential, Credential ใกล้หมดอายุ
- System Status Breakdown (bar)
- Top Tech Owners
- My Responsible Systems
- Recent Reveal log (Auditor-gated)

### Search & Export
- Global Search (`/search`) ค้นหาข้ามทุก entity — เปิดด้วย `⌘K`
- Export Systems, Environments + Components, Credentials เป็น CSV (password ไม่ถูก export เด็ดขาด)

---

## Data Model

```text
System
└── Environment (unique per system + environment name)
    └── Component / Endpoint (optional many)
        └── Credential (optional component_id)
```

### System
- `systemName`, `systemCode`, owner/status fields, links, remark

### Environment
- `systemId`
- `environmentName`: `DEV`, `SIT`, `UAT`, `PRE_PROD`, `PROD`
- `status`, `remark`
- Unique: `systemId + environmentName`

### Component / Endpoint
- `environmentId`, `systemId`
- `componentName`
- `componentType`: `FRONTEND_WEB`, `API_SERVICE`, `GATEWAY`, `BACKOFFICE`, `DEMO_WEB`, `ADMIN_PORTAL`, `MOBILE_API`, `PARTNER_API`, `INTERNAL_SERVICE`, `BATCH_SERVICE`, `DATABASE`, `REDIS`, `QUEUE`, `SFTP`, `FILE_STORAGE`, `OTHER`
- Optional endpoint fields: `url`, `domain`, `publicIp`, `localIp`, `port`, `serverName`, `serverType`, `remark`
- Unique: `environmentId + domain`

### Credential
- Required: `systemId`, `environmentId`, `credentialType`, `credentialName`, `username`, encrypted password, owner, status
- Optional: `componentId`, `role`, `purpose`, `expireDate`, `remark`
- ถ้า `componentId = null` ระบบจะแสดงเป็น `Environment Level`

---

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Development server (hot reload) |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm test` | Unit tests (Vitest) |
| `npm run test:coverage` | Tests + coverage report |

---

## Unit Tests

```bash
npm test
```

| Test File | Coverage |
|---|---|
| `permissions.test.ts` | `hasPermission`, `hasAnyPermission`, PROD restriction |
| `encryption.test.ts` | AES-256 round-trip, random IV, special chars, tamper detection |
| `rate-limit.test.ts` | window limit, block, reset, key isolation |

---

## Project Structure

```
src/
├── app/
│   ├── (auth)/login/          # Login page
│   ├── (dashboard)/           # Protected pages
│   │   ├── dashboard/
│   │   ├── systems/
│   │   ├── credentials/
│   │   ├── infra/
│   │   ├── audit-logs/
│   │   ├── users/
│   │   ├── roles/
│   │   ├── search/
│   │   └── profile/
│   └── api/                   # API routes
├── components/
│   ├── layout/                # Sidebar, Topbar, SessionGuard
│   ├── systems/
│   ├── environments/
│   └── credentials/
├── config/
│   └── nav.ts                 # Navigation menu config
└── lib/
    ├── prisma.ts              # Prisma singleton (server-only)
    ├── permissions.ts         # RBAC constants + helpers
    ├── encryption.ts          # AES-256 CBC encrypt/decrypt (server-only)
    ├── audit.ts               # writeAuditLog() (server-only)
    └── rate-limit.ts          # In-memory sliding window rate limiter
```

---

## API Endpoints

| Method | Path | Permission |
|---|---|---|
| GET/POST | `/api/systems` | `system.view` / `system.create` |
| GET/PUT/DELETE | `/api/systems/:id` | `system.view` / `system.edit` / `system.delete` |
| GET/POST | `/api/systems/:id/environments` | `environment.view` / `environment.create` |
| PUT/DELETE | `/api/environments/:id` | `environment.edit` / `environment.disable` |
| GET/POST | `/api/environments/:id/components` | `environment.view` / `environment.edit` |
| PUT/DELETE | `/api/components/:id` | `environment.edit` |
| GET/POST | `/api/credentials` | `credential.view` / `credential.create` |
| GET/PUT/DELETE | `/api/credentials/:id` | — |
| POST | `/api/credentials/:id/reveal` | `credential.reveal` |
| POST | `/api/credentials/:id/copy-log` | `credential.copy` |
| GET | `/api/audit-logs` | `audit.view` |
| GET/POST | `/api/users` | `user.manage` |
| PUT/DELETE | `/api/users/:id` | `user.manage` |
| GET | `/api/roles` | authenticated |
| GET/PUT | `/api/profile` | authenticated (self) |
| GET | `/api/export/systems` | `export.system` |
| GET | `/api/export/environments` | `export.system` |
| GET | `/api/export/credentials` | `export.credential` |
| DELETE | `/api/admin/rate-limit` | `user.manage` |

---

## Security Notes

- รหัสผ่านทั้งหมดเข้ารหัส AES-256-CBC + random IV ก่อนเก็บใน Database — ไม่มี plain text
- Password ไม่ถูก export ออกในทุกกรณี
- ทุกครั้งที่ Reveal / Copy Password ถูกบันทึกใน Audit Log พร้อม IP Address
- Create / Update / Disable Component ถูกบันทึกใน Audit Log
- PROD Credential ต้องการ permission `credential.reveal.prod` แยกต่างหาก
- Rate Limit 10 reveal / 15 นาที ต่อ user (server-side in-memory)
- HTTP Security Headers: CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy
- `server-only` guard บน lib ทุกตัวที่มีข้อมูล sensitive
- Session expiry warning 5 นาทีล่วงหน้า + auto-redirect
- Zod input validation ทุก API endpoint

---

## Lesson Learned

สิ่งที่ได้เรียนรู้จากการพัฒนาโปรเจกต์นี้ด้วย Claude Code

---

### 1. Next.js 16 Breaking Changes

**`searchParams` เป็น `Promise`**
ใน Next.js 16 App Router, `searchParams` ใน Server Component ต้องใช้ `await`:
```ts
// ❌ Next.js 14 (เดิม)
export default function Page({ searchParams }: { searchParams: { q?: string } }) {
  const { q } = searchParams;
}

// ✅ Next.js 16
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
}
```

**`middleware.ts` เปลี่ยนเป็น `proxy.ts`**
Next.js 16 เปลี่ยนชื่อ convention ไฟล์ middleware ถ้าใช้ชื่อเดิมจะไม่ทำงาน

---

### 2. Prisma 7 — Adapter Pattern บังคับ

Prisma 7 ไม่รองรับ direct connection string อีกต่อไป ต้องใช้ adapter pattern:
```ts
// ❌ Prisma 5/6
const prisma = new PrismaClient({ datasources: { db: { url: process.env.DATABASE_URL } } });

// ✅ Prisma 7
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool    = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma  = new PrismaClient({ adapter });
```
ต้องใช้ทั้งใน `lib/prisma.ts` **และ** `prisma/seed.ts` — ถ้าลืม seed จะ error

---

### 3. AES-256 Encryption Format Mismatch

`crypto-js` มี 2 วิธีระบุ key ที่ให้ output **แตกต่างกันโดยสิ้นเชิง**:

| วิธี | Key Type | Output Format |
|---|---|---|
| `CryptoJS.AES.encrypt(text, "string")` | Passphrase → EVP_BytesToKey | OpenSSL format (Salted__...) |
| `CryptoJS.AES.encrypt(text, WordArray, {iv})` | Raw 256-bit key | Base64 ciphertext เท่านั้น |

seed script และ app ใช้คนละวิธี → decrypt ได้ `""` เสมอ แก้โดยกำหนด format `hex(iv):base64(cipher)` ใน `lib/encryption.ts` ให้ตรงกัน

---

### 4. Next.js Dynamic Route Slug ต้องเหมือนกัน

App Router บังคับให้ dynamic segment ในระดับเดียวกันต้องใช้ชื่อเดียวกัน:
```
❌ app/api/systems/[id]/route.ts
   app/api/systems/[systemId]/environments/route.ts  ← slug ต่างกัน → error

✅ app/api/systems/[id]/route.ts
   app/api/systems/[id]/environments/route.ts         ← slug เหมือนกัน
```

---

### 5. Rate Limit In-Memory vs Redis — Trade-off

ระบบนี้ใช้ `Map<string, {timestamps: number[]}>` ใน Node.js process:

| | In-Memory (ปัจจุบัน) | Redis |
|---|---|---|
| Setup | ไม่ต้องติดตั้งอะไรเพิ่ม | ต้องมี Redis server |
| Multi-instance | ❌ แต่ละ pod มี state ของตัวเอง | ✅ shared state |
| Restart | ❌ ล้างทุก limit | ✅ persistent |
| Performance | ✅ เร็วมาก (in-process) | ✅ เร็ว (network) |

สำหรับ single-instance deployment (Docker Compose) ปัจจุบัน in-memory เพียงพอ ถ้า scale เป็น multi-pod ควรเปลี่ยนเป็น Redis

---

### 6. Claude Code Workflow ที่ได้ผล

- **Phase-based prompt** — แบ่ง task ย่อย รอ confirm ก่อนข้ามแต่ละ phase ป้องกัน over-generation
- **Error + context** — paste error message จริงพร้อมชื่อไฟล์ที่เกี่ยวข้อง ลด back-and-forth
- **Custom Skill** — เขียน `/security-scan` ไว้ใน `.claude/commands/` ทำให้รัน security analysis ซ้ำได้โดยไม่ต้อง remember prompt

---

## License

MIT
