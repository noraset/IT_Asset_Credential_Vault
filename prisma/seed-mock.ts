import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import CryptoJS from "crypto-js";
import "dotenv/config";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

function encrypt(text: string): string {
  const key = process.env.ENCRYPTION_KEY ?? "mock-key-for-seed-only-32chars!!";
  const iv = CryptoJS.lib.WordArray.random(16);
  const encrypted = CryptoJS.AES.encrypt(text, CryptoJS.enc.Utf8.parse(key.padEnd(32, "0").slice(0, 32)), {
    iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });
  return iv.toString(CryptoJS.enc.Hex) + ":" + encrypted.toString();
}

// ───────── SYSTEMS ─────────
const SYSTEMS = [
  {
    systemCode: "HRS",
    systemName: "Human Resource System",
    description: "ระบบจัดการทรัพยากรบุคคล — Leave, Payroll, Attendance",
    businessOwner: "สมชาย วงศ์ดี",
    techOwner: "ปิยะ แสงทอง",
    supportTeam: "HR-IT Team",
    repositoryLink: "https://git.example.local/hrs/backend",
    documentLink: "https://confluence.example.local/hrs",
    status: "ACTIVE",
    remark: "ข้อมูล Mock — ไม่ใช่ของจริง",
  },
  {
    systemCode: "ERP",
    systemName: "ERP Finance System",
    description: "ระบบ ERP สำหรับบัญชีการเงิน AP/AR/GL",
    businessOwner: "วิภา ศรีสุข",
    techOwner: "ณัฐ พงษ์ไทย",
    supportTeam: "Finance-IT Team",
    repositoryLink: "https://git.example.local/erp/core",
    documentLink: "https://confluence.example.local/erp",
    status: "ACTIVE",
    remark: "ข้อมูล Mock — ไม่ใช่ของจริง",
  },
  {
    systemCode: "PAY",
    systemName: "Payment Gateway",
    description: "ระบบรับชำระเงินออนไลน์ เชื่อมต่อ KBank, SCB, PromptPay",
    businessOwner: "ธนัท ชัยมงคล",
    techOwner: "อรรถ สุขประเสริฐ",
    supportTeam: "Payment Team",
    repositoryLink: "https://git.example.local/payment/gateway",
    documentLink: "https://confluence.example.local/payment",
    status: "ACTIVE",
    remark: "ข้อมูล Mock — ไม่ใช่ของจริง",
  },
  {
    systemCode: "CRM",
    systemName: "Customer CRM",
    description: "ระบบจัดการลูกค้าสัมพันธ์ ติดตาม Lead & Case",
    businessOwner: "พรรณี รักดี",
    techOwner: "วีรชัย บุญมา",
    supportTeam: "CRM Team",
    repositoryLink: "https://git.example.local/crm/app",
    clickupLink: "https://app.clickup.com/t/crm-project",
    documentLink: "https://confluence.example.local/crm",
    status: "ACTIVE",
    remark: "ข้อมูล Mock — ไม่ใช่ของจริง",
  },
  {
    systemCode: "DMS",
    systemName: "Document Management System",
    description: "ระบบจัดการเอกสารองค์กร อนุมัติเอกสาร E-Signature",
    businessOwner: "ลดา พิทักษ์",
    techOwner: "สุรชัย ตันติ",
    supportTeam: "Infra Team",
    documentLink: "https://confluence.example.local/dms",
    status: "ACTIVE",
    remark: "ข้อมูล Mock — ไม่ใช่ของจริง",
  },
  {
    systemCode: "RPT",
    systemName: "Reporting & BI Platform",
    description: "ระบบ Dashboard & Reporting ด้วย Power BI + custom API",
    businessOwner: "กมล ดำรงค์",
    techOwner: "ปิยะ แสงทอง",
    supportTeam: "Data Team",
    documentLink: "https://confluence.example.local/reporting",
    status: "ACTIVE",
    remark: "ข้อมูล Mock — ไม่ใช่ของจริง",
  },
  {
    systemCode: "LEGACY-INV",
    systemName: "Legacy Inventory System",
    description: "ระบบจัดการสต็อกเก่า กำลังถูกแทนที่ด้วย ERP",
    businessOwner: "สมชาย วงศ์ดี",
    techOwner: "วีรชัย บุญมา",
    supportTeam: "HR-IT Team",
    status: "DEPRECATED",
    remark: "ข้อมูล Mock — กำลัง sunset ปี 2025",
  },
];

