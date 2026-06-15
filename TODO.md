# TODO: IT Asset & Credential Vault

## Project Overview

สร้างเว็บไซต์กลางสำหรับรวบรวมข้อมูลระบบทั้งหมดของบริษัท เช่น Link ระบบ, Environment, Server, IP, Domain, Public IP, Local IP, User/Password สำหรับทดสอบ, Owner, วันที่สร้าง และวันที่อัปเดตล่าสุด

ชื่อระบบ: **IT Asset & Credential Vault**

---

## Phase 1: Project Setup ✅

- [x] สร้าง repository สำหรับโปรเจกต์
- [x] กำหนดชื่อโปรเจกต์: `it-asset-credential-vault`
- [x] เลือก Tech Stack หลัก
  - [x] Frontend: Next.js 16 + TypeScript + Tailwind CSS
  - [x] Backend: Next.js API Routes
  - [x] Database: PostgreSQL 16
  - [x] Deploy: Docker + Nginx
- [x] จัดทำ `.env` สำหรับ config ระบบ
- [x] จัดทำ Dockerfile (multi-stage build)
- [x] จัดทำ docker-compose สำหรับ local development
- [x] กำหนด timezone เป็น `Asia/Bangkok`

---

## Phase 2: Authentication & Permission ✅

- [x] สร้างระบบ Login (NextAuth v5 + Credentials)
- [x] สร้างระบบ Logout
- [x] สร้างระบบจัดการ User (CRUD + activate/deactivate)
- [x] สร้างระบบ Role Permission (matrix view)
- [x] กำหนด Role เริ่มต้น (seed)

### Roles ✅

- [x] Super Admin
- [x] Admin
- [x] Tech Lead / Dev Lead
- [x] Developer
- [x] QA
- [x] Infra
- [x] Viewer
- [x] Auditor

### Permission Rules ✅

- [x] Viewer ดูข้อมูลทั่วไปได้ แต่ไม่เห็น password
- [x] QA ดู Test User ของ SIT/UAT ได้ตามสิทธิ์
- [x] Developer ดู DEV/SIT/UAT ได้ตามสิทธิ์
- [x] Infra ดู Server/IP/Domain/Access ได้
- [x] Admin เพิ่ม/แก้ไขข้อมูลได้
- [x] Super Admin จัดการทุกอย่างได้
- [x] Auditor ดู Audit Log ได้

---

## Phase 3: System Registry ✅

- [x] สร้างหน้า System List (search + filter + pagination)
- [x] สร้างหน้า Add System
- [x] สร้างหน้า Edit System
- [x] สร้างหน้า System Detail
- [x] เพิ่มระบบ Search / Filter (ค้นหาตาม ชื่อ, Code, Owner + filter สถานะ)

### System Fields ✅

- [x] System Name
- [x] System Code
- [x] Description
- [x] Business Owner
- [x] Tech Owner
- [x] Support Team
- [x] Repository Link
- [x] ClickUp Link
- [x] Document Link
- [x] Status
- [x] Remark
- [x] Created By
- [x] Created Date
- [x] Last Updated By
- [x] Last Updated Date

### System Status ✅

- [x] Active
- [x] Inactive
- [x] Deprecated

---

## Phase 4: Environment Registry ✅

- [x] สร้างส่วน Environment ภายใต้แต่ละระบบ
- [x] เพิ่ม Environment ได้หลายรายการต่อ 1 ระบบ
- [x] แก้ไข Environment ได้
- [x] ปิดใช้งาน Environment ได้ (toggle active/inactive)
- [x] แสดง Environment ในหน้า System Detail (พร้อม edit/disable button)

### Environment Types ✅

- [x] DEV
- [x] SIT
- [x] UAT
- [x] Pre-Prod
- [x] PROD

### Environment Fields ✅

