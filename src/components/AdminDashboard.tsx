import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Bell,
  Brain,
  Calendar,
  CreditCard,
  Download,
  Dumbbell,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  RefreshCw,
  Settings,
  Shield,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import {
  addDaysToDateKey,
  AttendanceRecord,
  buildRenewalReminderTemplate,
  canMemberCheckIn,
  daysUntilExpiry,
  hasPermission,
  memberSchema,
  MemberStatus,
  MemberSummary,
  paymentSchema,
  PaymentRecord,
  planSchema,
  PlanRecord,
  RenewalRecord,
  todayDateKey,
} from '../lib/domain';
import {
  AnnouncementRecord,
  AuditLogRecord,
  checkoutAttendance,
  createAnnouncement,
  createMember,
  createRenewal,
  deletePlan,
  DietPlanRecord,
  EnquiryRecord,
  fetchAllPlans,
  fetchAllTrainers,
  fetchAnnouncements,
  fetchAttendance,
  fetchAuditLogs,
  fetchDietPlans,
  fetchEnquiries,
  fetchMembers,
  fetchPayments,
  fetchPublicSettings,
  fetchRenewals,
  fetchStaff,
  fetchWorkoutPlans,
  GymSettingsRecord,
  recordAttendance,
  recordPayment,
  saveDietPlan,
  savePlan,
  savePublicSettings,
  saveStaff,
  saveTrainer,
  saveWorkoutPlan,
  StaffRecord,
  TrainerRecord,
  updateEnquiryStatus,
  updateMemberFields,
  UserProfileRecord,
  WorkoutPlanRecord,
} from '../lib/gymStore';
import {
  downloadPaymentReceiptPdf,
  exportRowsToCsv,
  exportTableToPdf,
} from '../lib/reports';
import { AiStudioPanel } from './AiStudioPanel';
import { BRAND_IMAGES } from './BrandAssets';
import { SecurityDashboard } from './SecurityDashboard';
import { WorkspacePanel } from './WorkspacePanel';

type AdminSection =
  | 'dashboard'
  | 'members'
  | 'attendance'
  | 'plans'
  | 'payments'
  | 'renewals'
  | 'trainers'
  | 'workouts'
  | 'diets'
  | 'enquiries'
  | 'announcements'
  | 'reports'
  | 'staff'
  | 'workspace'
  | 'ai'
  | 'security'
  | 'settings';

interface AdminDashboardProps {
  profile: UserProfileRecord;
  accessToken: string | null;
  onReconnectWorkspace: () => void;
  isSigningIn: boolean;
  onLogout: () => void;
  onPublicDataChanged: () => void;
}

const CHART_COLORS = ['#FFD400', '#FFFFFF', '#A3A3A3', '#525252', '#E6BF00', '#737373'];

