import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, LogOut, RefreshCw } from 'lucide-react';
import {
  addDaysToDateKey,
  AttendanceRecord,
  daysUntilExpiry,
  MemberSummary,
  PaymentRecord,
} from '../lib/domain';
import {
  AnnouncementRecord,
  createRenewal,
  DietPlanRecord,
  fetchAnnouncements,
  fetchAttendance,
  fetchDietPlans,
  fetchMembers,
  fetchPayments,
  fetchWorkoutPlans,
  UserProfileRecord,
  WorkoutPlanRecord,
} from '../lib/gymStore';
import { downloadPaymentReceiptPdf } from '../lib/reports';
import { AiStudioPanel } from './AiStudioPanel';
import { BRAND_IMAGES } from './BrandAssets';

interface MemberPortalProps {
  profile: UserProfileRecord;
  onLogout: () => void;
}

export function MemberPortal({ profile, onLogout }: MemberPortalProps) {
  const [tab, setTab] = useState<'overview' | 'workouts' | 'diet' | 'payments' | 'attendance' | 'ai'>('overview');
  const [member, setMember] = useState<MemberSummary | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutPlanRecord[]>([]);
  const [diets, setDiets] = useState<DietPlanRecord[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [mList, att, pay, wo, di, ann] = await Promise.all([
        fetchMembers('MEMBER', profile.uid),
        fetchAttendance('MEMBER', profile.uid),
        fetchPayments('MEMBER', profile.uid),
        fetchWorkoutPlans('MEMBER', profile.uid),
        fetchDietPlans('MEMBER', profile.uid),
        fetchAnnouncements(),
      ]);
      setMember(mList[0] ?? null);
      setAttendance(att);
      setPayments(pay);
      setWorkouts(wo);
      setDiets(di);
      setAnnouncements(ann.filter((a) => a.audience === 'ALL' || a.audience === 'MEMBERS'));
    } catch (err) {
      setNotice(err instanceof Error ? 'Unable to refresh some portal records.' : 'Load error.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.uid]);

  const handleRenewalRequest = async () => {
    if (!member) return;
    const newExpiry = addDaysToDateKey(member.expiryDate, 30);
    await createRenewal(profile, member, 30, newExpiry, 0, 'REQUESTED');
    setNotice('Renewal request sent to the front desk. You will be notified upon approval.');
  };

  const remaining = member ? daysUntilExpiry(member.expiryDate) : null;

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <header className="h-16 border-b border-[#262626] bg-[#111111] px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <img src={BRAND_IMAGES.logo} alt="Vishy Fitness" className="h-8 w-8 rounded object-cover" />
          <span className="font-display text-xl font-bold truncate">
            VISHY <span className="text-[#FFD400]">MEMBER PORTAL</span>
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden sm:inline text-xs text-[#A3A3A3]">{profile.displayName}</span>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] px-3 py-1.5 text-xs font-medium hover:border-[#FFD400]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#262626] pb-3">
          {([
            ['overview', 'Overview & QR'],
            ['workouts', 'Workouts'],
            ['diet', 'Diet Plans'],
            ['payments', 'Payments'],
            ['attendance', 'Attendance'],
            ['ai', 'AI Coach'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === id ? 'bg-[#FFD400] text-[#050505]' : 'text-[#A3A3A3] hover:text-white hover:bg-[#111111]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {notice && (
          <div className="rounded-lg border border-emerald-700/60 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200">
            {notice}
          </div>
        )}

        {loading ? (
          <div className="h-48 rounded-xl bg-[#111111] border border-[#262626] animate-pulse" />
        ) : tab === 'overview' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="rounded-xl border border-[#262626] bg-[#111111] p-6">
                <h1 className="font-display text-3xl font-bold">Welcome, {profile.displayName}</h1>
                {!member ? (
                  <p className="mt-3 text-sm text-[#A3A3A3]">
                    Your Google account ({profile.email}) is signed in, but the gym desk has not linked a member profile UID to your account yet. Share your email with reception to activate your QR pass, attendance log, and plans.
                  </p>
                ) : (
                  <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-[#A3A3A3]">Status</p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[#FFD400]">{member.status}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A3A3A3]">Member ID</p>
                      <p className="mt-1 font-mono text-sm text-white">{member.memberCode}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A3A3A3]">Expiry</p>
                      <p className="mt-1 font-mono text-sm tabular-nums text-white">{member.expiryDate}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A3A3A3]">Pending Fee</p>
                      <p className="mt-1 font-mono text-sm tabular-nums text-white">₹{member.pendingFee.toLocaleString('en-IN')}</p>
                    </div>
                  </div>
                )}
                {member && (
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#262626]">
                    <p className="text-xs text-[#A3A3A3]">
                      Assigned Trainer: <span className="text-white">{member.trainerName || 'Not assigned yet'}</span>
                      {remaining !== null && ` · ${remaining >= 0 ? `${remaining} days left` : 'Expired'}`}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleRenewalRequest()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFD400] px-4 py-2 text-xs font-bold text-[#050505] hover:bg-[#E6BF00]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Request Renewal
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#262626] bg-[#111111] p-6">
                <h2 className="font-display text-2xl font-bold mb-3">Announcements</h2>
                {announcements.length === 0 ? (
                  <p className="text-xs text-[#A3A3A3]">No active announcements right now.</p>
                ) : (
                  <div className="divide-y divide-[#262626]">
                    {announcements.map((a) => (
                      <div key={a.id} className="py-3">
                        <p className="text-sm font-semibold text-white">{a.title}</p>
                        <p className="text-xs text-[#A3A3A3] mt-1">{a.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#262626] bg-[#111111] p-6 flex flex-col items-center text-center">
              <h2 className="font-display text-2xl font-bold">QR Attendance Pass</h2>
              <p className="text-xs text-[#A3A3A3] mt-1 mb-5">Scan at the Vishy Fitness front desk</p>
              <div className="bg-white p-4 rounded-xl">
                <QRCodeSVG value={member ? member.memberCode : profile.uid} size={172} />
              </div>
              <p className="mt-4 font-mono text-sm font-semibold text-[#FFD400]">
                {member ? member.memberCode : profile.uid.slice(0, 12)}
              </p>
            </div>
          </div>
        ) : tab === 'workouts' ? (
          <div className="space-y-4">
            {workouts.length === 0 ? (
              <p className="text-sm text-[#A3A3A3] rounded-xl border border-[#262626] bg-[#111111] p-6">
                No workout plans assigned yet. Ask your trainer to create one for you.
              </p>
            ) : workouts.map((w) => (
              <article key={w.id} className="rounded-xl border border-[#262626] bg-[#111111] p-6">
                <h2 className="font-display text-2xl font-bold">{w.title}</h2>
                <p className="text-xs text-[#FFD400] mt-1">{w.goal} · {w.schedule}</p>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="border-b border-[#262626] text-[#A3A3A3]">
                      <tr>
                        <th className="py-2 pr-4">Exercise</th>
                        <th className="py-2 px-4">Sets</th>
                        <th className="py-2 px-4">Reps</th>
                        <th className="py-2 px-4">Rest</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#262626]">
                      {w.exercises.map((ex, i) => (
                        <tr key={i}>
                          <td className="py-2 pr-4 text-white">{ex.name}</td>
                          <td className="py-2 px-4 font-mono">{ex.sets}</td>
                          <td className="py-2 px-4 font-mono">{ex.reps}</td>
                          <td className="py-2 px-4 font-mono">{ex.rest}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {w.instructions && <p className="mt-4 text-xs text-[#A3A3A3]">{w.instructions}</p>}
              </article>
            ))}
          </div>
        ) : tab === 'diet' ? (
          <div className="space-y-4">
            {diets.length === 0 ? (
              <p className="text-sm text-[#A3A3A3] rounded-xl border border-[#262626] bg-[#111111] p-6">
                No diet plans assigned yet.
              </p>
            ) : diets.map((d) => (
              <article key={d.id} className="rounded-xl border border-[#262626] bg-[#111111] p-6">
                <h2 className="font-display text-2xl font-bold">{d.title}</h2>
                {d.dailyCalories && (
                  <p className="text-xs text-[#FFD400] mt-1 font-mono">{d.dailyCalories} kcal / day target</p>
                )}
                <div className="mt-4 divide-y divide-[#262626]">
                  {d.meals.map((m, i) => (
                    <div key={i} className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1 text-xs">
                      <span className="font-semibold text-white">{m.mealName} · {m.timing}</span>
                      <span className="text-[#D4D4D4]">{m.foods}</span>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        ) : tab === 'payments' ? (
          <div className="rounded-xl border border-[#262626] bg-[#111111] overflow-x-auto">
            {payments.length === 0 ? (
              <p className="p-6 text-sm text-[#A3A3A3]">No payments recorded yet.</p>
            ) : (
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#262626] text-[#A3A3A3]">
                  <tr>
                    <th className="py-3 px-4">Invoice</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262626]">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4 font-mono text-[#FFD400]">{p.invoiceNo}</td>
                      <td className="py-3 px-4 font-mono tabular-nums">{p.dateKey}</td>
                      <td className="py-3 px-4">{p.method}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">₹{p.amount.toLocaleString('en-IN')}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => downloadPaymentReceiptPdf(p)}
                          className="inline-flex items-center gap-1 text-[#FFD400] hover:underline"
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : tab === 'attendance' ? (
          <div className="rounded-xl border border-[#262626] bg-[#111111] overflow-x-auto">
            {attendance.length === 0 ? (
              <p className="p-6 text-sm text-[#A3A3A3]">No attendance check-ins recorded yet.</p>
            ) : (
              <table className="w-full text-xs text-left">
                <thead className="border-b border-[#262626] text-[#A3A3A3]">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Check-in</th>
                    <th className="py-3 px-4">Check-out</th>
                    <th className="py-3 px-4">Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262626]">
                  {attendance.map((a) => (
                    <tr key={a.id}>
                      <td className="py-3 px-4 font-mono tabular-nums">{a.dateKey}</td>
                      <td className="py-3 px-4 font-mono">{a.checkInTime}</td>
                      <td className="py-3 px-4 font-mono text-[#A3A3A3]">{a.checkOutTime || '—'}</td>
                      <td className="py-3 px-4">{a.method}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          <AiStudioPanel />
        )}
      </main>
    </div>
  );
}