- [x] System
- [x] Environment
- [x] Web URL
- [x] API URL
- [x] Admin URL
- [x] Domain
- [x] Public IP
- [x] Local IP
- [x] Server Name
- [x] Server Type
- [x] Port
- [x] Database Name
- [x] SFTP Path
- [x] Health Check URL
- [x] Status
- [x] Remark
- [x] Created By
- [x] Created Date
- [x] Last Updated By
- [x] Last Updated Date

### Server Types ✅

- [x] Web Server
- [x] App Server
- [x] API Server
- [x] DB Server
- [x] File Server
- [x] Redis
- [x] Queue
- [x] Batch Job
- [x] SFTP

---

## Phase 5: Credential Vault ✅

- [x] สร้างหน้า Credential Vault
- [x] เพิ่ม Credential ในแต่ละระบบได้
- [x] ผูก Credential กับ Environment ได้
- [x] เข้ารหัส Password / Secret ก่อนเก็บลง Database (AES-256)
- [x] แสดง password แบบซ่อนค่า default
- [x] เพิ่มปุ่ม Reveal Password (30s auto-hide)
- [x] เพิ่มปุ่ม Copy Username
- [x] เพิ่มปุ่ม Copy Password
- [x] จำกัดสิทธิ์การ Reveal Password ตาม Role
- [x] บันทึก Audit Log ทุกครั้งที่ Reveal Password
- [x] บันทึก Audit Log ทุกครั้งที่ Copy Password
- [x] รองรับ Expire Date
- [x] รองรับ Credential Status
- [x] PROD Credential ต้องการ permission พิเศษ (credential.reveal.prod)
- [x] แสดง Credentials ใน System Detail Page

### Credential Types ✅

- [x] Test User
- [x] Admin Test User
- [x] API Key
- [x] Client Secret
- [x] Database User
- [x] SFTP User
- [x] Server SSH User
- [x] Partner User
- [x] Token
- [x] Other

### Credential Fields ✅

- [x] System
- [x] Environment
- [x] Credential Type
- [x] Credential Name
- [x] Username
- [x] Password / Secret
- [x] Role
- [x] Purpose
- [x] Owner
- [x] Expire Date
- [x] Status
- [x] Remark
- [x] Created By
- [x] Created Date
- [x] Last Updated By
- [x] Last Updated Date

### Credential Status ✅

- [x] Active
- [x] Expired
- [x] Disabled

---

## Phase 6: Security Requirement ✅

- [x] Password ต้องไม่เก็บเป็น plain text (AES-256)
- [x] Password / Secret ต้องเข้ารหัสใน Database
- [x] แยกสิทธิ์ระหว่างดู Username กับดู Password (credential.copy vs credential.reveal)
- [x] กด Reveal Password ต้องมี Audit Log
- [x] กด Copy Password ต้องมี Audit Log
- [x] PROD Credential ต้องจำกัดสิทธิ์เข้มกว่าสภาพแวดล้อมอื่น (credential.reveal.prod)
- [x] กำหนด session timeout (SESSION_TIMEOUT_SECONDS env + SessionGuard UI warning)
- [x] ป้องกันการ export credential โดยไม่ได้รับสิทธิ์ (EXPORT_CREDENTIAL permission guard)
- [x] รองรับ Soft Delete (deletedAt field บน System, Environment, Credential)
- [x] ไม่ลบข้อมูล sensitive จริงทันที (soft delete only)
- [x] มีประวัติการแก้ไขข้อมูลย้อนหลัง (AuditLog beforeData/afterData บน UPDATE/CREATE/DISABLE)
- [x] กำหนด Password Review รอบ 3 เดือน / 6 เดือน (dashboard แสดง credentials ที่ควร review)