// ───────── ENVIRONMENTS ─────────
type EnvDef = {
  environmentName: "DEV" | "SIT" | "UAT" | "PRE_PROD" | "PROD";
  webUrl?: string; apiUrl?: string; adminUrl?: string;
  domain?: string; publicIp?: string; localIp?: string;
  serverName?: string; serverType?: "WEB_SERVER" | "APP_SERVER" | "API_SERVER" | "DB_SERVER" | "FILE_SERVER" | "REDIS" | "QUEUE" | "BATCH_JOB" | "SFTP";
  port?: string; databaseName?: string; healthCheckUrl?: string; status?: string; remark?: string;
};

function componentTypeFromEnv(env: EnvDef) {
  if (env.adminUrl) return "BACKOFFICE";
  if (env.apiUrl) return "API_SERVICE";
  if (env.webUrl) return "FRONTEND_WEB";
  if (env.serverType === "DB_SERVER") return "DATABASE";
  if (env.serverType === "FILE_SERVER") return "FILE_STORAGE";
  if (env.serverType === "SFTP") return "SFTP";
  return "OTHER";
}

function urlFromEnv(env: EnvDef) {
  return env.adminUrl ?? env.webUrl ?? env.apiUrl ?? env.healthCheckUrl;
}

const ENVIRONMENTS: Record<string, EnvDef[]> = {
  HRS: [
    {
      environmentName: "DEV",
      webUrl: "http://dev-hrs.internal:3000",
      apiUrl: "http://dev-hrs.internal:8080/api",
      domain: "dev-hrs.internal",
      localIp: "10.10.1.10",
      serverName: "dev-app-01",
      serverType: "APP_SERVER",
      port: "8080",
      databaseName: "hrs_dev",
      healthCheckUrl: "http://dev-hrs.internal:8080/health",
      remark: "Mock DEV",
    },
    {
      environmentName: "SIT",
      webUrl: "http://sit-hrs.internal:3000",
      apiUrl: "http://sit-hrs.internal:8080/api",
      domain: "sit-hrs.internal",
      localIp: "10.10.2.10",
      serverName: "sit-app-01",
      serverType: "APP_SERVER",
      port: "8080",
      databaseName: "hrs_sit",
      healthCheckUrl: "http://sit-hrs.internal:8080/health",
    },
    {
      environmentName: "UAT",
      webUrl: "https://uat-hrs.example.local",
      apiUrl: "https://uat-hrs.example.local/api",
      adminUrl: "https://uat-hrs.example.local/admin",
      domain: "uat-hrs.example.local",
      localIp: "10.10.3.10",
      serverName: "uat-app-01",
      serverType: "APP_SERVER",
      databaseName: "hrs_uat",
    },
    {
      environmentName: "PROD",
      webUrl: "https://hrs.example.com",
      apiUrl: "https://api-hrs.example.com",
      adminUrl: "https://admin-hrs.example.com",
      domain: "hrs.example.com",
      publicIp: "203.154.10.21",
      localIp: "10.0.1.10",
      serverName: "prod-app-hrs-01",
      serverType: "APP_SERVER",
      port: "443",
      databaseName: "hrs_prod",
      healthCheckUrl: "https://hrs.example.com/health",
    },
  ],
  ERP: [
    {
      environmentName: "DEV",
      webUrl: "http://dev-erp.internal:4000",
      apiUrl: "http://dev-erp.internal:9090/api",
      domain: "dev-erp.internal",
      localIp: "10.10.1.20",
      serverName: "dev-erp-01",
      serverType: "APP_SERVER",
      databaseName: "erp_dev",
    },
    {
      environmentName: "SIT",
      webUrl: "http://sit-erp.internal:4000",
      apiUrl: "http://sit-erp.internal:9090/api",
      domain: "sit-erp.internal",
      localIp: "10.10.2.20",
      serverName: "sit-erp-01",
      serverType: "APP_SERVER",
      databaseName: "erp_sit",
    },
    {
      environmentName: "UAT",
      webUrl: "https://uat-erp.example.local",
      domain: "uat-erp.example.local",
      localIp: "10.10.3.20",
      serverName: "uat-erp-01",
      serverType: "APP_SERVER",
      databaseName: "erp_uat",
    },
    {
      environmentName: "PRE_PROD",
      webUrl: "https://preprod-erp.example.local",
      domain: "preprod-erp.example.local",
      localIp: "10.0.0.20",
      serverName: "preprod-erp-01",
      serverType: "APP_SERVER",
      databaseName: "erp_preprod",
    },
    {
      environmentName: "PROD",
      webUrl: "https://erp.example.com",
      apiUrl: "https://api-erp.example.com",
      domain: "erp.example.com",
      publicIp: "203.154.10.22",
      localIp: "10.0.1.20",
      serverName: "prod-erp-01",
      serverType: "APP_SERVER",
      databaseName: "erp_prod",
      healthCheckUrl: "https://erp.example.com/health",
    },
  ],
  PAY: [
    {
      environmentName: "DEV",
      apiUrl: "http://dev-pay.internal:7000/api",
      domain: "dev-pay.internal",
      localIp: "10.10.1.30",
      serverName: "dev-pay-01",
      serverType: "API_SERVER",
      databaseName: "pay_dev",
    },
    {
      environmentName: "SIT",
      apiUrl: "http://sit-pay.internal:7000/api",
      domain: "sit-pay.internal",
      localIp: "10.10.2.30",
      serverName: "sit-pay-01",
      serverType: "API_SERVER",
      databaseName: "pay_sit",
    },
    {
      environmentName: "UAT",
      apiUrl: "https://uat-pay.example.local/api",
      domain: "uat-pay.example.local",
      localIp: "10.10.3.30",
      serverName: "uat-pay-01",
      serverType: "API_SERVER",
      databaseName: "pay_uat",
    },
    {
      environmentName: "PROD",
      apiUrl: "https://api-pay.example.com",
      domain: "api-pay.example.com",
      publicIp: "203.154.10.23",
      localIp: "10.0.1.30",
      serverName: "prod-pay-01",
      serverType: "API_SERVER",
      databaseName: "pay_prod",
      healthCheckUrl: "https://api-pay.example.com/health",
    },
  ],
  CRM: [
    {
      environmentName: "DEV",
      webUrl: "http://dev-crm.internal:5000",
      domain: "dev-crm.internal",
      localIp: "10.10.1.40",
      serverName: "dev-crm-01",
      serverType: "APP_SERVER",
      databaseName: "crm_dev",
    },
    {
      environmentName: "SIT",
      webUrl: "http://sit-crm.internal:5000",
      domain: "sit-crm.internal",
      localIp: "10.10.2.40",
      serverName: "sit-crm-01",
      serverType: "APP_SERVER",
      databaseName: "crm_sit",
    },
    {
      environmentName: "PROD",
      webUrl: "https://crm.example.com",
      adminUrl: "https://crm.example.com/admin",
      domain: "crm.example.com",
      publicIp: "203.154.10.24",
      localIp: "10.0.1.40",
      serverName: "prod-crm-01",
      serverType: "APP_SERVER",
      databaseName: "crm_prod",
    },
  ],
  DMS: [
    {
      environmentName: "DEV",
      webUrl: "http://dev-dms.internal:6000",
      domain: "dev-dms.internal",
      localIp: "10.10.1.50",
      serverName: "dev-dms-01",
      serverType: "FILE_SERVER",
      databaseName: "dms_dev",
    },
    {
      environmentName: "PROD",
      webUrl: "https://dms.example.com",
      domain: "dms.example.com",
      publicIp: "203.154.10.25",
      localIp: "10.0.1.50",
      serverName: "prod-dms-01",
      serverType: "FILE_SERVER",
      databaseName: "dms_prod",
    },
  ],
  RPT: [
    {
      environmentName: "DEV",
      webUrl: "http://dev-rpt.internal:8888",
      domain: "dev-rpt.internal",
      localIp: "10.10.1.60",
      serverName: "dev-rpt-01",
      serverType: "APP_SERVER",
      databaseName: "rpt_dev",
    },
    {
      environmentName: "PROD",
      webUrl: "https://bi.example.com",
      domain: "bi.example.com",
      publicIp: "203.154.10.26",
      localIp: "10.0.1.60",
      serverName: "prod-rpt-01",
      serverType: "APP_SERVER",
      databaseName: "rpt_prod",
    },
  ],
  "LEGACY-INV": [
    {
      environmentName: "PROD",
      webUrl: "http://inv-legacy.internal",
      domain: "inv-legacy.internal",
      localIp: "10.0.1.99",
      serverName: "legacy-inv-01",
      serverType: "APP_SERVER",
      databaseName: "inventory_legacy",
      status: "INACTIVE",
      remark: "กำลัง sunset",
    },
  ],
};

