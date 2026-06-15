@AGENTS.md

---

# Prompt Log — IT Asset & Credential Vault

บันทึก Prompt สำคัญที่ใช้ระหว่างพัฒนาโปรเจกต์นี้ พร้อมเหตุผลที่เขียน Prompt แบบนั้น

---

## Prompt 1 — Phase-by-Phase Scaffolding

**Prompt ที่ใช้:**
```
สร้างระบบ IT Asset & Credential Vault ด้วย Next.js 16 + PostgreSQL + Prisma 7 + NextAuth v5
แบ่งเป็น Phase ดังนี้:
Phase 1: Project Setup (Docker, .env, Prisma schema)
Phase 2: Authentication (Login, JWT, RBAC 8 roles / 22 permissions)
Phase 3: System Registry (CRUD + soft delete)
...
เริ่ม Phase 1 ก่อน แล้วรอ confirm ก่อนไป Phase ถัดไป
```

**ทำไมถึงเขียน Prompt แบบนี้:**
แบ่งงานเป็น Phase เล็กๆ และให้ Claude รอ confirm ก่อนข้ามแต่ละ Phase ป้องกันไม่ให้ Claude
generate code ทั้งโปรเจกต์ในครั้งเดียวจนยากตรวจสอบ วิธีนี้ทำให้ review และ test ทีละ layer
ได้ และถ้า Phase ไหนผิดก็แก้ได้เร็วโดยไม่กระทบ Phase อื่น

---

## Prompt 2 — Prisma 7 Adapter Pattern

**Prompt ที่ใช้:**
```
npx prisma db seed ได้ error:
PrismaClientInitializationError: Prisma Client could not locate the Query Engine

ดู prisma.config.ts แล้ว — ใช้ Prisma 7 ซึ่งต้องใช้ @prisma/adapter-pg
แก้ seed.ts ให้ใช้ PrismaPg + Pool แบบเดียวกับ lib/prisma.ts ด้วย
```

**ทำไมถึงเขียน Prompt แบบนี้:**
ใส่ error message จริงและ context ที่เกี่ยวข้อง (`prisma.config.ts`) ให้ Claude เห็น
ทำให้ไม่ต้อง explain ปัญหาซ้ำ Claude เข้าใจทันทีว่า Prisma 7 ต้องการ adapter pattern
และแก้ได้ตรงจุด — บทเรียน: ใส่ error + file ที่เกี่ยวข้องเสมอ อย่าแค่บอก "มี error"

---

## Prompt 3 — AES Encryption Format Mismatch

**Prompt ที่ใช้:**
```
กด Reveal แล้ว API คืน {"password": ""} (ค่าว่าง)
ตรวจสอบ:
- src/lib/encryption.ts — decrypt ใช้ passphrase string
- prisma/seed-mock.ts — encrypt ใช้ WordArray + format "hex(iv):cipher"

format ไม่ตรงกัน แก้ encryption.ts ให้ตรงกับ seed-mock.ts
```

**ทำไมถึงเขียน Prompt แบบนี้:**
วิเคราะห์ปัญหาด้วยตัวเองก่อนว่า root cause อยู่ที่ format ไม่ตรงกัน แล้วจึง prompt Claude
พร้อม context ครบ — ชื่อไฟล์ทั้งคู่ + สาเหตุที่คิดว่าน่าจะเป็น วิธีนี้ทำให้ Claude ไม่ต้อง
guess และได้ solution ที่ถูกต้องทันที ไม่เสียเวลา debug วนซ้ำ

---

## Prompt 4 — Dynamic Route Slug Conflict

**Prompt ที่ใช้:**
```
npm run dev ได้ error:
Error: You cannot use different slug names for the same dynamic path
('[id]' !== '[systemId]') at the same level

โครงสร้างปัจจุบัน:
- src/app/api/systems/[id]/route.ts
- src/app/api/systems/[systemId]/environments/route.ts

แก้ให้ใช้ slug name เดียวกัน และ update params destructuring ด้วย
```