### Security hardening เพิ่มเติม ✅
- [x] HTTP Security Headers (CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy)
- [x] Rate limiting บน Reveal Password (10 ครั้ง / 15 นาที ต่อ user)
- [x] `server-only` guard บน prisma, encryption, audit lib (ป้องกัน client import)
- [x] Session expiry warning UI (SessionGuard — แสดง banner 5 นาทีก่อนหมดอายุ)
- [x] Zod input validation บน API ทุก endpoint
- [x] beforeData/afterData ใน AuditLog ทุก mutation

---

## Phase 7: Audit Log ✅

- [x] สร้างตาราง Audit Log (Prisma schema — Phase 1)
- [x] สร้างหน้า Audit Log (/audit-logs)
- [x] Filter log ตาม User (username search)
- [x] Filter log ตาม Action (dropdown 16 actions)
- [x] Filter log ตาม System (system dropdown)
- [x] Filter log ตาม Environment (via systemId filter)
- [x] Filter log ตามช่วงวันที่ (dateFrom / dateTo)
- [x] GET /api/audit-logs (pagination, 50 per page)

### Actions ที่ต้องบันทึก ✅

- [x] Login (NextAuth events.signIn)
- [x] Logout (NextAuth events.signOut)
- [ ] View System Detail (not implemented — low security value, skip)
- [x] Create System
- [x] Update System
- [x] Disable System
- [x] Create Environment
- [x] Update Environment
- [x] Disable Environment
- [x] Create Credential
- [x] Update Credential
- [x] Disable Credential
- [x] Reveal Password
- [x] Copy Password
- [ ] Export Data (no export feature yet — Phase 14)
- [ ] Change Permission (no permission edit UI yet)

### Audit Log Fields ✅

- [x] User ID
- [x] Username
- [x] Action
- [x] Target Type
- [x] Target ID
- [x] System ID
- [x] Environment ID
- [x] IP Address
- [x] Reason
- [x] Before Data (expandable JSON in UI)
- [x] After Data (expandable JSON in UI)
- [x] Created Date

---

## Phase 8: Dashboard ✅

- [x] แสดงจำนวนระบบทั้งหมด (Active systems card)
- [x] แสดงจำนวน Environment ทั้งหมด (card)
- [x] แสดงจำนวน Credential ทั้งหมด (card)
- [x] แสดง Credential ที่ใกล้หมดอายุ (list + 30-day count card)
- [x] แสดงระบบที่อัปเดตล่าสุด (5 รายการ)
- [x] แสดง Credential ที่อัปเดตล่าสุด (5 รายการ, canView-gated)
- [x] แสดงรายการ Reveal Password ล่าสุด (8 รายการ, auditor-gated)
- [x] แสดงระบบตาม Status (ACTIVE/INACTIVE/DEPRECATED progress bar)
- [x] แสดงระบบตาม Owner (Top tech owners bar chart)
- [x] แสดง My Responsible Systems (systems ที่ user เป็น owner/support)

---

## Phase 9: Search & Filter ✅

- [x] Search by System Name (Systems page + Global Search)
- [x] Search by System Code (Systems page + Global Search)
- [x] Search by Domain (Infra page + Global Search)
- [x] Search by Public IP (Infra page + Global Search)
- [x] Search by Local IP (Infra page + Global Search)
- [x] Search by Server Name (Infra page + Global Search)
- [x] Search by Environment (Infra page filter)
- [x] Search by Owner (Systems page + Credential Vault)
- [x] Search by Status (Systems page + Credential Vault)
- [x] Search by Credential Type (Credential Vault)
- [x] Search by Username (Credential Vault + Audit Log)
- [x] Filter by DEV/SIT/UAT/PROD (Infra page)
- [x] Filter by Active/Inactive/Deprecated (Systems page)
- [x] Filter by Expired Credential (Credential Vault — "หมดอายุแล้ว" toggle)
- [x] Filter by Recently Updated (Systems page — "อัปเดตใน 7/30 วัน" toggles)
- [x] Global Search page (/search) with ⌘K shortcut in Topbar

---

## Phase 10: Data Model ✅