// ───────── CREDENTIALS ─────────
type CredDef = {
  credentialType: "TEST_USER" | "ADMIN_TEST_USER" | "API_KEY" | "CLIENT_SECRET" | "DATABASE_USER" | "SFTP_USER" | "SERVER_SSH_USER" | "PARTNER_USER" | "TOKEN" | "OTHER";
  credentialName: string;
  username: string;
  password: string;
  envName: "DEV" | "SIT" | "UAT" | "PRE_PROD" | "PROD";
  role?: string;
  purpose?: string;
  owner: string;
  expireDate?: string;
  status?: "ACTIVE" | "EXPIRED" | "DISABLED";
  remark?: string;
};

const CREDENTIALS: Record<string, CredDef[]> = {
  HRS: [
    { credentialType: "TEST_USER", credentialName: "HRS Dev Test User", username: "dev_test01", password: "DevTest@1234", envName: "DEV", role: "Employee", purpose: "ทดสอบการลงเวลา", owner: "ปิยะ แสงทอง" },
    { credentialType: "TEST_USER", credentialName: "HRS Dev Admin", username: "dev_admin", password: "DevAdmin@5678", envName: "DEV", role: "HR Admin", purpose: "ทดสอบการอนุมัติ Leave", owner: "ปิยะ แสงทอง" },
    { credentialType: "TEST_USER", credentialName: "HRS SIT Test Employee", username: "sit_emp01", password: "SitEmp@1234", envName: "SIT", role: "Employee", purpose: "SIT test — leave request", owner: "สมชาย วงศ์ดี" },
    { credentialType: "ADMIN_TEST_USER", credentialName: "HRS SIT HR Admin", username: "sit_hradmin", password: "SitHR@Admin9", envName: "SIT", role: "HR Manager", purpose: "SIT test — payroll approval", owner: "สมชาย วงศ์ดี" },
    { credentialType: "TEST_USER", credentialName: "HRS UAT User", username: "uat_user01", password: "UatUser@2024", envName: "UAT", role: "Employee", purpose: "UAT ก่อน go-live", owner: "สมชาย วงศ์ดี" },
    { credentialType: "DATABASE_USER", credentialName: "HRS DB Dev", username: "hrs_dev_db", password: "DbDev#Pass99", envName: "DEV", role: "readwrite", purpose: "Application DB connection (DEV)", owner: "ปิยะ แสงทอง" },
    { credentialType: "DATABASE_USER", credentialName: "HRS DB Prod (Read-only)", username: "hrs_prod_ro", password: "ProdRO!Secure2024", envName: "PROD", role: "readonly", purpose: "Reporting read-only access", owner: "ปิยะ แสงทอง", expireDate: "2025-12-31" },
    { credentialType: "SERVER_SSH_USER", credentialName: "HRS Prod SSH", username: "deploy_hrs", password: "SSHDeploy@Hrs1", envName: "PROD", purpose: "Deploy via CI/CD pipeline", owner: "ปิยะ แสงทอง" },
  ],
  ERP: [
    { credentialType: "TEST_USER", credentialName: "ERP Dev Accountant", username: "dev_acc01", password: "DevAcc@2024", envName: "DEV", role: "Accountant", purpose: "ทดสอบการบันทึก AP", owner: "ณัฐ พงษ์ไทย" },
    { credentialType: "ADMIN_TEST_USER", credentialName: "ERP Dev Finance Admin", username: "dev_fin_admin", password: "FinAdmin#9876", envName: "DEV", role: "Finance Admin", purpose: "ทดสอบ GL period close", owner: "ณัฐ พงษ์ไทย" },
    { credentialType: "TEST_USER", credentialName: "ERP SIT Accountant", username: "sit_acc01", password: "SitAcc@2024", envName: "SIT", role: "Accountant", purpose: "SIT — AP invoice entry", owner: "วิภา ศรีสุข" },
    { credentialType: "TEST_USER", credentialName: "ERP UAT Manager", username: "uat_mgr01", password: "UatMgr@Pass1", envName: "UAT", role: "Finance Manager", purpose: "UAT — journal approval", owner: "วิภา ศรีสุข" },
    { credentialType: "DATABASE_USER", credentialName: "ERP DB App User", username: "erp_app_db", password: "ErpDb#App2024", envName: "PROD", role: "readwrite", purpose: "ERP application connection", owner: "ณัฐ พงษ์ไทย", expireDate: "2025-06-30", status: "EXPIRED" },
    { credentialType: "API_KEY", credentialName: "ERP External API Key", username: "api_erp_ext", password: "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.mock_erp_api_key", envName: "PROD", purpose: "Partner integration — read invoice status", owner: "ณัฐ พงษ์ไทย", expireDate: "2025-03-01", status: "EXPIRED" },
    { credentialType: "SERVER_SSH_USER", credentialName: "ERP Prod SSH", username: "erp_deploy", password: "ErpSSH@Deploy1", envName: "PROD", purpose: "Deployment & maintenance", owner: "ณัฐ พงษ์ไทย" },
  ],
  PAY: [
    { credentialType: "API_KEY", credentialName: "KBank API Key (SIT)", username: "kbank_sit_key", password: "sk_test_KBank_mock_1234567890abcdef", envName: "SIT", purpose: "KBank payment sandbox", owner: "อรรถ สุขประเสริฐ" },
    { credentialType: "CLIENT_SECRET", credentialName: "KBank Client Secret (SIT)", username: "kbank_sit_client", password: "cs_test_mock_kbank_secret_xyz", envName: "SIT", purpose: "OAuth2 client secret — KBank sandbox", owner: "อรรถ สุขประเสริฐ" },
    { credentialType: "API_KEY", credentialName: "SCB Easy API Key (SIT)", username: "scb_sit_key", password: "sk_test_SCB_mock_0987654321fedcba", envName: "SIT", purpose: "SCB payment sandbox", owner: "อรรถ สุขประเสริฐ" },
    { credentialType: "API_KEY", credentialName: "KBank API Key (UAT)", username: "kbank_uat_key", password: "sk_test_KBank_UAT_mock_abcdef123456", envName: "UAT", purpose: "KBank payment UAT", owner: "อรรถ สุขประเสริฐ" },
    { credentialType: "DATABASE_USER", credentialName: "Payment DB Prod", username: "pay_db_app", password: "PayDB#Prod2024!", envName: "PROD", role: "readwrite", purpose: "Payment app DB connection", owner: "อรรถ สุขประเสริฐ" },
    { credentialType: "TOKEN", credentialName: "PromptPay Merchant Token (PROD)", username: "promptpay_merchant", password: "pp_live_mock_token_xxxxxxxxxxxxx", envName: "PROD", purpose: "PromptPay QR payment — PROD", owner: "ธนัท ชัยมงคล", expireDate: "2026-01-01" },
  ],
  CRM: [
    { credentialType: "TEST_USER", credentialName: "CRM Dev Sales", username: "dev_sales01", password: "DevSales@123", envName: "DEV", role: "Sales Rep", purpose: "ทดสอบ lead creation", owner: "วีรชัย บุญมา" },
    { credentialType: "TEST_USER", credentialName: "CRM Dev Support", username: "dev_support01", password: "DevSupport@456", envName: "DEV", role: "Support Agent", purpose: "ทดสอบ ticket management", owner: "วีรชัย บุญมา" },
    { credentialType: "TEST_USER", credentialName: "CRM SIT Sales Manager", username: "sit_sales_mgr", password: "SitSalesMgr@789", envName: "SIT", role: "Sales Manager", purpose: "SIT — approval workflow", owner: "พรรณี รักดี" },
    { credentialType: "DATABASE_USER", credentialName: "CRM DB Dev", username: "crm_dev_db", password: "CrmDevDB#123", envName: "DEV", purpose: "DEV app DB", owner: "วีรชัย บุญมา" },
    { credentialType: "API_KEY", credentialName: "CRM Webhook API Key", username: "crm_webhook_key", password: "wh_mock_crm_key_abcd1234efgh5678", envName: "PROD", purpose: "Inbound webhook from partner portal", owner: "วีรชัย บุญมา" },
  ],
  DMS: [
    { credentialType: "TEST_USER", credentialName: "DMS Dev User", username: "dev_dms_user", password: "DmsDev@2024", envName: "DEV", role: "Editor", purpose: "ทดสอบ upload/download", owner: "สุรชัย ตันติ" },
    { credentialType: "SFTP_USER", credentialName: "DMS SFTP Dev", username: "sftp_dms_dev", password: "SftpDev#Pass1", envName: "DEV", purpose: "SFTP เพื่อ sync เอกสาร (DEV)", owner: "สุรชัย ตันติ" },
    { credentialType: "SFTP_USER", credentialName: "DMS SFTP Prod", username: "sftp_dms_prod", password: "SftpProd#Secure!", envName: "PROD", purpose: "SFTP production document sync", owner: "สุรชัย ตันติ", expireDate: "2025-12-31" },
    { credentialType: "SERVER_SSH_USER", credentialName: "DMS File Server SSH", username: "filsrv_admin", password: "FileAdmin@SSH9", envName: "PROD", purpose: "Admin access to file server", owner: "สุรชัย ตันติ" },
  ],
  RPT: [
    { credentialType: "TEST_USER", credentialName: "BI Dev Analyst", username: "dev_analyst01", password: "DevBI@2024", envName: "DEV", role: "Report Viewer", purpose: "ทดสอบ dashboard", owner: "ปิยะ แสงทอง" },
    { credentialType: "API_KEY", credentialName: "Power BI Embed Token", username: "pbi_embed_key", password: "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.mock_powerbi_token", envName: "PROD", purpose: "Embed Power BI ใน portal", owner: "กมล ดำรงค์", expireDate: "2025-09-01", status: "EXPIRED" },
    { credentialType: "DATABASE_USER", credentialName: "BI Read-Only DB", username: "rpt_readonly", password: "RptRO#2024Secure", envName: "PROD", role: "readonly", purpose: "BI platform read all schemas", owner: "ปิยะ แสงทอง" },
  ],
};