export function AdminDashboard({
  profile,
  accessToken,
  onReconnectWorkspace,
  isSigningIn,
  onLogout,
  onPublicDataChanged,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [plans, setPlans] = useState<PlanRecord[]>([]);
  const [trainers, setTrainers] = useState<TrainerRecord[]>([]);
  const [staff, setStaff] = useState<StaffRecord[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [renewals, setRenewals] = useState<RenewalRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutPlanRecord[]>([]);
  const [diets, setDiets] = useState<DietPlanRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [settings, setSettings] = useState<GymSettingsRecord>({
    gymName: 'VISHY FITNESS CENTRE',
    tagline: 'Your Trust Is Our Strength',
    phone: '',
    email: '',
    address: '',
    openingHours: 'Mon–Sat: 5:30 AM – 10:00 PM',
    rpoMinutes: 60,
    rtoMinutes: 120,
  });

  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Member form & search
  const [memberSearch, setMemberSearch] = useState('');
  const [memberStatusFilter, setMemberStatusFilter] = useState<'ALL' | MemberStatus>('ALL');
  const [mName, setMName] = useState('');
  const [mMobile, setMMobile] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mGoal, setMGoal] = useState('');
  const [mPlanId, setMPlanId] = useState('');
  const [mTrainerId, setMTrainerId] = useState('');
  const [mPaid, setMPaid] = useState('0');
  const [mPending, setMPending] = useState('0');

  // Attendance
  const [scanCode, setScanCode] = useState('');

  // Plans CRUD
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState<PlanRecord['category']>('Monthly');
  const [pPrice, setPPrice] = useState('');
  const [pDays, setPDays] = useState('30');
  const [pDesc, setPDesc] = useState('');
  const [pBenefits, setPBenefits] = useState('Full floor access, Locker access, QR Attendance Pass');

  // Payment recording
  const [payMemberId, setPayMemberId] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentRecord['method']>('UPI');
  const [payType, setPayType] = useState<PaymentRecord['type']>('PAYMENT');
  const [payRef, setPayRef] = useState('');

  // Renewals & Workspace prefill
  const [wsPrefill, setWsPrefill] = useState<{ to: string; subject: string; body: string }>({
    to: '',
    subject: '',
    body: '',
  });
  const [whatsappFeedback, setWhatsappFeedback] = useState<string | null>(null);

  // Trainers / Staff / Workouts / Diets / Announcements
  const [tName, setTName] = useState('');
  const [tSpec, setTSpec] = useState('');
  const [tExp, setTExp] = useState('5');
  const [tAvail, setTAvail] = useState('Mon–Sat · 6 AM – 2 PM');
  const [sName, setSName] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sRole, setSRole] = useState<StaffRecord['role']>('RECEPTIONIST');
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [woMemberId, setWoMemberId] = useState('');
  const [woTitle, setWoTitle] = useState('');
  const [woExercise, setWoExercise] = useState('Bench Press | 4 | 8 | 90s');
  const [dMemberId, setDMemberId] = useState('');
  const [dTitle, setDTitle] = useState('');
  const [dCalories, setDCalories] = useState('2200');
  const [dMeal, setDMeal] = useState('Breakfast | 8:00 AM | Eggs, oats, banana');

  const isAdmin = profile.role === 'ADMIN';
  const today = todayDateKey();

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, p, t, a, pay, ren, enq, wo, di, ann, pubSettings] = await Promise.all([
        fetchMembers(profile.role, profile.uid),
        fetchAllPlans(),
        fetchAllTrainers(),
        fetchAttendance(profile.role, profile.uid),
        fetchPayments(profile.role, profile.uid),
        fetchRenewals(profile.role, profile.uid),
        fetchEnquiries(),
        fetchWorkoutPlans(profile.role, profile.uid),
        fetchDietPlans(profile.role, profile.uid),
        fetchAnnouncements(),
        fetchPublicSettings(),
      ]);
      setMembers(m);
      setPlans(p);
      setTrainers(t);
      setAttendance(a);
      setPayments(pay);
      setRenewals(ren);
      setEnquiries(enq);
      setWorkouts(wo);
      setDiets(di);
      setAnnouncements(ann);
      if (pubSettings) setSettings(pubSettings);
      if (m[0]) {
        setPayMemberId((prev) => prev || m[0].id);
        setWoMemberId((prev) => prev || m[0].id);
        setDMemberId((prev) => prev || m[0].id);
      }
      if (isAdmin) {
        const [st, logs] = await Promise.all([fetchStaff(), fetchAuditLogs()]);
        setStaff(st);
        setAuditLogs(logs);
      }
    } catch (err) {
      setError(err instanceof Error ? 'Some collections could not be loaded. Check Firestore permissions.' : 'Load failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.uid, profile.role]);

  // Derived real metrics (zero fake numbers!)
  const kpis = useMemo(() => {
    const activeMembers = members.filter((m) => m.status === 'ACTIVE').length;
    const expiredMembers = members.filter(
      (m) => m.status === 'EXPIRED' || daysUntilExpiry(m.expiryDate, today) < 0
    ).length;
    const todayAttendance = attendance.filter((a) => a.dateKey === today).length;
    const monthPrefix = today.slice(0, 7);
    const todayRevenue = payments
      .filter((p) => p.dateKey === today && p.type !== 'REFUND' && p.status === 'COMPLETED')
      .reduce((acc, p) => acc + p.amount, 0);
    const monthlyRevenue = payments
      .filter((p) => p.dateKey.startsWith(monthPrefix) && p.type !== 'REFUND' && p.status === 'COMPLETED')
      .reduce((acc, p) => acc + p.amount, 0);
    const pendingPayments = members.reduce((acc, m) => acc + (m.pendingFee || 0), 0);
    const upcomingRenewals = members.filter((m) => {
      const rem = daysUntilExpiry(m.expiryDate, today);
      return rem >= 0 && rem <= 7;
    }).length;
    return {
      totalMembers: members.length,
      activeMembers,
      expiredMembers,
      todayAttendance,
      todayRevenue,
      monthlyRevenue,
      pendingPayments,
      upcomingRenewals,
    };
  }, [members, attendance, payments, today]);

  const revenueChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of payments) {
      if (p.type === 'REFUND' || p.status !== 'COMPLETED') continue;
      const month = p.dateKey.slice(0, 7);
      map.set(month, (map.get(month) || 0) + p.amount);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, revenue]) => ({ month, revenue }));
  }, [payments]);

  const attendanceChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of attendance) {
      map.set(a.dateKey, (map.get(a.dateKey) || 0) + 1);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7)
      .map(([date, checkIns]) => ({ date: date.slice(5), checkIns }));
  }, [attendance]);

  const planDistData = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of members) {
      const label = m.planName || 'Unassigned';
      map.set(label, (map.get(label) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [members]);

  const paymentMethodData = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of payments) {
      if (p.type === 'REFUND' || p.status !== 'COMPLETED') continue;
      map.set(p.method, (map.get(p.method) || 0) + p.amount);
    }
    return Array.from(map.entries()).map(([method, amount]) => ({ method, amount }));
  }, [payments]);

  const filteredMembers = members.filter((m) => {
    const matchStatus = memberStatusFilter === 'ALL' || m.status === memberStatusFilter;
    const q = memberSearch.trim().toLowerCase();
    const matchQuery =
      !q ||
      m.fullName.toLowerCase().includes(q) ||
      m.memberCode.toLowerCase().includes(q) ||
      m.mobile.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const handleAddMember = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const chosenPlan = plans.find((p) => p.id === mPlanId);
    const chosenTrainer = trainers.find((t) => t.id === mTrainerId);
    const startDate = todayDateKey();
    const expiryDate = addDaysToDateKey(startDate, chosenPlan?.durationDays || 30);

    const parsed = memberSchema.safeParse({
      fullName: mName,
      mobile: mMobile,
      email: mEmail,
      fitnessGoal: mGoal || undefined,
      planId: chosenPlan?.id,
      planName: chosenPlan?.name,
      trainerId: chosenTrainer?.userUid || chosenTrainer?.id,
      trainerName: chosenTrainer?.name,
      startDate,
      expiryDate,
      pendingFee: Number(mPending) || 0,
      totalPaid: Number(mPaid) || 0,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check member form fields.');
      return;
    }
    const created = await createMember(profile, { ...parsed.data, status: 'ACTIVE' });
    setMembers((prev) => [created, ...prev]);
    setMName('');
    setMMobile('');
    setMEmail('');
    setMGoal('');
    setMPaid('0');
    setMPending('0');
    setNotice(`Registered ${created.fullName} with Member ID ${created.memberCode}.`);
  };

  const handleCheckIn = async (member: MemberSummary, method: 'QR' | 'MANUAL') => {
    setError(null);
    setNotice(null);
    const alreadyToday = attendance.some((a) => a.memberId === member.id && a.dateKey === today);
    const check = canMemberCheckIn(member, alreadyToday, today);
    if (!check.allowed) {
      setError(check.reason);
      return;
    }
    const rec = await recordAttendance(profile, member, method);
    setAttendance((prev) => [rec, ...prev]);
    setNotice(`Checked in ${member.fullName} (${method}) at ${rec.checkInTime}.`);
  };

  const handleQrScanSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const code = scanCode.trim().toUpperCase();
    const found = members.find((m) => m.memberCode.toUpperCase() === code || m.id === code);
    if (!found) {
      setError(`No member found matching QR / ID "${code}".`);
      return;
    }
    await handleCheckIn(found, 'QR');
    setScanCode('');
  };

  const handleSavePlan = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const benefitsList = pBenefits
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsed = planSchema.safeParse({
      name: pName,
      category: pCategory,
      price: Number(pPrice),
      durationDays: Number(pDays),
      description: pDesc,
      benefits: benefitsList,
      active: true,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Check plan inputs.');
      return;
    }
    await savePlan(profile, parsed.data);
    const refreshed = await fetchAllPlans();
    setPlans(refreshed);
    onPublicDataChanged();
    setPName('');
    setPPrice('');
    setPDesc('');
    setNotice(`Published membership plan "${parsed.data.name}".`);
  };

  const handleRecordPayment = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = paymentSchema.safeParse({
      memberId: payMemberId,
      amount: Number(payAmount),
      method: payMethod,
      type: payType,
      referenceNo: payRef || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Invalid payment fields.');
      return;
    }
    const target = members.find((m) => m.id === payMemberId);
    if (!target) {
      setError('Selected member not found.');
      return;
    }
    const created = await recordPayment(profile, target, parsed.data);
    setPayments((prev) => [created, ...prev]);
    const refreshedMembers = await fetchMembers(profile.role, profile.uid);
    setMembers(refreshedMembers);
    setPayAmount('');
    setPayRef('');
    setNotice(`Recorded ${created.invoiceNo} (${created.method}) for ${target.fullName}.`);
  };

  const handleExtendMembership = async (member: MemberSummary, days: number) => {
    const base = daysUntilExpiry(member.expiryDate, today) >= 0 ? member.expiryDate : today;
    const newExpiry = addDaysToDateKey(base, days);
    const rec = await createRenewal(profile, member, days, newExpiry, 0, 'COMPLETED');
    setRenewals((prev) => [rec, ...prev]);
    setMembers((prev) =>
      prev.map((m) => (m.id === member.id ? { ...m, expiryDate: newExpiry, status: 'ACTIVE' } : m))
    );
    setNotice(`Extended ${member.fullName} until ${newExpiry}.`);
  };

  const handleWhatsAppAttempt = async (member: MemberSummary, body: string) => {
    setWhatsappFeedback(null);
    const digits = member.mobile.replace(/[^0-9]/g, '');
    try {
      const res = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: digits, message: body }),
      });
      const data = await res.json();
      if (!res.ok) {
        setWhatsappFeedback(data.error || 'WhatsApp API not configured; no message sent.');
      } else {
        setWhatsappFeedback(`Confirmed delivery via WhatsApp Business API (ID: ${data.messageId}).`);
      }
    } catch {
      setWhatsappFeedback('Unable to contact WhatsApp API route. No message was sent.');
    }
  };

  const handleExportBackupJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      gym: settings.gymName,
      counts: {
        members: members.length,
        plans: plans.length,
        attendance: attendance.length,
        payments: payments.length,
        renewals: renewals.length,
        enquiries: enquiries.length,
      },
      data: { members, plans, trainers, attendance, payments, renewals, enquiries, announcements },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vishy-fitness-backup-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const rawNavItems: Array<{ id: AdminSection; label: string; icon: typeof LayoutDashboard; perm?: string }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'members', label: 'Members', icon: Users, perm: 'members:manage' },
    { id: 'attendance', label: 'Attendance', icon: QrCode, perm: 'attendance:manage' },
    { id: 'plans', label: 'Membership Plans', icon: FileText, perm: 'plans:manage' },
    { id: 'payments', label: 'Payments', icon: CreditCard, perm: 'payments:manage' },
    { id: 'renewals', label: 'Renewals', icon: RefreshCw, perm: 'renewals:manage' },
    { id: 'trainers', label: 'Trainers', icon: Dumbbell, perm: 'trainers:manage' },
    { id: 'workouts', label: 'Workout Plans', icon: Dumbbell, perm: 'workouts:manage' },
    { id: 'diets', label: 'Diet Plans', icon: Utensils, perm: 'diets:manage' },
    { id: 'enquiries', label: 'Enquiries', icon: Bell, perm: 'enquiries:manage' },
    { id: 'announcements', label: 'Announcements', icon: Bell, perm: 'announcements:manage' },
    { id: 'reports', label: 'Reports', icon: Download, perm: 'reports:export' },
    { id: 'staff', label: 'Staff & RBAC', icon: Shield, perm: 'staff:manage' },
    { id: 'workspace', label: 'Gmail & Calendar', icon: Calendar, perm: 'workspace:use' },
    { id: 'ai', label: 'AI Studio', icon: Brain, perm: 'ai:use' },
    { id: 'security', label: '13-Layer Security', icon: Shield, perm: 'security:view' },
    { id: 'settings', label: 'Settings', icon: Settings, perm: 'settings:manage' },
  ];
  const navItems = rawNavItems.filter((item) => !item.perm || hasPermission(profile.role, item.perm));

  return (
    <div className="min-h-screen bg-[#050505] text-white flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-[#262626] bg-[#111111] flex flex-col transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-[#262626] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src={BRAND_IMAGES.logo} alt="Vishy Fitness" className="h-8 w-8 rounded object-cover" />
            <span className="font-display text-xl font-bold truncate">
              VISHY <span className="text-[#FFD400]">{profile.role}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-[#A3A3A3]"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setSidebarOpen(false);
                  setError(null);
                  setNotice(null);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
                  section === item.id
                    ? 'bg-[#FFD400] text-[#050505] font-semibold'
                    : 'text-[#A3A3A3] hover:text-white hover:bg-[#181818]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#262626] shrink-0">
          <p className="text-xs font-medium text-white truncate">{profile.displayName}</p>
          <p className="text-[11px] text-[#A3A3A3] truncate">{profile.email}</p>
          <button
            type="button"
            onClick={onLogout}
            className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#262626] py-2 text-xs font-medium text-[#D4D4D4] hover:border-[#FFD400] hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b border-[#262626] bg-[#0B0B0B] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#262626]"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="font-display text-2xl font-bold truncate capitalize">
              {section.replace('-', ' ')}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => void loadAll()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] px-3 py-1.5 text-xs font-medium hover:border-[#FFD400] shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Sync Data
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto space-y-6">
          {notice && (
            <div className="rounded-lg border border-emerald-700/60 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200">
              {notice}
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-red-800 bg-red-950/40 px-4 py-3 text-xs text-red-300">
              {error}
            </div>
          )}

          {/* DASHBOARD OVERVIEW */}
          {section === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Members', value: kpis.totalMembers },
                  { label: 'Active Members', value: kpis.activeMembers },
                  { label: 'Expired Members', value: kpis.expiredMembers },
                  { label: "Today's Attendance", value: kpis.todayAttendance },
                  { label: "Today's Revenue", value: `₹${kpis.todayRevenue.toLocaleString('en-IN')}` },
                  { label: 'Monthly Revenue', value: `₹${kpis.monthlyRevenue.toLocaleString('en-IN')}` },
                  { label: 'Pending Payments', value: `₹${kpis.pendingPayments.toLocaleString('en-IN')}` },
                  { label: 'Upcoming Renewals (7d)', value: kpis.upcomingRenewals },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl border border-[#262626] bg-[#111111] p-5">
                    <p className="text-xs text-[#A3A3A3]">{stat.label}</p>
                    <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-[#262626] bg-[#111111] p-5">
                  <h2 className="font-display text-xl font-bold mb-4">Monthly Revenue (Live Firestore)</h2>
                  {revenueChartData.length === 0 ? (
                    <p className="text-xs text-[#A3A3A3] py-16 text-center">No completed payments recorded yet.</p>
                  ) : (
                    <div className="h-60">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={revenueChartData}>
                          <CartesianGrid stroke="#262626" strokeDasharray="3 3" />
                          <XAxis dataKey="month" stroke="#A3A3A3" fontSize={11} />
                          <YAxis stroke="#A3A3A3" fontSize={11} />
                          <Tooltip contentStyle={{ backgroundColor: '#111111', border: '1px solid #262626' }} />
                          <Bar dataKey="revenue" fill="#FFD400" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-[#262626] bg-[#111111] p-5">
                  <h2 className="font-display text-xl font-bold mb-4">Daily Attendance (Last 7 Days)</h2>
                  {attendanceChartData.length === 0 ? (
                    <p className="text-xs text-[#A3A3A3] py-16 text-center">No attendance entries recorded yet.</p>
                  ) : (
                    <div className="h-60">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={attendanceChartData}>
                          <CartesianGrid stroke="#262626" strokeDasharray="3 3" />
                          <XAxis dataKey="date" stroke="#A3A3A3" fontSize={11} />
                          <YAxis stroke="#A3A3A3" fontSize={11} />
                          <Tooltip contentStyle={{ backgroundColor: '#111111', border: '1px solid #262626' }} />
                          <Bar dataKey="checkIns" fill="#FFFFFF" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-[#262626] bg-[#111111] p-5">
                  <h2 className="font-display text-xl font-bold mb-4">Membership Plan Distribution</h2>
                  {planDistData.length === 0 ? (
                    <p className="text-xs text-[#A3A3A3] py-16 text-center">Register members to visualize plan mix.</p>
                  ) : (
                    <div className="h-60">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={planDistData} dataKey="value" nameKey="name" outerRadius={80} label>
                            {planDistData.map((entry, idx) => (
                              <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ backgroundColor: '#111111', border: '1px solid #262626' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-[#262626] bg-[#111111] p-5">
                  <h2 className="font-display text-xl font-bold mb-4">Payment Collection by Method</h2>
                  {paymentMethodData.length === 0 ? (
                    <p className="text-xs text-[#A3A3A3] py-16 text-center">No payment collections logged yet.</p>
                  ) : (
                    <div className="h-60">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={paymentMethodData}>
                          <CartesianGrid stroke="#262626" strokeDasharray="3 3" />
                          <XAxis dataKey="method" stroke="#A3A3A3" fontSize={11} />
                          <YAxis stroke="#A3A3A3" fontSize={11} />
                          <Tooltip contentStyle={{ backgroundColor: '#111111', border: '1px solid #262626' }} />
                          <Bar dataKey="amount" fill="#FFD400" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* MEMBERS */}
          {section === 'members' && (
            <div className="space-y-6">
              <form onSubmit={handleAddMember} className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-4">
                <h2 className="font-display text-2xl font-bold">Register New Member</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input value={mName} onChange={(e) => setMName(e.target.value)} placeholder="Full name *" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                  <input value={mMobile} onChange={(e) => setMMobile(e.target.value)} placeholder="Mobile *" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                  <input type="email" value={mEmail} onChange={(e) => setMEmail(e.target.value)} placeholder="Email *" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                  <input value={mGoal} onChange={(e) => setMGoal(e.target.value)} placeholder="Fitness goal" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                  <select value={mPlanId} onChange={(e) => setMPlanId(e.target.value)} className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white">
                    <option value="">Assign Plan (optional)</option>
                    {plans.map((p) => <option key={p.id} value={p.id}>{p.name} (₹{p.price})</option>)}
                  </select>
                  <select value={mTrainerId} onChange={(e) => setMTrainerId(e.target.value)} className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white">
                    <option value="">Assign Trainer (optional)</option>
                    {trainers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                  <input type="number" min={0} value={mPaid} onChange={(e) => setMPaid(e.target.value)} placeholder="Initial paid (₹)" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                  <input type="number" min={0} value={mPending} onChange={(e) => setMPending(e.target.value)} placeholder="Pending fee (₹)" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                </div>
                <button type="submit" className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505] hover:bg-[#E6BF00]">
                  Register Member
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search by name, ID, email, or mobile..."
                  className="flex-1 min-w-[220px] rounded-lg border border-[#262626] bg-[#111111] px-3.5 py-2 text-sm text-white"
                />
                <select
                  value={memberStatusFilter}
                  onChange={(e) => setMemberStatusFilter(e.target.value as 'ALL' | MemberStatus)}
                  className="rounded-lg border border-[#262626] bg-[#111111] px-3 py-2 text-sm text-white"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="EXPIRED">EXPIRED</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>

              <div className="rounded-xl border border-[#262626] bg-[#111111] overflow-x-auto">
                {filteredMembers.length === 0 ? (
                  <p className="p-6 text-sm text-[#A3A3A3]">No members found. Register your first member above.</p>
                ) : (
                  <table className="w-full text-xs text-left">
                    <thead className="border-b border-[#262626] text-[#A3A3A3]">
                      <tr>
                        <th className="py-3 px-4">ID</th>
                        <th className="py-3 px-4">Name</th>
                        <th className="py-3 px-4">Plan</th>
                        <th className="py-3 px-4">Expiry</th>
                        <th className="py-3 px-4 text-right">Pending</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#262626]">
                      {filteredMembers.map((m) => (
                        <tr key={m.id} className="hover:bg-[#181818]">
                          <td className="py-3 px-4 font-mono text-[#FFD400]">{m.memberCode}</td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-white">{m.fullName}</p>
                            <p className="text-[#A3A3A3]">{m.mobile}</p>
                          </td>
                          <td className="py-3 px-4">{m.planName || '—'}</td>
                          <td className="py-3 px-4 font-mono tabular-nums">{m.expiryDate}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">₹{m.pendingFee.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 font-mono">{m.status}</td>
                          <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => void updateMemberFields(profile, m.id, { status: m.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' }).then(loadAll)}
                              className="text-[#FFD400] hover:underline"
                            >
                              {m.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* ATTENDANCE */}
          {section === 'attendance' && (
            <div className="space-y-6">
              <form onSubmit={handleQrScanSubmit} className="rounded-xl border border-[#262626] bg-[#111111] p-6 flex flex-wrap gap-3 items-end">
                <div className="flex-1 min-w-[220px]">
                  <label htmlFor="qr-code-input" className="block text-xs text-[#A3A3A3] mb-1">
                    QR Member Code Check-In (Duplicate & Expiry Protected)
                  </label>
                  <input
                    id="qr-code-input"
                    value={scanCode}
                    onChange={(e) => setScanCode(e.target.value)}
                    placeholder="Scan or type e.g. VFC-2026-XXXX"
                    className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3.5 py-2.5 text-sm font-mono text-white"
                  />
                </div>
                <button type="submit" className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505] hover:bg-[#E6BF00]">
                  Verify & Check In
                </button>
              </form>

              <div className="rounded-xl border border-[#262626] bg-[#111111] p-6">
                <h2 className="font-display text-xl font-bold mb-3">Quick Manual Check-In</h2>
                <div className="flex flex-wrap gap-2">
                  {members.slice(0, 10).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => void handleCheckIn(m, 'MANUAL')}
                      className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-1.5 text-xs hover:border-[#FFD400]"
                    >
                      {m.fullName} ({m.memberCode})
                    </button>
                  ))}
                  {members.length === 0 && <p className="text-xs text-[#A3A3A3]">No members registered yet.</p>}
                </div>
              </div>

              <div className="rounded-xl border border-[#262626] bg-[#111111] overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#262626] text-[#A3A3A3]">
                    <tr>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Member</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4">Check-in</th>
                      <th className="py-3 px-4">Check-out</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#262626]">
                    {attendance.map((a) => (
                      <tr key={a.id}>
                        <td className="py-3 px-4 font-mono tabular-nums">{a.dateKey}</td>
                        <td className="py-3 px-4">{a.memberName} ({a.memberCode})</td>
                        <td className="py-3 px-4 font-mono">{a.method}</td>
                        <td className="py-3 px-4 font-mono">{a.checkInTime}</td>
                        <td className="py-3 px-4 font-mono">{a.checkOutTime || '—'}</td>
                        <td className="py-3 px-4 text-right">
                          {!a.checkOutTime && (
                            <button
                              type="button"
                              onClick={() => void checkoutAttendance(profile, a.id).then(loadAll)}
                              className="text-[#FFD400] hover:underline"
                            >
                              Check Out
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* MEMBERSHIP PLANS */}
          {section === 'plans' && (
            <div className="space-y-6">
              <form onSubmit={handleSavePlan} className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-4">
                <h2 className="font-display text-2xl font-bold">Create Membership Plan</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input value={pName} onChange={(e) => setPName(e.target.value)} placeholder="Plan name *" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                  <select value={pCategory} onChange={(e) => setPCategory(e.target.value as PlanRecord['category'])} className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white">
                    {['Monthly', 'Quarterly', 'Half-Yearly', 'Annual', 'Personal Training', 'Custom'].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <input type="number" min={0} value={pPrice} onChange={(e) => setPPrice(e.target.value)} placeholder="Price (INR) *" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                  <input type="number" min={1} value={pDays} onChange={(e) => setPDays(e.target.value)} placeholder="Duration days *" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                </div>
                <input value={pDesc} onChange={(e) => setPDesc(e.target.value)} placeholder="Plan description" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <input value={pBenefits} onChange={(e) => setPBenefits(e.target.value)} placeholder="Comma-separated benefits" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <button type="submit" className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505] hover:bg-[#E6BF00]">
                  Publish Plan
                </button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {plans.map((p) => (
                  <div key={p.id} className="rounded-xl border border-[#262626] bg-[#111111] p-5 flex flex-col justify-between">
                    <div>
                      <p className="text-xs text-[#FFD400]">{p.category} · {p.durationDays} days</p>
                      <h3 className="font-display text-2xl font-bold mt-1">{p.name}</h3>
                      <p className="font-mono text-2xl tabular-nums mt-2">₹{p.price.toLocaleString('en-IN')}</p>
                      <p className="text-xs text-[#A3A3A3] mt-2">{p.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deletePlan(profile, p.id, p.name).then(() => { onPublicDataChanged(); return loadAll(); })}
                      className="mt-4 text-xs text-red-400 hover:underline self-start"
                    >
                      Delete Plan
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PAYMENTS */}
          {section === 'payments' && (
            <div className="space-y-6">
              <form onSubmit={handleRecordPayment} className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-4">
                <h2 className="font-display text-2xl font-bold">Record Fee Payment / Refund</h2>
                <p className="text-xs text-[#A3A3A3]">
                  Cash and UPI payments record directly. Online Razorpay signature verification runs server-side at <span className="font-mono">/api/payments/razorpay/verify</span> when credentials are set.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <select value={payMemberId} onChange={(e) => setPayMemberId(e.target.value)} className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white">
                    <option value="">Select Member</option>
                    {members.map((m) => <option key={m.id} value={m.id}>{m.fullName} (Due ₹{m.pendingFee})</option>)}
                  </select>
                  <input type="number" min={1} value={payAmount} onChange={(e) => setPayAmount(e.target.value)} placeholder="Amount (₹)" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                  <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentRecord['method'])} className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white">
                    <option value="CASH">CASH</option>
                    <option value="UPI">UPI</option>
                    <option value="RAZORPAY">RAZORPAY</option>
                    <option value="ONLINE">ONLINE</option>
                  </select>
                  <select value={payType} onChange={(e) => setPayType(e.target.value as PaymentRecord['type'])} className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white">
                    <option value="PAYMENT">Full Payment</option>
                    <option value="PARTIAL">Partial Payment</option>
                    <option value="REFUND">Refund</option>
                  </select>
                  <input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="UPI / Ref #" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                </div>
                <button type="submit" className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505]">
                  Save Payment & Receipt
                </button>
              </form>

              <div className="rounded-xl border border-[#262626] bg-[#111111] overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#262626] text-[#A3A3A3]">
                    <tr>
                      <th className="py-3 px-4">Invoice</th>
                      <th className="py-3 px-4">Member</th>
                      <th className="py-3 px-4">Type / Method</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#262626]">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4 font-mono text-[#FFD400]">{p.invoiceNo}</td>
                        <td className="py-3 px-4">{p.memberName}</td>
                        <td className="py-3 px-4">{p.type} · {p.method}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">₹{p.amount.toLocaleString('en-IN')}</td>
                        <td className="py-3 px-4 text-right">
                          <button type="button" onClick={() => downloadPaymentReceiptPdf(p)} className="text-[#FFD400] hover:underline">
                            Download PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* RENEWALS */}
          {section === 'renewals' && (
            <div className="space-y-6">
              {whatsappFeedback && (
                <div className="rounded-lg border border-amber-700/70 bg-amber-950/30 px-4 py-3 text-xs text-amber-200">
                  {whatsappFeedback}
                </div>
              )}
              <div className="rounded-xl border border-[#262626] bg-[#111111] overflow-x-auto">
                <div className="px-5 py-4 border-b border-[#262626]">
                  <h2 className="font-display text-2xl font-bold">Upcoming & Expired Memberships</h2>
                </div>
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-[#262626] text-[#A3A3A3]">
                    <tr>
                      <th className="py-3 px-4">Member</th>
                      <th className="py-3 px-4">Expiry</th>
                      <th className="py-3 px-4">Reminder Template</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#262626]">
                    {members.map((m) => {
                      const rem = daysUntilExpiry(m.expiryDate, today);
                      const tpl = buildRenewalReminderTemplate(m.fullName, m.planName || 'Membership', m.expiryDate, rem);
                      return (
                        <tr key={m.id}>
                          <td className="py-3 px-4 font-semibold">{m.fullName}</td>
                          <td className="py-3 px-4 font-mono tabular-nums">{m.expiryDate} ({rem}d)</td>
                          <td className="py-3 px-4 text-[#A3A3A3]">{tpl.label}</td>
                          <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                            <button type="button" onClick={() => void handleExtendMembership(m, 30)} className="text-[#FFD400] hover:underline">
                              +30d
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setWsPrefill({ to: m.email, subject: tpl.subject, body: tpl.body });
                                setSection('workspace');
                              }}
                              className="text-white hover:underline"
                            >
                              Gmail
                            </button>
                            <button type="button" onClick={() => void handleWhatsAppAttempt(m, tpl.body)} className="text-[#A3A3A3] hover:text-white">
                              WhatsApp API
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="rounded-xl border border-[#262626] bg-[#111111] p-5">
                <h3 className="font-display text-xl font-bold mb-2">Renewal History ({renewals.length})</h3>
                {renewals.length === 0 ? <p className="text-xs text-[#A3A3A3]">No renewals recorded yet.</p> : (
                  <div className="divide-y divide-[#262626] text-xs">
                    {renewals.slice(0, 10).map((r) => (
                      <div key={r.id} className="py-2 flex justify-between">
                        <span>{r.memberName} · +{r.extensionDays}d ({r.previousExpiry} → {r.newExpiry})</span>
                        <span className="font-mono text-[#FFD400]">{r.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TRAINERS */}
          {section === 'trainers' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!tName.trim() || !tSpec.trim()) return;
                  await saveTrainer(profile, {
                    name: tName.trim(),
                    specialty: tSpec.trim(),
                    experienceYears: Number(tExp) || 3,
                    availability: tAvail.trim(),
                    active: true,
                    photoUrl: BRAND_IMAGES.trainerStrength,
                  });
                  setTName(''); setTSpec('');
                  onPublicDataChanged();
                  await loadAll();
                }}
                className="rounded-xl border border-[#262626] bg-[#111111] p-6 grid grid-cols-1 sm:grid-cols-4 gap-3"
              >
                <input value={tName} onChange={(e) => setTName(e.target.value)} placeholder="Trainer name" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <input value={tSpec} onChange={(e) => setTSpec(e.target.value)} placeholder="Specialty" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <input type="number" value={tExp} onChange={(e) => setTExp(e.target.value)} placeholder="Years exp" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <button type="submit" className="rounded-lg bg-[#FFD400] text-[#050505] font-bold text-sm py-2">Add Trainer</button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {trainers.map((t) => (
                  <div key={t.id} className="rounded-xl border border-[#262626] bg-[#111111] p-5">
                    <p className="font-display text-2xl font-bold">{t.name}</p>
                    <p className="text-xs text-[#FFD400]">{t.specialty} · {t.experienceYears} yrs</p>
                    <p className="text-xs text-[#A3A3A3] mt-2">{t.availability}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WORKOUTS */}
          {section === 'workouts' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const m = members.find((x) => x.id === woMemberId);
                  if (!m || !woTitle.trim()) return;
                  const [name, sets, reps, rest] = woExercise.split('|').map((s) => s.trim());
                  await saveWorkoutPlan(profile, {
                    memberId: m.id,
                    memberName: m.fullName,
                    ownerUid: m.ownerUid,
                    title: woTitle.trim(),
                    goal: 'Strength',
                    schedule: 'Mon / Wed / Fri',
                    exercises: [{ name: name || 'Lift', sets: sets || '4', reps: reps || '8', rest: rest || '90s' }],
                  });
                  setWoTitle('');
                  setNotice(`Saved workout plan for ${m.fullName}.`);
                  await loadAll();
                }}
                className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-3"
              >
                <h2 className="font-display text-2xl font-bold">Assign Workout Plan</h2>
                <select value={woMemberId} onChange={(e) => setWoMemberId(e.target.value)} className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white">
                  {members.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
                </select>
                <input value={woTitle} onChange={(e) => setWoTitle(e.target.value)} placeholder="Program title" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <input value={woExercise} onChange={(e) => setWoExercise(e.target.value)} placeholder="Exercise | Sets | Reps | Rest" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <button type="submit" className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505]">Save Workout</button>
              </form>
              <div className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-3">
                <h2 className="font-display text-2xl font-bold">Assigned Workout Plans ({workouts.length})</h2>
                {workouts.map((w) => (
                  <div key={w.id} className="p-3 rounded-lg border border-[#262626] bg-[#181818] text-xs">
                    <p className="font-semibold text-white">{w.title}</p>
                    <p className="text-[#A3A3A3]">{w.memberName} · {w.schedule}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DIETS */}
          {section === 'diets' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const m = members.find((x) => x.id === dMemberId);
                  if (!m || !dTitle.trim()) return;
                  const [mealName, timing, foods] = dMeal.split('|').map((s) => s.trim());
                  await saveDietPlan(profile, {
                    memberId: m.id,
                    memberName: m.fullName,
                    ownerUid: m.ownerUid,
                    title: dTitle.trim(),
                    dailyCalories: Number(dCalories) || 2200,
                    meals: [{ mealName: mealName || 'Meal', timing: timing || '8:00 AM', foods: foods || 'Balanced' }],
                  });
                  setDTitle('');
                  setNotice(`Saved diet plan for ${m.fullName}.`);
                  await loadAll();
                }}
                className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-3"
              >
                <h2 className="font-display text-2xl font-bold">Assign Diet Plan</h2>
                <select value={dMemberId} onChange={(e) => setDMemberId(e.target.value)} className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white">
                  {members.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
                </select>
                <input value={dTitle} onChange={(e) => setDTitle(e.target.value)} placeholder="Diet title" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <input type="number" value={dCalories} onChange={(e) => setDCalories(e.target.value)} placeholder="Daily calories" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <input value={dMeal} onChange={(e) => setDMeal(e.target.value)} placeholder="Meal | Timing | Foods" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <button type="submit" className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505]">Save Diet</button>
              </form>
              <div className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-3">
                <h2 className="font-display text-2xl font-bold">Assigned Diet Plans ({diets.length})</h2>
                {diets.map((d) => (
                  <div key={d.id} className="p-3 rounded-lg border border-[#262626] bg-[#181818] text-xs">
                    <p className="font-semibold text-white">{d.title}</p>
                    <p className="text-[#A3A3A3]">{d.memberName} · {d.dailyCalories} kcal</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ENQUIRIES */}
          {section === 'enquiries' && (
            <div className="rounded-xl border border-[#262626] bg-[#111111] overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#262626] text-[#A3A3A3]">
                  <tr>
                    <th className="py-3 px-4">Prospect</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">Plan / Goal</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262626]">
                  {enquiries.length === 0 ? (
                    <tr><td colSpan={5} className="py-6 px-4 text-[#A3A3A3]">No enquiries submitted yet.</td></tr>
                  ) : enquiries.map((enq) => (
                    <tr key={enq.id}>
                      <td className="py-3 px-4 font-semibold">{enq.fullName}</td>
                      <td className="py-3 px-4">{enq.mobile}<br /><span className="text-[#A3A3A3]">{enq.email}</span></td>
                      <td className="py-3 px-4">{enq.interestedPlan || '—'} · {enq.fitnessGoal || '—'}</td>
                      <td className="py-3 px-4 font-mono text-[#FFD400]">{enq.status}</td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <button type="button" onClick={() => void updateEnquiryStatus(profile, enq.id, 'CONTACTED').then(loadAll)} className="hover:underline">Contacted</button>
                        <button type="button" onClick={() => void updateEnquiryStatus(profile, enq.id, 'CONVERTED').then(loadAll)} className="text-[#FFD400] hover:underline">Convert</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ANNOUNCEMENTS */}
          {section === 'announcements' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!annTitle.trim() || !annBody.trim()) return;
                  await createAnnouncement(profile, {
                    title: annTitle.trim(),
                    body: annBody.trim(),
                    audience: 'ALL',
                    active: true,
                  });
                  setAnnTitle(''); setAnnBody('');
                  await loadAll();
                }}
                className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-3"
              >
                <h2 className="font-display text-2xl font-bold">Publish Announcement</h2>
                <input value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Title" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <textarea rows={3} value={annBody} onChange={(e) => setAnnBody(e.target.value)} placeholder="Message for members and staff" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <button type="submit" className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505]">Publish</button>
              </form>
              <div className="space-y-3">
                {announcements.map((a) => (
                  <div key={a.id} className="rounded-xl border border-[#262626] bg-[#111111] p-5">
                    <h3 className="font-semibold">{a.title}</h3>
                    <p className="text-xs text-[#A3A3A3] mt-1">{a.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REPORTS */}
          {section === 'reports' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                {
                  title: 'Members Directory',
                  desc: `${members.length} registered records`,
                  csv: () => exportRowsToCsv('members.csv', ['Code', 'Name', 'Mobile', 'Email', 'Plan', 'Expiry', 'Status', 'Pending'], members.map((m) => [m.memberCode, m.fullName, m.mobile, m.email, m.planName || '', m.expiryDate, m.status, m.pendingFee])),
                  pdf: () => exportTableToPdf('Member Directory Report', `Generated ${today}`, ['Code', 'Name', 'Plan', 'Expiry', 'Status', 'Pending'], members.map((m) => [m.memberCode, m.fullName, m.planName || '—', m.expiryDate, m.status, m.pendingFee]), 'members-report.pdf'),
                },
                {
                  title: 'Payments & Revenue',
                  desc: `${payments.length} transactions`,
                  csv: () => exportRowsToCsv('payments.csv', ['Invoice', 'Date', 'Member', 'Type', 'Method', 'Amount', 'Status'], payments.map((p) => [p.invoiceNo, p.dateKey, p.memberName, p.type, p.method, p.amount, p.status])),
                  pdf: () => exportTableToPdf('Revenue & Payments Report', `Generated ${today}`, ['Invoice', 'Date', 'Member', 'Method', 'Amount'], payments.map((p) => [p.invoiceNo, p.dateKey, p.memberName, p.method, p.amount]), 'revenue-report.pdf'),
                },
                {
                  title: 'Attendance Log',
                  desc: `${attendance.length} check-ins`,
                  csv: () => exportRowsToCsv('attendance.csv', ['Date', 'Member', 'Code', 'Method', 'CheckIn', 'CheckOut'], attendance.map((a) => [a.dateKey, a.memberName, a.memberCode, a.method, a.checkInTime, a.checkOutTime || ''])),
                  pdf: () => exportTableToPdf('Attendance Report', `Generated ${today}`, ['Date', 'Member', 'Method', 'In', 'Out'], attendance.map((a) => [a.dateKey, a.memberName, a.method, a.checkInTime, a.checkOutTime || '—']), 'attendance-report.pdf'),
                },
              ].map((rep) => (
                <div key={rep.title} className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-4">
                  <div>
                    <h3 className="font-display text-2xl font-bold">{rep.title}</h3>
                    <p className="text-xs text-[#A3A3A3] mt-1">{rep.desc}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={rep.csv} className="rounded-lg border border-[#262626] px-4 py-2 text-xs font-semibold hover:border-[#FFD400]">
                      Export CSV
                    </button>
                    <button type="button" onClick={rep.pdf} className="rounded-lg bg-[#FFD400] px-4 py-2 text-xs font-bold text-[#050505]">
                      Export PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* STAFF & RBAC */}
          {section === 'staff' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!sName.trim() || !sEmail.trim()) return;
                  await saveStaff(profile, { name: sName.trim(), email: sEmail.trim(), role: sRole, active: true });
                  setSName(''); setSEmail('');
                  await loadAll();
                }}
                className="rounded-xl border border-[#262626] bg-[#111111] p-6 grid grid-cols-1 sm:grid-cols-4 gap-3"
              >
                <input value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Staff name" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <input type="email" value={sEmail} onChange={(e) => setSEmail(e.target.value)} placeholder="Staff email" className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <select value={sRole} onChange={(e) => setSRole(e.target.value as StaffRecord['role'])} className="rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white">
                  <option value="RECEPTIONIST">RECEPTIONIST</option>
                  <option value="TRAINER">TRAINER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
                <button type="submit" className="rounded-lg bg-[#FFD400] text-[#050505] font-bold text-sm py-2">Add Staff</button>
              </form>
              <div className="rounded-xl border border-[#262626] bg-[#111111] divide-y divide-[#262626]">
                {staff.length === 0 ? <p className="p-6 text-xs text-[#A3A3A3]">No additional staff records yet.</p> : staff.map((s) => (
                  <div key={s.id} className="p-4 flex justify-between items-center text-sm">
                    <div>
                      <p className="font-semibold">{s.name}</p>
                      <p className="text-xs text-[#A3A3A3]">{s.email}</p>
                    </div>
                    <span className="font-mono text-xs text-[#FFD400]">{s.role}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WORKSPACE */}
          {section === 'workspace' && (
            <WorkspacePanel
              accessToken={accessToken}
              onReconnect={onReconnectWorkspace}
              isSigningIn={isSigningIn}
              defaultRecipient={wsPrefill.to}
              defaultSubject={wsPrefill.subject}
              defaultBody={wsPrefill.body}
            />
          )}

          {/* AI STUDIO */}
          {section === 'ai' && <AiStudioPanel />}

          {/* SECURITY */}
          {section === 'security' && <SecurityDashboard auditLogs={auditLogs} />}

          {/* SETTINGS */}
          {section === 'settings' && (
            <div className="space-y-6 max-w-2xl">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await savePublicSettings(profile, settings);
                  onPublicDataChanged();
                  setNotice('Gym settings saved to Firestore.');
                }}
                className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-4"
              >
                <h2 className="font-display text-2xl font-bold">Public Contact & Recovery Targets</h2>
                <input value={settings.gymName} onChange={(e) => setSettings({ ...settings, gymName: e.target.value })} placeholder="Gym name" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <input value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} placeholder="Tagline" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <input value={settings.phone || ''} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} placeholder="Phone" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <input value={settings.email || ''} onChange={(e) => setSettings({ ...settings, email: e.target.value })} placeholder="Public email" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <input value={settings.address || ''} onChange={(e) => setSettings({ ...settings, address: e.target.value })} placeholder="Address" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <input value={settings.openingHours || ''} onChange={(e) => setSettings({ ...settings, openingHours: e.target.value })} placeholder="Opening hours" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#A3A3A3] mb-1">RPO Target (minutes)</label>
                    <input type="number" value={settings.rpoMinutes || 60} onChange={(e) => setSettings({ ...settings, rpoMinutes: Number(e.target.value) })} className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#A3A3A3] mb-1">RTO Target (minutes)</label>
                    <input type="number" value={settings.rtoMinutes || 120} onChange={(e) => setSettings({ ...settings, rtoMinutes: Number(e.target.value) })} className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
                  </div>
                </div>
                <button type="submit" className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505]">Save Settings</button>
              </form>

              <div className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-3">
                <h3 className="font-display text-2xl font-bold">Layer 13 Backup Snapshot</h3>
                <p className="text-xs text-[#A3A3A3]">
                  Download an immediate JSON snapshot of loaded collections for disaster recovery verification. Automated scheduled Firestore backups (PITR) should also be enabled in the GCP Console.
                </p>
                <button type="button" onClick={handleExportBackupJson} className="rounded-lg border border-[#FFD400] px-4 py-2 text-xs font-semibold text-[#FFD400] hover:bg-[#FFD400] hover:text-[#050505] transition-colors">
                  Download JSON Backup Snapshot
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