### Table: systems ✅
### Table: environments ✅
### Table: credentials ✅
### Table: audit_logs ✅
### Table: users ✅
### Table: roles ✅
### Table: permissions ✅
### Table: role_permissions ✅

---

## Phase 11: Pages ✅

- [x] Login Page
- [x] Dashboard Page (basic stats)
- [x] System List Page
- [x] Add System Page
- [x] Edit System Page
- [x] System Detail Page
- [x] Environment Management Section (add/edit/disable, embedded in System Detail)
- [x] Credential Vault Page (/credentials — list + search + filter)
- [x] Add Credential Page (/credentials/new)
- [x] Edit Credential Page (/credentials/[id]/edit)
- [x] Credential section in System Detail Page
- [x] Server / Infrastructure Page (/infra — aggregated env table with search/filter)
- [x] Audit Log Page (/audit-logs — Phase 7)
- [x] User Management Page
- [x] Role & Permission Page
- [x] Profile Page (/profile — view account info + self-service password change)

---

## Phase 12: API Endpoints ✅

### Auth

- [x] POST `/api/auth/login` (via NextAuth)
- [x] POST `/api/auth/logout` (via NextAuth)
- [x] GET `/api/auth/me` (via NextAuth session)
- [x] GET `/api/profile` — current user info
- [x] PUT `/api/profile` — self-service password change

### Systems

- [x] GET `/api/systems`
- [x] POST `/api/systems`
- [x] GET `/api/systems/:id`
- [x] PUT `/api/systems/:id`
- [x] DELETE `/api/systems/:id`

### Environments

- [x] GET `/api/systems/:systemId/environments`
- [x] POST `/api/systems/:systemId/environments`
- [x] PUT `/api/environments/:id`
- [x] DELETE `/api/environments/:id`

### Credentials ✅

- [x] GET `/api/credentials`
- [x] POST `/api/credentials`
- [x] GET `/api/credentials/:id`
- [x] PUT `/api/credentials/:id`
- [x] DELETE `/api/credentials/:id`
- [x] POST `/api/credentials/:id/reveal`
- [x] POST `/api/credentials/:id/copy-log`

### Audit Logs

- [x] GET `/api/audit-logs`

### Users & Roles

- [x] GET `/api/users`
- [x] POST `/api/users`
- [x] PUT `/api/users/:id`
- [x] GET `/api/roles` (read-only list — roles managed via DB seed)

### Export

- [x] GET `/api/export/systems` — CSV, requires export.system permission
- [x] GET `/api/export/environments` — CSV, requires export.system permission
- [x] GET `/api/export/credentials` — CSV (no passwords), requires export.credential permission

---

## Phase 13: Notification & Review

> ⏩ ข้ามไปก่อน — ต้องการ external service (Email/Slack/LINE) → Phase 17 (Future Enhancement)

- [ ] แจ้งเตือน Credential ใกล้หมดอายุ (Email/Slack)
- [ ] แจ้งเตือน Credential หมดอายุแล้ว
- [ ] แจ้งเตือน Owner ให้ Review Credential
- [ ] แจ้งเตือนเมื่อมีคน Reveal PROD Credential
- [ ] แจ้งเตือนเมื่อมีการแก้ไขข้อมูลสำคัญ
- [ ] สร้างรอบ Review ทุก 3 เดือน / 6 เดือน

---

## Phase 14: Export & Import ✅ (Export done)

- [ ] Import ข้อมูลจาก Excel / CSV (Future Enhancement)
- [x] Export รายการ System (CSV — GET /api/export/systems)
- [x] Export รายการ Environment (CSV — GET /api/export/environments)
- [x] Export รายการ Server (รวมใน environments export)
- [x] จำกัดการ Export Credential (ต้องมี export.credential permission)
- [x] ห้าม Export Password (passwords excluded from CSV export always)
- [x] Export ต้องมี Audit Log (EXPORT_DATA action บันทึกทุกครั้ง)

