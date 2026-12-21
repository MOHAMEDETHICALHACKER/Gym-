import { z } from 'zod';

export type UserRole = 'ADMIN' | 'RECEPTIONIST' | 'TRAINER' | 'MEMBER';
export type MemberStatus = 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'INACTIVE';

export interface MemberSummary {
  id: string;
  memberCode: string;
  ownerUid?: string;
  fullName: string;
  mobile: string;
  email: string;
  age?: number;
  gender?: 'Male' | 'Female' | 'Other' | 'Prefer not to say';
  address?: string;
  photoUrl?: string;
  fitnessGoal?: string;
  planId?: string;
  planName?: string;
  trainerId?: string;
  trainerName?: string;
  startDate: string;
  expiryDate: string;
  status: MemberStatus;
  pendingFee: number;
  totalPaid: number;
}

export interface PlanRecord {
  id: string;
  name: string;
  category: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Annual' | 'Personal Training' | 'Custom';
  price: number;
  durationDays: number;
  description: string;
  benefits: string[];
  active: boolean;
}

export interface AttendanceRecord {
  id: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  ownerUid?: string;
  dateKey: string;
  checkInTime: string;
  checkOutTime?: string;
  method: 'QR' | 'MANUAL';
  recordedBy?: string;
}

export interface PaymentRecord {
  id: string;
  invoiceNo: string;
  memberId: string;
  memberCode?: string;
  memberName: string;
  ownerUid?: string;
  planName?: string;
  amount: number;
  method: 'CASH' | 'UPI' | 'RAZORPAY' | 'ONLINE';
  type: 'PAYMENT' | 'PARTIAL' | 'REFUND';
  referenceNo?: string;
  status: 'COMPLETED' | 'PENDING' | 'REFUNDED' | 'FAILED';
  dateKey: string;
  notes?: string;
}

export interface RenewalRecord {
  id: string;
  memberId: string;
  memberCode?: string;
  memberName: string;
  ownerUid?: string;
  planName: string;
  previousExpiry: string;
  newExpiry?: string;
  extensionDays: number;
  amount?: number;
  status: 'REQUESTED' | 'APPROVED' | 'COMPLETED' | 'REJECTED';
}

export interface SecurityLayerDefinition {
  id: number;
  name: string;
  category: string;
  status: 'ACTIVE' | 'CONFIGURED' | 'EXTERNAL_REQUIRED';
  controls: string[];
  files: string[];
  remainingRisk: string;
}

export const enquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  mobile: z.string().trim().regex(/^[+0-9\-\s]{7,20}$/, 'Enter a valid mobile number'),
  email: z.string().trim().email('Enter a valid email address').max(254),
  age: z.number().int().min(10, 'Minimum age is 10').max(110, 'Enter a valid age').optional(),
  gender: z.enum(['Male', 'Female', 'Other', 'Prefer not to say']).optional(),
  address: z.string().trim().max(300).optional(),
  interestedPlan: z.string().trim().max(100).optional(),
  fitnessGoal: z.string().trim().max(200).optional(),
  preferredJoinDate: z.string().trim().max(32).optional(),
});

export const memberSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  mobile: z.string().trim().regex(/^[+0-9\-\s]{7,20}$/, 'Enter a valid mobile number'),
  email: z.string().trim().email('Enter a valid email address').max(254),
  age: z.number().int().min(10).max(110).optional(),
  gender: z.enum(['Male', 'Female', 'Other', 'Prefer not to say']).optional(),
  address: z.string().trim().max(300).optional(),
  fitnessGoal: z.string().trim().max(120).optional(),
  planId: z.string().trim().max(128).optional(),
  planName: z.string().trim().max(100).optional(),
  trainerId: z.string().trim().max(128).optional(),
  trainerName: z.string().trim().max(120).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  pendingFee: z.number().min(0).max(10000000),
  totalPaid: z.number().min(0).max(10000000),
});