**ทำไมถึงเขียน Prompt แบบนี้:**
Next.js App Router มี constraint ที่ slug name ต้องเหมือนกันใน path level เดียวกัน
ใส่ error message + โครงสร้างไฟล์จริงให้ Claude เห็นภาพชัด ทำให้รู้ว่าต้อง move ไฟล์
`[systemId]/environments/` ไปอยู่ใน `[id]/environments/` และ update params destructuring
พร้อมกัน

---

## Prompt 5 — Rate Limit Unlock + Admin Endpoint

**Prompt ที่ใช้:**
```
ตอนนี้โดน lock กด Reveal ไม่ได้ เพราะถึง rate limit 10/15min
ปลดให้หน่อย และเพิ่ม:
1. clearRateLimit(key) และ clearAllRateLimits() ใน rate-limit.ts
2. DELETE /api/admin/rate-limit — restricted to user.manage permission
   - ?userId=xxx → ปลด user เดียว
   - (no param) → ปลดทุกคน
```

**ทำไมถึงเขียน Prompt แบบนี้:**
ระบุความต้องการสองระดับพร้อมกัน — immediate fix (unlock ทันที) และ long-term solution
(admin endpoint) รวมถึง API design ที่ชัด (parameter optional, permission required)
ทำให้ Claude implement ได้ครบโดยไม่ต้อง back-and-forth อีกหลายรอบ

---

## Prompt 6 — Vitest + server-only Stub

**Prompt ที่ใช้:**
```
npm test ได้ error:
Error: This module cannot be imported from a Client Component module

src/lib/encryption.ts มี import "server-only" แต่ Vitest รันใน Node environment
แก้ vitest.config.ts ให้ alias "server-only" → empty stub ที่
src/__tests__/__mocks__/server-only.ts
```

**ทำไมถึงเขียน Prompt แบบนี้:**
`server-only` เป็น guard ที่ block import ใน non-server context รวมถึง Vitest ด้วย
การให้ Claude รู้ว่าปัญหาคือ module guard (ไม่ใช่ logic error) ทำให้เลือก solution ที่ถูกต้อง
— stub ผ่าน alias แทนการลบ `import "server-only"` ออกจาก lib จริง เพราะ lib ต้องมี
guard ไว้สำหรับ production

---

# Custom Skill — `security-scan`

## ปัญหาที่แก้ใน Workflow

โปรเจกต์ที่มี security-sensitive code (encryption, RBAC, audit log) ควรถูกตรวจสอบ
security เป็นระยะ แต่การพิมพ์ prompt ขอให้วิเคราะห์ทุกครั้งมีปัญหา:

1. **ลืม scope** — ไม่ครบว่าต้อง check OWASP / CVE / code-level / headers
2. **Output ไม่สม่ำเสมอ** — ได้รายงานรูปแบบต่างกันทุกครั้ง ยาก compare ระหว่าง version
3. **ต้องพิมพ์ prompt ยาวทุกครั้ง** — เสียเวลาและมักพิมพ์ไม่ครบ

**Skill `/security-scan` แก้ปัญหานี้โดย:**
- กำหนด scope ตายตัว: OWASP Top 10, Dependency CVE, Code-level, HTTP Headers
- กำหนด output format: HTML ที่มี severity color-coding, OWASP checklist, findings detail
- สั่งได้ทันทีด้วย `/security-scan` — ไม่ต้อง remember prompt
- Reproducible — รูปแบบรายงานเหมือนกันทุกครั้ง compare ได้

## วิธีใช้

```
/security-scan
```

Claude จะ:
1. อ่าน source code ทั้งโปรเจกต์ที่เกี่ยวกับ security
2. วิเคราะห์ตาม OWASP Top 10 checklist
3. Generate `security-report.html` ที่ root ของ project

ดูไฟล์ Skill ได้ที่ `.claude/commands/security-scan.md`