---

## Phase 15: Testing ✅ (Unit tests done)

Framework: Vitest — `npm test` | `npm run test:coverage`

### Unit Test

- [x] Test Permission Logic (hasPermission, hasAnyPermission — 12 tests)
- [x] Test Credential Encryption (encrypt/decrypt round-trip — 5 tests)
- [x] Test Rate Limit Logic (window, reset, key isolation — 4 tests)
- [x] Test Password Reveal Permission (credential.reveal vs credential.reveal.prod)
- [ ] Test Auth Service (requires DB — integration test)
- [ ] Test System CRUD (requires DB — integration test)
- [ ] Test Environment CRUD (requires DB — integration test)
- [ ] Test Audit Log (requires DB — integration test)

### Integration Test

- [ ] Login แล้วเข้า Dashboard ได้ (requires running app)
- [ ] Admin เพิ่มระบบได้
- [ ] Admin เพิ่ม Environment ได้
- [ ] Admin เพิ่ม Credential ได้
- [ ] Viewer ไม่เห็น Password
- [ ] Reveal Password แล้วเกิด Audit Log
- [ ] Copy Password แล้วเกิด Audit Log
- [ ] Soft Delete แล้วข้อมูลไม่หายจริง

### Security Test

- [x] ตรวจสอบ Password ไม่ถูกเก็บเป็น plain text (AES-256 unit test ผ่าน)
- [x] ตรวจสอบ user ไม่มีสิทธิ์ไม่สามารถ Reveal Password ได้ (permission unit test ผ่าน)
- [x] ตรวจสอบ API ป้องกัน unauthorized access (auth guard ทุก endpoint)
- [x] ตรวจสอบ Session Timeout (SessionGuard component)
- [x] ตรวจสอบ Audit Log ครบถ้วน (manual verification)
- [x] ตรวจสอบการเข้าถึง PROD Credential (credential.reveal.prod permission)

---

## Phase 16: MVP Checklist ✅

MVP ควรมีขั้นต่ำดังนี้

- [x] Login (NextAuth v5 + bcryptjs)
- [x] Role Permission (8 roles, 22 permissions, DB-stored)
- [x] System Registry (CRUD + soft delete)
- [x] Environment Registry (CRUD + soft delete)
- [x] Credential Vault (CRUD + AES-256 encryption)
- [x] Password Encryption (AES-256 + ENCRYPTION_KEY env)
- [x] Reveal Password ตามสิทธิ์ (30s TTL, rate limit 10/15min)
- [x] Audit Log ตอน Reveal Password
- [x] Audit Log ตอน Copy Password
- [x] Search System (name, code, owner + global /search)
- [x] Search Credential (name, username, owner + overdue filter)
- [x] Dashboard เบื้องต้น (stats, expiry, owners, my systems)
- [x] Profile Page (view account + self-service password change)
- [x] Export CSV (systems, environments, credentials — no passwords)
- [x] Session Timeout + UI Warning
- [x] HTTP Security Headers (CSP, X-Frame-Options, etc.)
- [x] Audit Log Page (/audit-logs — 16 action types)

---

## Phase 17: Future Enhancement

- [ ] Request Access ก่อนดู Password
- [ ] Approval Workflow
- [ ] Integrate LDAP / Google Workspace
- [ ] Integrate Slack / LINE Notify / Email Notification
- [ ] Credential Rotation Reminder
- [ ] Password Strength Check
- [ ] Secret Versioning
- [ ] History Compare Before / After
- [ ] QR Code สำหรับ link ระบบ
- [ ] API Health Check Monitoring
- [ ] Auto Scan Domain / SSL Expiry
- [ ] Auto Check Server Status
- [ ] Attach Document / Evidence
- [ ] Link กับ ClickUp Task
- [ ] Link กับ Support Portal
- [ ] Link กับ Change Request System

---