export const planSchema = z.object({
  name: z.string().trim().min(2, 'Plan name required').max(100),
  category: z.enum(['Monthly', 'Quarterly', 'Half-Yearly', 'Annual', 'Personal Training', 'Custom']),
  price: z.number().min(0, 'Price must be non-negative').max(1000000),
  durationDays: z.number().int().min(1, 'Duration must be at least 1 day').max(3650),
  description: z.string().trim().max(600),
  benefits: z.array(z.string().trim().min(1).max(120)).max(12),
  active: z.boolean(),
});

export const paymentSchema = z.object({
  memberId: z.string().trim().min(1, 'Select a member').max(128),
  amount: z.number().positive('Amount must be greater than zero').max(10000000),
  method: z.enum(['CASH', 'UPI', 'RAZORPAY', 'ONLINE']),
  type: z.enum(['PAYMENT', 'PARTIAL', 'REFUND']),
  referenceNo: z.string().trim().max(80).optional(),
  notes: z.string().trim().max(300).optional(),
});

export function todayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateMemberCode(year: number, sequenceOrSeed: string | number): string {
  const clean = String(sequenceOrSeed).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(-6).padStart(4, '0');
  return `VFC-${year}-${clean}`;
}

export function generateInvoiceNumber(dateKey: string, suffix: string): string {
  const compact = dateKey.replace(/-/g, '');
  const clean = suffix.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(-6).padStart(4, '0');
  return `INV-${compact}-${clean}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function daysUntilExpiry(expiryDateKey: string, referenceDateKey: string = todayDateKey()): number {
  const [ey, em, ed] = expiryDateKey.split('-').map(Number);
  const [ry, rm, rd] = referenceDateKey.split('-').map(Number);
  const exp = Date.UTC(ey, (em || 1) - 1, ed || 1);
  const ref = Date.UTC(ry, (rm || 1) - 1, rd || 1);
  return Math.round((exp - ref) / 86_400_000);
}

export function canMemberCheckIn(
  member: Pick<MemberSummary, 'status' | 'expiryDate'>,
  existingToday: boolean,
  referenceDateKey: string = todayDateKey()
): { allowed: boolean; reason: string } {
  if (existingToday) {
    return { allowed: false, reason: 'Duplicate check-in blocked: member has already checked in today.' };
  }
  if (member.status !== 'ACTIVE') {
    return { allowed: false, reason: `Check-in denied: membership status is ${member.status}.` };
  }
  if (daysUntilExpiry(member.expiryDate, referenceDateKey) < 0) {
    return { allowed: false, reason: `Check-in denied: membership expired on ${member.expiryDate}.` };
  }
  return { allowed: true, reason: 'Verified active membership.' };
}

export function calculateFeeUpdate(
  currentTotalPaid: number,
  currentPendingFee: number,
  amount: number,
  type: 'PAYMENT' | 'PARTIAL' | 'REFUND'
): { totalPaid: number; pendingFee: number } {
  if (type === 'REFUND') {
    return {
      totalPaid: Math.max(0, Number((currentTotalPaid - amount).toFixed(2))),
      pendingFee: Number((currentPendingFee + amount).toFixed(2)),
    };
  }
  return {
    totalPaid: Number((currentTotalPaid + amount).toFixed(2)),
    pendingFee: Math.max(0, Number((currentPendingFee - amount).toFixed(2))),
  };
}

export function buildRenewalReminderTemplate(
  memberName: string,
  planName: string,
  expiryDate: string,
  daysRemaining: number
): { label: string; subject: string; body: string } {
  if (daysRemaining < 0) {
    return {
      label: 'Membership Expired',
      subject: `Vishy Fitness Centre — Membership Expired (${planName})`,
      body: `Hi ${memberName}, your ${planName} membership at Vishy Fitness Centre expired on ${expiryDate}. Renew today to restore uninterrupted gym access and QR check-in. Your Trust Is Our Strength.`,
    };
  }
  if (daysRemaining === 0 || daysRemaining === 1) {
    return {
      label: 'Expires Tomorrow',
      subject: `Vishy Fitness Centre — Expires Tomorrow (${expiryDate})`,
      body: `Hi ${memberName}, reminder that your ${planName} membership expires on ${expiryDate}. Please renew at the front desk or online to avoid interruption.`,
    };
  }
  if (daysRemaining <= 3) {
    return {
      label: 'Expires in 3 Days',
      subject: `Vishy Fitness Centre — ${daysRemaining} Days Remaining`,
      body: `Hi ${memberName}, your ${planName} membership expires in ${daysRemaining} days (${expiryDate}). Renew early to keep your training schedule uninterrupted.`,
    };
  }
  return {
    label: 'Expires in 7 Days',
    subject: `Vishy Fitness Centre — Upcoming Renewal (${expiryDate})`,
    body: `Hi ${memberName}, your ${planName} membership is due for renewal on ${expiryDate} (${daysRemaining} days remaining). Reach out if you'd like to extend or upgrade your package.`,
  };
}

