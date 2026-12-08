import { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  ClipboardCheck,
  Dumbbell,
  Flame,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquare,
  Shield,
  UserPlus,
} from 'lucide-react';
import { AdminPortal } from './components/AdminPortal';
import { MemberDashboard, MemberTab } from './components/MemberDashboard';
import { MemberLogin } from './components/MemberLogin';
import { PublicPortal } from './components/PublicPortal';
import { RegistrationCheckout } from './components/RegistrationCheckout';
import { TrainerPortal } from './components/TrainerPortal';
import { api, PublicPortalData } from './lib/api';
import { MembershipPlanId, PublicMemberProfile } from './types/gym';

type PublicView = 'portal' | 'register' | 'login' | 'admin' | 'trainer';

export default function App() {
  const [portal, setPortal] = useState<PublicPortalData | null>(null);
  const [loadingPortal, setLoadingPortal] = useState(true);
  const [portalError, setPortalError] = useState<string | null>(null);

  const initialUrlParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const initialViewParam = initialUrlParams?.get('view');
  const initialView: PublicView =
    initialViewParam === 'register' ||
    initialViewParam === 'login' ||
    initialViewParam === 'admin' ||
    initialViewParam === 'trainer' ||
    initialViewParam === 'portal'
      ? initialViewParam
      : 'portal';
  const isJoomlaEmbed = initialUrlParams?.get('embed') === 'joomla';

  const [publicView, setPublicView] = useState<PublicView>(initialView);
  const [selectedPlanId, setSelectedPlanId] = useState<MembershipPlanId>('elite');
  const [loginPrefillEmail, setLoginPrefillEmail] = useState('');
  const [loginPrefillCode, setLoginPrefillCode] = useState('');

  // Auth session tokens kept strictly in React memory (never localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [member, setMember] = useState<PublicMemberProfile | null>(null);
  const [memberTab, setMemberTab] = useState<MemberTab>('dashboard');

  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [trainerToken, setTrainerToken] = useState<string | null>(null);

  const loadPortal = useCallback(() => {
    api
      .getPortal()
      .then((data) => {
        setPortal(data);
        setLoadingPortal(false);
      })
      .catch((err) => {
        setPortalError(err?.message || 'Gagal memuat informasi portal.');
        setLoadingPortal(false);
      });
  }, []);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  function handleStartRegistration(planId: MembershipPlanId = 'elite') {
    setSelectedPlanId(planId);
    setPublicView('register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleGoToLogin(email = '', code = '') {
    if (email) setLoginPrefillEmail(email);
    if (code) setLoginPrefillCode(code);
    setPublicView('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleGoToAdmin() {
    setAuthToken(null);
    setMember(null);
    setTrainerToken(null);
    setPublicView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleGoToTrainer() {
    setAuthToken(null);
    setMember(null);
    setAdminToken(null);
    setPublicView('trainer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleAuthenticated(token: string, loggedMember: PublicMemberProfile) {
    setAdminToken(null);
    setTrainerToken(null);
    setAuthToken(token);
    setMember(loggedMember);
    setMemberTab('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLogout() {
    setAuthToken(null);
    setMember(null);
    setPublicView('portal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function scrollToSection(id: string) {
    if (publicView !== 'portal') {
      setPublicView('portal');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  }

  const isLoggedIn = Boolean(authToken && member);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* TOP BAR CONTRACT: 3 ZONES (Wordmark — 4 single-line links — 1 primary CTA) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => (isLoggedIn ? setMemberTab('dashboard') : setPublicView('portal'))}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Kineta Coach
          </button>

          {/* Zone 2: 4 concise single-line nav links (desktop) */}
          {!isLoggedIn ? (
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <button
                type="button"
                onClick={() => scrollToSection('beranda')}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Beranda
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('program')}
                className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Program
              </button>
              <button
                type="button"
                onClick={() => handleGoToLogin()}
                className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  publicView === 'login' ? 'text-orange-600 font-semibold' : ''
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={handleGoToAdmin}
                className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  publicView === 'admin' ? 'text-orange-600 font-semibold' : ''
                }`}
              >
                Admin
              </button>
            </nav>
          ) : (
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              {(
                [
                  { id: 'dashboard', label: 'Ringkasan' },
                  { id: 'aktivitas', label: 'Aktivitas' },
                  { id: 'latihan', label: 'Latihan' },
                  { id: 'analisis', label: 'Intervensi' },
                  { id: 'coach', label: 'Coach' },
                ] as { id: MemberTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMemberTab(tab.id)}
                  className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    memberTab === tab.id
                      ? 'text-orange-600 font-semibold underline underline-offset-4'
                      : 'hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          )}

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center shrink-0">
            {!isLoggedIn ? (
              <button
                type="button"
                onClick={() =>
                  publicView === 'register' ? handleGoToLogin() : handleStartRegistration('elite')
                }
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {publicView === 'register' ? 'Login Member' : 'Daftar Member'}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4">
        {loadingPortal ? (
          <div className="py-20 text-center space-y-3">
            <Dumbbell className="w-7 h-7 text-orange-600 mx-auto animate-pulse" />
            <p className="text-sm text-slate-600">Memuat portal Kineta Coach...</p>
          </div>
        ) : portalError || !portal ? (
          <div className="max-w-md mx-auto my-12 p-6 rounded-2xl bg-white border border-red-200 text-center space-y-3">
            <p className="font-display font-bold text-slate-900">Gagal Memuat Portal</p>
            <p className="text-sm text-red-600">{portalError}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
            >
              Muat Ulang
            </button>
          </div>
        ) : isLoggedIn && authToken && member ? (
          <MemberDashboard
            token={authToken}
            member={member}
            videoRecommendations={portal.videoRecommendations || []}
            activeTab={memberTab}
            onChangeTab={setMemberTab}
            onMemberUpdated={setMember}
          />
        ) : publicView === 'admin' ? (
          <AdminPortal
            adminToken={adminToken}
            onAdminAuthenticated={(t) => {
              setTrainerToken(null);
              setAdminToken(t);
            }}
            onAdminLogout={() => {
              setAdminToken(null);
              setPublicView('portal');
            }}
            onBackHome={() => setPublicView('portal')}
            onGoToTrainer={handleGoToTrainer}
            onPortalContentUpdated={loadPortal}
          />
        ) : publicView === 'trainer' ? (
          <TrainerPortal
            trainerToken={trainerToken}
            onTrainerAuthenticated={(t) => {
              setAdminToken(null);
              setAuthToken(null);
              setMember(null);
              setTrainerToken(t);
            }}
            onTrainerLogout={() => {
              setTrainerToken(null);
              setPublicView('portal');
            }}
            onBackHome={() => setPublicView('portal')}
            onGoToAdmin={handleGoToAdmin}
            onPortalContentUpdated={loadPortal}
          />
        ) : publicView === 'register' ? (
          <RegistrationCheckout
            plans={portal.plans}
            initialPlanId={selectedPlanId}
            onSuccessGoToLogin={(em, code) => handleGoToLogin(em, code)}
            onBackHome={() => setPublicView('portal')}
          />
        ) : publicView === 'login' ? (
          <MemberLogin
            prefillEmail={loginPrefillEmail}
            prefillCode={loginPrefillCode}
            onAuthenticated={handleAuthenticated}
            onGoToRegister={() => handleStartRegistration('elite')}
            onGoToAdmin={handleGoToAdmin}
            onGoToTrainer={handleGoToTrainer}
          />
        ) : (
          <PublicPortal
            portal={portal}
            onStartRegistration={handleStartRegistration}
            onGoToLogin={() => handleGoToLogin()}
          />
        )}
      </main>

      {/* DESKTOP FOOTER (hidden when embedded inside Joomla wrapper) */}
      {!isJoomlaEmbed && (
        <footer className="hidden md:block border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Kineta Coach · Personal Trainer & Virtual Gym Studio</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => scrollToSection('program')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Program
            </button>
            <button
              type="button"
              onClick={() => handleStartRegistration('elite')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Pendaftaran
            </button>
            <button
              type="button"
              onClick={() => handleGoToLogin()}
              className="hover:text-slate-900 cursor-pointer"
            >
              Portal Member
            </button>
            <button
              type="button"
              onClick={handleGoToTrainer}
              className="hover:text-slate-900 cursor-pointer"
            >
              Portal Pelatih
            </button>
            <button
              type="button"
              onClick={handleGoToAdmin}
              className="hover:text-slate-900 cursor-pointer"
            >
              Laman Admin
            </button>
          </div>
        </div>
      </footer>
      )}

      {/* ANDROID MATERIAL 3 STYLE MOBILE BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Navigasi seluler Android"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
      >
        {!isLoggedIn ? (
          <div className="grid grid-cols-5 h-16 items-center px-1">
            {[
              {
                id: 'portal' as const,
                label: 'Beranda',
                Icon: Home,
                active: publicView === 'portal',
                onClick: () => {
                  setPublicView('portal');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                },
              },
              {
                id: 'program' as const,
                label: 'Program',
                Icon: Dumbbell,
                active: false,
                onClick: () => scrollToSection('program'),
              },
              {
                id: 'register' as const,
                label: 'Daftar',
                Icon: UserPlus,
                active: publicView === 'register',
                onClick: () => handleStartRegistration('elite'),
              },
              {
                id: 'login' as const,
                label: 'Masuk',
                Icon: LogIn,
                active: publicView === 'login',
                onClick: () => handleGoToLogin(),
              },
              {
                id: 'admin' as const,
                label: 'Admin',
                Icon: Shield,
                active: publicView === 'admin',
                onClick: handleGoToAdmin,
              },
            ].map(({ id, label, Icon, active, onClick }) => (
              <button
                key={id}
                type="button"
                onClick={onClick}
                className={`min-h-[44px] flex flex-col items-center justify-center transition-transform active:scale-95 cursor-pointer ${
                  active ? 'text-orange-700' : 'text-slate-500'
                }`}
              >
                <span
                  className={`px-3 py-0.5 rounded-2xl transition-colors ${
                    active ? 'bg-orange-100 text-orange-700' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-medium tracking-tight mt-0.5">{label}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-5 h-16 items-center px-1">
            {(
              [
                { id: 'dashboard', label: 'Ringkasan', Icon: LayoutDashboard },
                { id: 'aktivitas', label: 'Aktivitas', Icon: Flame },
                { id: 'latihan', label: 'Latihan', Icon: ClipboardCheck },
                { id: 'analisis', label: 'Intervensi', Icon: Camera },
                { id: 'coach', label: 'Coach', Icon: MessageSquare },
              ] as { id: MemberTab; label: string; Icon: typeof Home }[]
            ).map(({ id, label, Icon }) => {
              const active = memberTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMemberTab(id)}
                  className={`min-h-[44px] flex flex-col items-center justify-center transition-transform active:scale-95 cursor-pointer ${
                    active ? 'text-orange-700' : 'text-slate-500'
                  }`}
                >
                  <span
                    className={`px-3.5 py-0.5 rounded-2xl transition-colors ${
                      active ? 'bg-orange-100 text-orange-700' : ''
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-[11px] font-medium tracking-tight mt-0.5">{label}</span>
                </button>
              );
            })}
          </div>
        )}
      </nav>
    </div>
  );
}