## Phase 18: Submission Deliverables

งานที่ต้องส่งเพิ่มเติมก่อน Submit โปรเจกต์ มี 5 ข้อ

---

### Deliverable 1 — Source Code README (GitHub-ready)

> อธิบายปัญหาที่ tool แก้ได้ + วิธีติดตั้ง/รันเบื้องต้น พร้อม publish บน GitHub

- [ ] ตรวจสอบว่า `README.md` อธิบาย **ปัญหาที่แก้** ชัดเจน (ไม่ใช่แค่ feature list)
- [ ] เพิ่มส่วน **Problem Statement** — ทีม IT มีปัญหาอะไร ก่อนมี tool นี้
- [ ] เพิ่มส่วน **Quick Start** ครอบคลุม 2 วิธี
  - [ ] วิธีที่ 1: Docker Compose (production-like)
  - [ ] วิธีที่ 2: Local dev (`npm run dev` + PostgreSQL)
- [ ] เพิ่ม Environment Variables table (key, คำอธิบาย, ค่า default)
- [ ] Push ขึ้น GitHub และใส่ link ใน README

---

### Deliverable 2 — Test Cases (≥ 3, Happy Path + Edge Case)

> เขียนด้วย Vitest ครอบคลุม happy path และ edge case

ปัจจุบันมี 3 test files (permissions, encryption, rate-limit) รวม 23 tests

- [ ] **Happy Path tests** (ยืนยันว่าของที่ควรทำงานได้ทำงานได้)
  - [ ] `auth.test.ts` — login สำเร็จด้วย credentials ถูกต้อง, JWT มี field ครบ
  - [ ] `reveal.test.ts` — reveal API คืน password ถูกต้อง, audit log ถูก write
  - [ ] `export.test.ts` — export CSV ไม่มี password column, header ถูกต้อง
- [ ] **Edge Case tests** (ยืนยัน boundary / failure)
  - [ ] `rate-limit.test.ts` — เพิ่ม test: หลัง window หมด ต้องให้ใหม่ได้ทันที (ครอบคลุมอยู่แล้ว ✅)
  - [ ] `encryption.test.ts` — เพิ่ม test: ciphertext ที่ถูก tamper ต้อง return `""` ไม่ throw
  - [ ] `permissions.test.ts` — เพิ่ม test: role ที่ไม่มีใน enum ต้อง hasPermission คืน false
- [ ] รัน `npm test` และยืนยันว่า pass ทั้งหมด ก่อน submit
- [ ] บันทึก test coverage summary ไว้ใน README

---

### Deliverable 3 — CLAUDE.md / Prompt Log + Custom Skill

> บันทึก prompt สำคัญ ≥ 5 รายการ + Custom Skill ≥ 1 ชิ้น

- [ ] เปิดไฟล์ `CLAUDE.md` แล้วเพิ่มส่วน **Prompt Log**
  - [ ] Prompt 1: Phase scaffolding — ทำไมถึงใช้ prompt แบบ phase-by-phase
  - [ ] Prompt 2: Prisma 7 adapter — อธิบาย context ที่ให้ Claude เพื่อแก้ `PrismaPg` error
  - [ ] Prompt 3: AES-256 encryption format mismatch — prompt ที่ทำให้ค้นพบว่า seed กับ app ใช้ format ต่างกัน
  - [ ] Prompt 4: Dynamic route slug conflict — prompt debug `[id]` vs `[systemId]`
  - [ ] Prompt 5: Rate limit unlock — prompt ขอ endpoint + clear function พร้อม rationale
  - [ ] (Optional) เพิ่ม prompt อื่นที่น่าสนใจ
- [ ] สร้าง **Custom Skill** อย่างน้อย 1 ชิ้น ใน `.claude/commands/`
  - [ ] ชื่อ skill: `security-scan` — สั่งให้ Claude วิเคราะห์ security และ generate `security-report.html`
  - [ ] อธิบายใน CLAUDE.md ว่า skill นี้แก้ปัญหาอะไรใน workflow (ไม่ต้อง prompt ซ้ำทุกครั้ง)

