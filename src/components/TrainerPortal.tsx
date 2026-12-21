import { FormEvent, useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { MemberSummary } from '../lib/domain';
import {
  DietPlanRecord,
  fetchDietPlans,
  fetchMembers,
  fetchWorkoutPlans,
  saveDietPlan,
  saveWorkoutPlan,
  UserProfileRecord,
  WorkoutPlanRecord,
} from '../lib/gymStore';
import { AiStudioPanel } from './AiStudioPanel';
import { BRAND_IMAGES } from './BrandAssets';
import { WorkspacePanel } from './WorkspacePanel';

interface TrainerPortalProps {
  profile: UserProfileRecord;
  accessToken: string | null;
  onReconnectWorkspace: () => void;
  isSigningIn: boolean;
  onLogout: () => void;
}

export function TrainerPortal({
  profile,
  accessToken,
  onReconnectWorkspace,
  isSigningIn,
  onLogout,
}: TrainerPortalProps) {
  const [tab, setTab] = useState<'members' | 'workouts' | 'diets' | 'workspace' | 'ai'>('members');
  const [members, setMembers] = useState<MemberSummary[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutPlanRecord[]>([]);
  const [diets, setDiets] = useState<DietPlanRecord[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [woTitle, setWoTitle] = useState('');
  const [woGoal, setWoGoal] = useState('Hypertrophy');
  const [woExercise, setWoExercise] = useState('Barbell Squat | 4 | 8 | 90s');
  const [dietTitle, setDietTitle] = useState('');
  const [dietCalories, setDietCalories] = useState('2400');
  const [dietMeal, setDietMeal] = useState('Breakfast | 8:00 AM | Eggs, oats, fruit');

  useEffect(() => {
    void Promise.all([
      fetchMembers('TRAINER', profile.uid),
      fetchWorkoutPlans('TRAINER', profile.uid),
      fetchDietPlans('TRAINER', profile.uid),
    ]).then(([m, w, d]) => {
      setMembers(m);
      setWorkouts(w);
      setDiets(d);
      if (m[0]) setSelectedMemberId(m[0].id);
    });
  }, [profile.uid]);

  const handleSaveWorkout = async (e: FormEvent) => {
    e.preventDefault();
    const target = members.find((m) => m.id === selectedMemberId);
    if (!target || !woTitle.trim()) return;
    const [name, sets, reps, rest] = woExercise.split('|').map((s) => s.trim());
    await saveWorkoutPlan(profile, {
      memberId: target.id,
      memberName: target.fullName,
      ownerUid: target.ownerUid,
      title: woTitle.trim(),
      goal: woGoal,
      schedule: 'Mon / Wed / Fri',
      exercises: [{ name: name || 'Squat', sets: sets || '3', reps: reps || '10', rest: rest || '60s' }],
    });
    setNotice(`Assigned workout "${woTitle}" to ${target.fullName}.`);
    setWoTitle('');
    setWorkouts(await fetchWorkoutPlans('TRAINER', profile.uid));
  };

  const handleSaveDiet = async (e: FormEvent) => {
    e.preventDefault();
    const target = members.find((m) => m.id === selectedMemberId);
    if (!target || !dietTitle.trim()) return;
    const [mealName, timing, foods] = dietMeal.split('|').map((s) => s.trim());
    await saveDietPlan(profile, {
      memberId: target.id,
      memberName: target.fullName,
      ownerUid: target.ownerUid,
      title: dietTitle.trim(),
      dailyCalories: Number(dietCalories) || 2200,
      meals: [{ mealName: mealName || 'Meal 1', timing: timing || '8:00 AM', foods: foods || 'Balanced plate' }],
    });
    setNotice(`Assigned diet plan "${dietTitle}" to ${target.fullName}.`);
    setDietTitle('');
    setDiets(await fetchDietPlans('TRAINER', profile.uid));
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <header className="h-16 border-b border-[#262626] bg-[#111111] px-4 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <img src={BRAND_IMAGES.logo} alt="Vishy Fitness" className="h-8 w-8 rounded object-cover" />
          <span className="font-display text-xl font-bold">
            VISHY <span className="text-[#FFD400]">TRAINER PORTAL</span>
          </span>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#262626] px-3 py-1.5 text-xs font-medium hover:border-[#FFD400]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </header>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-wrap gap-2 border-b border-[#262626] pb-3">
          {([
            ['members', 'Assigned Members'],
            ['workouts', 'Workout Plans'],
            ['diets', 'Diet Plans'],
            ['workspace', 'Gmail & Calendar'],
            ['ai', 'AI Planner'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold ${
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

        {tab === 'members' && (
          <div className="rounded-xl border border-[#262626] bg-[#111111] p-6">
            <h1 className="font-display text-3xl font-bold mb-4">Your Assigned Clients</h1>
            {members.length === 0 ? (
              <p className="text-sm text-[#A3A3A3]">No members are assigned to your trainer UID yet.</p>
            ) : (
              <div className="divide-y divide-[#262626]">
                {members.map((m) => (
                  <div key={m.id} className="py-3 flex justify-between items-center text-sm">
                    <div>
                      <p className="font-semibold text-white">{m.fullName}</p>
                      <p className="text-xs text-[#A3A3A3]">{m.memberCode} · {m.fitnessGoal || 'General Fitness'}</p>
                    </div>
                    <span className="font-mono text-xs text-[#FFD400]">{m.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'workouts' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleSaveWorkout} className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold">Create Workout Plan</h2>
              <select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white"
              >
                {members.length === 0 && <option value="">No assigned members</option>}
                {members.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
              </select>
              <input value={woTitle} onChange={(e) => setWoTitle(e.target.value)} placeholder="Plan title" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
              <input value={woGoal} onChange={(e) => setWoGoal(e.target.value)} placeholder="Goal" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
              <input value={woExercise} onChange={(e) => setWoExercise(e.target.value)} placeholder="Name | Sets | Reps | Rest" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
              <button type="submit" disabled={!selectedMemberId} className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505] disabled:opacity-50">
                Assign Workout
              </button>
            </form>
            <div className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-3">
              <h2 className="font-display text-2xl font-bold">Assigned Workouts</h2>
              {workouts.length === 0 ? <p className="text-xs text-[#A3A3A3]">None yet.</p> : workouts.map((w) => (
                <div key={w.id} className="p-3 rounded-lg bg-[#181818] border border-[#262626]">
                  <p className="text-sm font-semibold">{w.title}</p>
                  <p className="text-xs text-[#A3A3A3]">{w.memberName} · {w.goal}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'diets' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleSaveDiet} className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold">Create Diet Plan</h2>
              <select value={selectedMemberId} onChange={(e) => setSelectedMemberId(e.target.value)} className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white">
                {members.length === 0 && <option value="">No assigned members</option>}
                {members.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
              </select>
              <input value={dietTitle} onChange={(e) => setDietTitle(e.target.value)} placeholder="Diet plan title" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
              <input type="number" value={dietCalories} onChange={(e) => setDietCalories(e.target.value)} placeholder="Daily calories" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
              <input value={dietMeal} onChange={(e) => setDietMeal(e.target.value)} placeholder="Meal | Timing | Foods" className="w-full rounded-lg border border-[#262626] bg-[#181818] px-3 py-2 text-sm text-white" />
              <button type="submit" disabled={!selectedMemberId} className="rounded-lg bg-[#FFD400] px-5 py-2.5 text-sm font-bold text-[#050505] disabled:opacity-50">
                Assign Diet Plan
              </button>
            </form>
            <div className="rounded-xl border border-[#262626] bg-[#111111] p-6 space-y-3">
              <h2 className="font-display text-2xl font-bold">Assigned Diets</h2>
              {diets.length === 0 ? <p className="text-xs text-[#A3A3A3]">None yet.</p> : diets.map((d) => (
                <div key={d.id} className="p-3 rounded-lg bg-[#181818] border border-[#262626]">
                  <p className="text-sm font-semibold">{d.title}</p>
                  <p className="text-xs text-[#A3A3A3]">{d.memberName} · {d.dailyCalories} kcal</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'workspace' && (
          <WorkspacePanel
            accessToken={accessToken}
            onReconnect={onReconnectWorkspace}
            isSigningIn={isSigningIn}
          />
        )}

        {tab === 'ai' && <AiStudioPanel />}
      </main>
    </div>
  );
}
