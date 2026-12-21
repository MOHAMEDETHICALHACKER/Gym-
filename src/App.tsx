import { useEffect, useState } from 'react';
import { PlanRecord } from './lib/domain';
import {
  googleSignIn,
  initAuth,
  logout,
  testConnection,
} from './lib/firebase';
import {
  ensureUserProfile,
  fetchPublicPlans,
  fetchPublicSettings,
  fetchPublicTrainers,
  GymSettingsRecord,
  TrainerRecord,
  UserProfileRecord,
} from './lib/gymStore';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MemberPortal } from './components/MemberPortal';
import { PublicPage, PublicSite } from './components/PublicSite';
import { TrainerPortal } from './components/TrainerPortal';

function AppShell() {
  const [activePage, setActivePage] = useState<PublicPage>('home');
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [publicPlans, setPublicPlans] = useState<PlanRecord[]>([]);
  const [publicTrainers, setPublicTrainers] = useState<TrainerRecord[]>([]);
  const [publicSettings, setPublicSettings] = useState<GymSettingsRecord | null>(null);
  const [loadingPublic, setLoadingPublic] = useState(true);

  const loadPublicCatalog = async () => {
    setLoadingPublic(true);
    try {
      const [plans, trainers, settings] = await Promise.all([
        fetchPublicPlans(),
        fetchPublicTrainers(),
        fetchPublicSettings(),
      ]);
      setPublicPlans(plans);
      setPublicTrainers(trainers);
      setPublicSettings(settings);
    } finally {
      setLoadingPublic(false);
    }
  };

  useEffect(() => {
    void testConnection();
    void loadPublicCatalog();

    const unsubscribe = initAuth(async (user, token) => {
      if (user) {
        try {
          const userProf = await ensureUserProfile(user);
          setProfile(userProf);
          setAccessToken(token);
        } catch (err) {
          console.error('Failed to resolve user profile:', err);
          setAuthNotice('Signed in, but could not load your user profile from Firestore.');
          setProfile(null);
        }
      } else {
        setProfile(null);
        setAccessToken(null);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const { user, accessToken: freshToken } = await googleSignIn();
      const userProf = await ensureUserProfile(user);
      setProfile(userProf);
      setAccessToken(freshToken);
    } catch (err) {
      console.error('Google sign-in failed:', err);
      setAuthNotice('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setProfile(null);
    setAccessToken(null);
    setActivePage('home');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="h-9 w-9 mx-auto rounded-full border-2 border-[#FFD400] border-t-transparent animate-spin" />
          <p className="text-xs text-[#A3A3A3] tracking-wide">Loading Vishy Fitness Centre...</p>
        </div>
      </div>
    );
  }

  // Authenticated role-based portal routing
  if (profile) {
    if (profile.role === 'ADMIN' || profile.role === 'RECEPTIONIST') {
      return (
        <AdminDashboard
          profile={profile}
          accessToken={accessToken}
          onReconnectWorkspace={() => void handleGoogleSignIn()}
          isSigningIn={isSigningIn}
          onLogout={() => void handleLogout()}
          onPublicDataChanged={() => void loadPublicCatalog()}
        />
      );
    }
    if (profile.role === 'TRAINER') {
      return (
        <TrainerPortal
          profile={profile}
          accessToken={accessToken}
          onReconnectWorkspace={() => void handleGoogleSignIn()}
          isSigningIn={isSigningIn}
          onLogout={() => void handleLogout()}
        />
      );
    }
    return <MemberPortal profile={profile} onLogout={() => void handleLogout()} />;
  }

  return (
    <PublicSite
      activePage={activePage}
      onNavigate={setActivePage}
      plans={publicPlans}
      trainers={publicTrainers}
      settings={publicSettings}
      loadingPublic={loadingPublic}
      onGoogleSignIn={() => void handleGoogleSignIn()}
      isSigningIn={isSigningIn}
      authNotice={authNotice}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