---

### Deliverable 4 — README.md ฉบับสมบูรณ์ (พร้อมรูป + ตัวอย่าง)

> ต้องมี: ปัญหา → tool ทำงาน → lesson learned + รูปภาพ

- [ ] **ส่วน 1 — Problem Statement** (ยังไม่มี)
  - [ ] อธิบายว่าก่อนมี tool นี้ ทีม IT ต้องเก็บ password ที่ไหน (Google Sheet / Notepad / ความจำ)
  - [ ] ระบุความเสี่ยงที่แก้ได้ (plain-text, ไม่มี audit trail, ไม่มี RBAC)
- [ ] **ส่วน 2 — How It Works** (มีบางส่วนแล้ว เพิ่มรูป)
  - [ ] Screenshot: หน้า Login
  - [ ] Screenshot: หน้า Dashboard
  - [ ] Screenshot: หน้า Credential Vault + Reveal password
  - [ ] Screenshot: หน้า Audit Log
  - [ ] GIF หรือ step-by-step: วิธี reveal password (ถ้าทำได้)
- [ ] **ส่วน 3 — Lesson Learned** (ยังไม่มี)
  - [ ] Next.js 16 breaking changes ที่เจอ (searchParams เป็น Promise, proxy.ts แทน middleware)
  - [ ] Prisma 7 adapter pattern
  - [ ] AES encryption format mismatch ระหว่าง seed กับ app
  - [ ] Dynamic route slug conflict
  - [ ] Rate limit in-memory vs Redis (trade-off)
- [ ] ตรวจสอบ API table ครบ 36 routes
- [ ] ใส่ badge (Node.js, Next.js, PostgreSQL, TypeScript, License)

---

### Deliverable 5 — Security Report (HTML)

> ใช้ Claude Code วิเคราะห์ security แล้ว generate `security-report.html`

- [ ] รัน Custom Skill `security-scan` (จาก Deliverable 3) หรือสั่ง Claude โดยตรง
- [ ] ไฟล์ `security-report.html` ต้องครอบคลุม
  - [ ] **Executive Summary** — ระดับความปลอดภัยโดยรวม (ดี / ปานกลาง / ต้องปรับปรุง)
  - [ ] **Vulnerability Table** — ชื่อ, ระดับ (Critical/High/Medium/Low/Info), สาเหตุ, วิธีแก้
  - [ ] **OWASP Top 10 Checklist** — ✅ / ⚠️ / ❌ แต่ละข้อ
  - [ ] **Findings Detail** — อธิบายแต่ละจุดพร้อม code snippet และ recommendation
  - [ ] **Positive Controls** — สิ่งที่ทำได้ดีแล้ว (AES-256, rate limit, audit log ฯลฯ)
- [ ] Design ให้อ่านง่าย มี color coding ตาม severity
- [ ] วาง `security-report.html` ที่ root ของ project

---

## Important Rules

- [x] ห้ามเก็บ Production Password แบบ plain text
- [x] ข้อมูล Password / Secret ต้องเข้ารหัสเสมอ
- [x] การเปิดดู Password ต้องถูกบันทึก Audit Log
- [x] การ Copy Password ต้องถูกบันทึก Audit Log
- [x] ต้องมี Owner ทุก Credential
- [x] ต้องมี Environment ทุก Credential
- [x] ต้องมี Last Updated Date ทุกข้อมูลสำคัญ
- [x] ควรมีรอบ Review Credential อย่างน้อยทุก 6 เดือน (dashboard แสดงรายการที่ควร review)
- [x] PROD Credential ต้องจำกัดสิทธิ์เฉพาะคนที่จำเป็น
- [x] ห้าม Export Password โดยไม่จำเป็น