// ───────── USERS ─────────
const USERS = [
  { name: "ปิยะ แสงทอง",   username: "piya.s",    email: "piya.s@company.local",    password: "Tech@1234",  role: "tech_lead" },
  { name: "ณัฐ พงษ์ไทย",  username: "nat.p",     email: "nat.p@company.local",     password: "Tech@1234",  role: "tech_lead" },
  { name: "อรรถ สุขประเสริฐ", username: "art.su", email: "art.su@company.local",    password: "Dev@1234",   role: "developer" },
  { name: "วีรชัย บุญมา",  username: "weerachai", email: "weerachai@company.local", password: "Dev@1234",   role: "developer" },
  { name: "สมชาย วงศ์ดี",  username: "somchai.w", email: "somchai.w@company.local", password: "Mgr@1234",   role: "admin" },
  { name: "วิภา ศรีสุข",   username: "wipa.s",    email: "wipa.s@company.local",    password: "Viewer@1234", role: "viewer" },
  { name: "พรรณี รักดี",   username: "pannee.r",  email: "pannee.r@company.local",  password: "Viewer@1234", role: "viewer" },
  { name: "กมล ดำรงค์",    username: "kamol.d",   email: "kamol.d@company.local",   password: "Audit@1234", role: "auditor" },
  { name: "สุรชัย ตันติ",  username: "surachai.t",email: "surachai.t@company.local",password: "Infra@1234", role: "infra" },
  { name: "ลดา พิทักษ์",   username: "lada.p",    email: "lada.p@company.local",    password: "QA@12345",   role: "qa" },
];