export const RBAC_PERMISSIONS: Record<UserRole, string[]> = {
  ADMIN: [
    'dashboard:view', 'members:manage', 'attendance:manage', 'plans:manage',
    'payments:manage', 'renewals:manage', 'trainers:manage', 'workouts:manage',
    'diets:manage', 'enquiries:manage', 'announcements:manage', 'reports:export',
    'staff:manage', 'settings:manage', 'security:view', 'workspace:use', 'ai:use',
  ],
  RECEPTIONIST: [
    'dashboard:view', 'members:manage', 'attendance:manage',
    'payments:manage', 'renewals:manage', 'enquiries:manage', 'workspace:use',
  ],
  TRAINER: [
    'trainer:portal', 'members:assigned', 'workouts:manage', 'diets:manage', 'workspace:use', 'ai:use',
  ],
  MEMBER: [
    'member:portal', 'ai:use',
  ],
};

export function hasPermission(role: UserRole, permission: string): boolean {
  return RBAC_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = str.replace(/\r?\n/g, ' ');
  // Guard against spreadsheet formula injection
  const formulaSafe = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return url.startsWith('/') && !url.startsWith('//');
  }
}

export const SECURITY_LAYERS: SecurityLayerDefinition[] = [
  {
    id: 1,
    name: 'API & Backend Logic Protection',
    category: 'Backend',
    status: 'ACTIVE',
    controls: ['Zod schema validation', 'CORS allowlist enforcement', 'Helmet security headers', 'Structured error boundaries', 'NoSQL key sanitization'],
    files: ['server.ts', 'src/lib/domain.ts'],
    remainingRisk: 'Webhook signatures require live Razorpay secret keys in production Secrets.',
  },
  {
    id: 2,
    name: 'Database Protection (Firestore Rules)',
    category: 'Database',
    status: 'ACTIVE',
    controls: ['Default-deny catch-all rule', 'Eight Pillars validation blueprints', 'PII owner/staff isolation', 'Append-only auditLogs', 'Strict request.time checks'],
    files: ['firestore.rules', 'firebase-blueprint.json', 'security_spec.md'],
    remainingRisk: 'Automated emulator rules testing should run in CI before major schema releases.',
  },
  {
    id: 3,
    name: 'Frontend Logic Protection',
    category: 'Client',
    status: 'ACTIVE',
    controls: ['React auto-escaped bindings (zero innerHTML)', 'Safe URL validation', 'CSV formula injection guard', 'Client-side RBAC mirrors server/rules', 'Zero secrets in VITE_ variables'],
    files: ['src/lib/domain.ts', 'src/App.tsx'],
    remainingRisk: 'Client UI guards are UX-only; enforcement always relies on Firestore rules and Express API.',
  },
  {
    id: 4,
    name: 'Authentication & Permission (RBAC)',
    category: 'Identity',
    status: 'ACTIVE',
    controls: ['Firebase Google Sign-In', 'Verified email gate (email_verified == true)', 'In-memory OAuth token cache', 'Explicit Admin/Receptionist/Trainer/Member roles', 'No self-assigned privilege escalation'],
    files: ['src/lib/firebase.ts', 'firestore.rules'],
    remainingRisk: 'Hardware MFA enforcement should be enabled in Google Workspace / Firebase Auth Console.',
  },
  {
    id: 5,
    name: 'Hosting & Deployment Security',
    category: 'Infrastructure',
    status: 'CONFIGURED',
    controls: ['Production build stripping dev tooling', 'X-Powered-By disabled', 'Frame-ancestor safe CSP headers', 'Env-gated debug behavior'],
    files: ['server.ts', 'package.json', 'vite.config.ts'],
    remainingRisk: 'Custom domain TLS pinning and HSTS preload must be verified at your Cloud Run domain layer.',
  },
  {
    id: 6,
    name: 'Cloud & Compute Security',
    category: 'Cloud',
    status: 'CONFIGURED',
    controls: ['Server-side GEMINI_API_KEY isolation', 'Least-privilege OAuth scopes (Gmail + Calendar only)', 'Read-only health probe endpoint', 'Minimal container surface'],
    files: ['server.ts', '.env.example'],
    remainingRisk: 'IAM service-account least privilege and Cloud Armor firewall rules are configured in GCP Console.',
  },
  {
    id: 7,
    name: 'CI/CD & Version Control',
    category: 'DevSecOps',
    status: 'CONFIGURED',
    controls: ['ESLint security rules plugin', 'TypeScript strict typecheck', 'Unit test suite via node:test', '.gitignore blocks secrets & builds'],
    files: ['eslint.config.js', '.gitignore', 'src/lib/domain.test.ts'],
    remainingRisk: 'Branch protection rules and secret-scanning webhooks must be enabled on your Git host.',
  },
  {
    id: 8,
    name: 'Security & SSL/TLS Keys',
    category: 'Cryptography',
    status: 'CONFIGURED',
    controls: ['HMAC-SHA256 Razorpay verification ready', 'Environment-only secret injection', 'No private keys in repository', 'HTTPS-only external API targets'],
    files: ['server.ts', '.env.example'],
    remainingRisk: 'Automated 90-day key rotation should be scheduled via Cloud Secret Manager.',
  },
  {
    id: 9,
    name: 'Rate Limiting & Abuse Protection',
    category: 'Network',
    status: 'ACTIVE',
    controls: ['express-rate-limit global API limiter', 'Stricter AI route limiter', 'Strict payment verification limiter', 'Bounded JSON body size (1mb)', '429 Retry-After responses'],
    files: ['server.ts'],
    remainingRisk: 'In-memory limiter resets on restart; multi-instance Cloud Run requires Redis/Memorystore or Cloud Armor.',
  },
  {
    id: 10,
    name: 'Caching & CDN Controls',
    category: 'Edge',
    status: 'ACTIVE',
    controls: ['Cache-Control: no-store on all /api/* routes', 'Immutable caching headers for static assets', 'Pragma no-cache on sensitive responses'],
    files: ['server.ts'],
    remainingRisk: 'Cloud CDN edge caching rules require external load balancer configuration.',
  },
  {
    id: 11,
    name: 'Load Balancing & Scaling',
    category: 'Reliability',
    status: 'CONFIGURED',
    controls: ['Stateless Express request handlers', '/api/health readiness endpoint', 'Bounded Firestore queries (limit 50–100)', 'Lazy client asset delivery'],
    files: ['server.ts', 'src/lib/gymStore.ts'],
    remainingRisk: 'Auto-scaling min/max instances and multi-region failover are managed in Cloud Run settings.',
  },
  {
    id: 12,
    name: 'Error Tracking & Audit Logs',
    category: 'Observability',
    status: 'ACTIVE',
    controls: ['Structured Firestore auditLogs collection', 'Sanitized server request logging (redacts secrets/tokens)', 'Live Security Event buffer in /api/security/telemetry', 'Zero password/token logging'],
    files: ['server.ts', 'src/lib/firebase.ts'],
    remainingRisk: 'Export logs to Cloud Logging / SIEM for long-term immutable compliance retention.',
  },
  {
    id: 13,
    name: 'Recovery & Failback Mechanisms',
    category: 'Resilience',
    status: 'EXTERNAL_REQUIRED',
    controls: ['Client-side JSON/CSV data export snapshot', 'Documented RPO/RTO targets in Settings', 'Graceful offline/error fallback screens', 'Idempotent server endpoints'],
    files: ['src/components/AdminDashboard.tsx', 'src/lib/domain.ts'],
    remainingRisk: 'Automated scheduled Firestore exports (PITR/GCS backups) must be activated in GCP Console.',
  },
];