// ───────── MAIN ─────────
async function main() {
  // Fetch roles
  const roles = await prisma.role.findMany();
  const roleMap = Object.fromEntries(roles.map((r) => [r.roleName, r.id]));
  const createdById = (await prisma.user.findFirst({ where: { username: "superadmin" } }))?.id ?? "seed";

  // Users
  console.log("Creating mock users...");
  const userMap: Record<string, string> = {};
  for (const u of USERS) {
    const roleId = roleMap[u.role];
    if (!roleId) { console.warn(`Role ${u.role} not found, skipping ${u.username}`); continue; }
    const hash = await bcrypt.hash(u.password, 12);
    const user = await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: { name: u.name, username: u.username, email: u.email, passwordHash: hash, roleId, status: "ACTIVE" },
    });
    userMap[u.username] = user.id;
  }

  // Systems + Environments + Credentials
  for (const sys of SYSTEMS) {
    console.log(`Creating system: ${sys.systemCode}...`);
    const system = await prisma.system.upsert({
      where: { systemCode: sys.systemCode },
      update: {},
      create: { ...sys, status: sys.status as never, createdBy: createdById, updatedBy: createdById },
    });

    const envDefs = ENVIRONMENTS[sys.systemCode] ?? [];
    const envMap: Record<string, string> = {};

    for (const e of envDefs) {
      const envStatus = (e.status as "ACTIVE" | "INACTIVE" | "DEPRECATED" | undefined) ?? "ACTIVE";
      const env = await prisma.environment.upsert({
        where: {
          systemId_environmentName: {
            systemId: system.id,
            environmentName: e.environmentName,
          },
        },
        update: {
          status: envStatus,
          remark: e.remark,
          updatedBy: createdById,
        },
        create: {
          environmentName: e.environmentName,
          status: envStatus,
          remark: e.remark,
          systemId: system.id,
          createdBy: createdById,
          updatedBy: createdById,
        },
      });
      envMap[e.environmentName] = env.id;

      if (e.domain || e.webUrl || e.apiUrl || e.adminUrl || e.publicIp || e.localIp || e.serverName) {
        const existingComponent = e.domain
          ? await prisma.component.findFirst({ where: { environmentId: env.id, domain: e.domain }, select: { id: true } })
          : null;
        const componentData = {
          systemId: system.id,
          environmentId: env.id,
          componentName: `${sys.systemCode} ${e.environmentName} ${componentTypeFromEnv(e).replaceAll("_", " ")}`,
          componentType: componentTypeFromEnv(e) as "FRONTEND_WEB" | "API_SERVICE" | "BACKOFFICE" | "DATABASE" | "FILE_STORAGE" | "SFTP" | "OTHER",
          url: urlFromEnv(e),
          domain: e.domain,
          publicIp: e.publicIp,
          localIp: e.localIp,
          port: e.port,
          serverName: e.serverName,
          serverType: e.serverType,
          status: envStatus,
          remark: [e.remark, e.databaseName ? `Database: ${e.databaseName}` : ""].filter(Boolean).join(" | ") || undefined,
          updatedBy: createdById,
        };

        if (existingComponent) {
          await prisma.component.update({ where: { id: existingComponent.id }, data: componentData });
        } else {
          await prisma.component.create({ data: { ...componentData, createdBy: createdById } });
        }
      }
    }

    const credDefs = CREDENTIALS[sys.systemCode] ?? [];
    for (const c of credDefs) {
      const environmentId = envMap[c.envName];
      if (!environmentId) { console.warn(`  Env ${c.envName} not found for ${sys.systemCode}, skipping credential`); continue; }
      const { password, expireDate, status } = c;
      await prisma.credential.create({
        data: {
          credentialType: c.credentialType,
          credentialName: c.credentialName,
          username: c.username,
          role: c.role,
          purpose: c.purpose,
          owner: c.owner,
          remark: c.remark,
          encryptedPassword: encrypt(password),
          expireDate: expireDate ? new Date(expireDate) : undefined,
          status: status ?? "ACTIVE",
          systemId: system.id,
          environmentId,
          createdBy: createdById,
        },
      });
    }
  }

  console.log("\n✅ Mock seed complete!");
  console.log(`   Systems    : ${SYSTEMS.length}`);
  console.log(`   Users      : ${USERS.length}`);
  const totalEnvs = Object.values(ENVIRONMENTS).reduce((s, a) => s + a.length, 0);
  const totalCreds = Object.values(CREDENTIALS).reduce((s, a) => s + a.length, 0);
  console.log(`   Environments: ${totalEnvs}`);
  console.log(`   Credentials : ${totalCreds}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await pool.end(); });
