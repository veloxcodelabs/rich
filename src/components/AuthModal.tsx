import React, { useState } from 'react';
import {
  X,
  Crown,
  ShieldCheck,
  Lock,
  Mail,
  KeyRound,
  FileCheck2,
} from 'lucide-react';
import { MemberProfile, Gender } from '../types';
import { requestPasscodeReset, signInWithPasscode, signUpWithPasscode } from '../lib/auth';
import { PASSCODE_MIN_LENGTH, validateLogin, validateRegister, type FieldErrors } from '../lib/validation';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
  onLoginSuccess: (userProfile: MemberProfile) => void;
  onDemoLogin: (persona: MemberProfile) => void;
  demoPersonas: MemberProfile[];
}

const PRESET_AVATARS = [
  {
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
    gender: 'male' as Gender,
    label: 'Gentleman I',
  },
  {
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
    gender: 'male' as Gender,
    label: 'Gentleman II',
  },
  {
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80',
    gender: 'female' as Gender,
    label: 'Lady I',
  },
  {
    url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80',
    gender: 'female' as Gender,
    label: 'Lady II',
  },
];

const inputClass = (invalid: boolean, extra = '') =>
  `w-full rounded-sm border bg-[#151515] text-xs text-[#e0e0e0] focus:outline-none placeholder-[#555555] ${extra} ${
    invalid ? 'border-rose-500/80' : 'border-[#333333] focus:border-[#d4af37]'
  }`;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-[11px] text-rose-300">
      {message}
    </p>
  );
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
  onLoginSuccess,
  onDemoLogin,
  demoPersonas,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);

  React.useEffect(() => {
    setMode(initialMode);
  }, [initialMode, isOpen]);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginErrors, setLoginErrors] = useState<FieldErrors>({});

  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotNotice, setForgotNotice] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const [regName, setRegName] = useState('');
  const [regAge, setRegAge] = useState('28');
  const [regGender, setRegGender] = useState<Gender>('female');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regCity, setRegCity] = useState('Monaco');
  const [regProfession, setRegProfession] = useState('High Jewelry Curator & Private Investor');
  const [regCompany, setRegCompany] = useState('Maison Privée Geneva');
  const [regEducation] = useState('Sorbonne & GIA London');
  const [regHeadline] = useState('Living between Monte Carlo, St. Moritz & Milan');
  const [regBio, setRegBio] = useState(
    'Curator of rare gems and contemporary art. Passionate about superyacht regattas, Michelin-starred gastronomy, and private opera galas.',
  );
  const [regIdealDate] = useState(
    "Sunset Dom Pérignon on a Riva yacht cruising the Cap d'Antibes followed by dinner at Mirazur.",
  );
  const [regNetWorth, setRegNetWorth] = useState('$10M - $25M Verified');
  const [regPhoto, setRegPhoto] = useState(PRESET_AVATARS[2].url);
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState('');
  const [regErrors, setRegErrors] = useState<FieldErrors>({});
  const [confirmEmail, setConfirmEmail] = useState('');

  if (!isOpen) return null;

  const switchMode = (next: 'login' | 'register' | 'forgot') => {
    setMode(next);
    setLoginError('');
    setRegError('');
    setForgotError('');
    setForgotNotice('');
    setLoginErrors({});
    setRegErrors({});
  };

  const handleLoginSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const errors = validateLogin({ email: loginEmail, passcode: loginPassword });
    setLoginErrors(errors);
    setLoginError('');
    if (Object.keys(errors).length > 0) return;

    setLoginLoading(true);
    const result = await signInWithPasscode(loginEmail, loginPassword);
    setLoginLoading(false);
    if ('message' in result) {
      setLoginError(result.message);
      return;
    }
    onLoginSuccess(result.profile);
    onClose();
  };

  const handleForgotSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const emailError = validateLogin({ email: forgotEmail, passcode: 'placeholder' }).email;
    setForgotError(emailError || '');
    setForgotNotice('');
    if (emailError) return;

    setForgotLoading(true);
    const message = await requestPasscodeReset(forgotEmail);
    setForgotLoading(false);
    if (message) {
      setForgotError(message);
      return;
    }
    setForgotNotice(
      `If ${forgotEmail.trim()} has a membership, a reset link is on its way. Open it to return to rich.martitony.com and choose a new passcode. Use the same browser you used to request the link.`,
    );
  };

  const handleRegisterSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const errors = validateRegister({
      name: regName,
      email: regEmail,
      passcode: regPassword,
      age: regAge,
    });
    setRegErrors(errors);
    setRegError('');
    setConfirmEmail('');
    if (Object.keys(errors).length > 0) return;

    setRegLoading(true);
    const result = await signUpWithPasscode(regEmail, regPassword, {
      fullName: regName.trim(),
      cohort: regGender,
      age: Number(regAge),
      residence: regCity,
      assetTier: regNetWorth,
      profession: regProfession,
      enterprise: regCompany,
      education: regEducation,
      headline: regHeadline,
      bio: regBio,
      idealDate: regIdealDate,
      portraitUrl: regPhoto,
    });
    setRegLoading(false);

    if (result.status === 'error') {
      setRegError(result.message);
      return;
    }
    if (result.status === 'signed-in') {
      onLoginSuccess(result.profile);
      onClose();
      return;
    }
    setConfirmEmail(result.email);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-xl rounded-xl border border-[#222222] bg-[#0d0d0d] shadow-2xl p-6 sm:p-8 overflow-hidden my-auto max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-[#151515] text-[#888888] hover:text-white border border-[#333333] transition-all"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="space-y-1 text-center pb-5 border-b border-[#222222]">
          <div className="inline-flex items-center space-x-2 rounded-sm border border-[#d4af37]/40 bg-[#151515] px-3 py-1 text-xs font-semibold uppercase tracking-widest text-[#d4af37]">
            <Crown className="h-3.5 w-3.5" />
            <span>AURA PRIVÉ ADMISSIONS</span>
          </div>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#ffffff] uppercase tracking-wider mt-1">
            {mode === 'login' ? 'Private Member Access' : mode === 'forgot' ? 'Reset your passcode' : 'Apply for VIP Membership'}
          </h2>
          <p className="text-xs text-[#888888] max-w-md mx-auto">
            {mode === 'login'
              ? 'Enter the email and passcode for the membership registered to this account.'
              : mode === 'forgot'
                ? 'We will email a reset link that returns you to rich.martitony.com.'
                : 'Submit your credentials for committee review. Confirm the email before your first sign-in.'}
          </p>
        </div>

        {mode !== 'forgot' && (
          <div className="mt-5 flex rounded-sm border border-[#222222] bg-[#050505] p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`flex-1 py-2 text-xs font-semibold uppercase tracking-widest transition-all rounded-sm ${
                mode === 'login'
                  ? 'bg-[#151515] border border-[#d4af37]/50 text-[#d4af37] shadow-sm'
                  : 'text-[#888888] hover:text-white'
              }`}
            >
              Member Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`flex-1 py-2 text-xs font-semibold uppercase tracking-widest transition-all rounded-sm ${
                mode === 'register'
                  ? 'bg-gradient-to-tr from-[#c5a059] to-[#8e6e3d] text-white font-bold shadow-sm'
                  : 'text-[#888888] hover:text-white'
              }`}
            >
              Apply for Membership
            </button>
          </div>
        )}

        {mode === 'login' && (
          <div className="mt-6 space-y-6">
            <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="login-email" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1.5">
                  Member Email
                </label>
                <div className="relative">
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="e.g. alexander.vance@auraprive.club"
                    value={loginEmail}
                    aria-invalid={Boolean(loginErrors.email)}
                    aria-describedby={loginErrors.email ? 'login-email-error' : undefined}
                    onChange={(event) => {
                      setLoginEmail(event.target.value);
                      setLoginErrors((current) => ({ ...current, email: undefined }));
                      setLoginError('');
                    }}
                    className={inputClass(Boolean(loginErrors.email), 'pl-9 pr-3.5 py-2.5')}
                  />
                  <Mail className="h-4 w-4 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
                <FieldError id="login-email-error" message={loginErrors.email} />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-passcode" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888]">
                    Confidential Passcode
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(loginEmail);
                      switchMode('forgot');
                    }}
                    className="text-[10px] uppercase tracking-wider text-[#d4af37] hover:underline"
                  >
                    Forgot Code?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="login-passcode"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={loginPassword}
                    aria-invalid={Boolean(loginErrors.passcode)}
                    aria-describedby={loginErrors.passcode ? 'login-passcode-error' : undefined}
                    onChange={(event) => {
                      setLoginPassword(event.target.value);
                      setLoginErrors((current) => ({ ...current, passcode: undefined }));
                      setLoginError('');
                    }}
                    className={inputClass(Boolean(loginErrors.passcode), 'pl-9 pr-3.5 py-2.5')}
                  />
                  <KeyRound className="h-4 w-4 text-[#888888] absolute left-3 top-1/2 -translate-y-1/2" />
                </div>
                <FieldError id="login-passcode-error" message={loginErrors.passcode} />
              </div>

              {loginError && (
                <p role="alert" className="rounded-sm border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {loginError}
                </p>
              )}

              <div className="flex items-center justify-end text-xs text-[#888888] pt-1">
                <span className="flex items-center space-x-1 text-[#d4af37] text-[10px] uppercase tracking-widest font-mono">
                  <ShieldCheck className="h-3 w-3" />
                  <span>Account session</span>
                </span>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full flex items-center justify-center space-x-2 rounded-sm bg-gradient-to-tr from-[#c5a059] to-[#8e6e3d] py-3 text-xs uppercase tracking-widest font-bold text-white hover:brightness-110 transition-all shadow-md disabled:opacity-50 mt-2"
              >
                {loginLoading ? (
                  <>
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Verifying Credentials...</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    <span>Enter Aura Privé Lounge</span>
                  </>
                )}
              </button>
            </form>

            <div className="border-t border-[#222222] pt-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#d4af37] block mb-1 text-center">
                Demo only — Instant VIP pass
              </span>
              <p className="text-[10px] text-[#888888] text-center mb-2">
                These sample profiles open the lounge without a real account. They are not memberships.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {demoPersonas.map((persona) => (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => {
                      onDemoLogin(persona);
                      onClose();
                    }}
                    className="flex items-center space-x-2.5 rounded-sm border border-[#222222] bg-[#111111] p-2 hover:border-[#d4af37]/60 hover:bg-[#151515] transition-all text-left group"
                  >
                    <img
                      src={persona.photos[0]}
                      alt=""
                      className="h-8 w-8 rounded-full object-cover ring-1 ring-[#333333] group-hover:ring-[#d4af37]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white truncate">{persona.name}</span>
                        <span className="shrink-0 rounded-sm border border-[#d4af37]/50 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-widest text-[#d4af37]">
                          Demo
                        </span>
                      </div>
                      <p className="text-[10px] text-[#888888] truncate">{persona.profession}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgotSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label htmlFor="forgot-email" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1.5">
                Membership email
              </label>
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                value={forgotEmail}
                aria-invalid={Boolean(forgotError && !forgotNotice)}
                onChange={(event) => {
                  setForgotEmail(event.target.value);
                  setForgotError('');
                  setForgotNotice('');
                }}
                className={inputClass(Boolean(forgotError), 'px-3.5 py-2.5')}
              />
              {forgotError && (
                <p role="alert" className="mt-1 text-[11px] text-rose-300">{forgotError}</p>
              )}
            </div>
            {forgotNotice && (
              <p role="status" className="rounded-sm border border-[#d4af37]/40 bg-[#151515] px-3 py-2 text-xs text-[#e0e0e0]">
                {forgotNotice}
              </p>
            )}
            <button
              type="submit"
              disabled={forgotLoading}
              className="w-full rounded-sm bg-gradient-to-tr from-[#c5a059] to-[#8e6e3d] py-3 text-xs uppercase tracking-widest font-bold text-white disabled:opacity-50"
            >
              {forgotLoading ? 'Sending reset link...' : 'Email reset link'}
            </button>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="w-full text-[11px] uppercase tracking-widest text-[#888888] hover:text-[#d4af37]"
            >
              Back to sign in
            </button>
          </form>
        )}

        {mode === 'register' && (
          <div className="mt-6 space-y-6">
            {confirmEmail ? (
              <div className="py-8 text-center space-y-3" role="status">
                <Mail className="h-8 w-8 text-[#d4af37] mx-auto" />
                <h3 className="font-serif text-lg font-bold text-white uppercase tracking-wider">Check your inbox</h3>
                <p className="text-xs text-[#cccccc] leading-relaxed max-w-md mx-auto">
                  We sent a confirmation link to <span className="text-[#d4af37]">{confirmEmail}</span>. Open it to
                  activate your membership, then sign in with your passcode. Email confirmation is required before
                  the first login. The link returns you to Aura Privé.
                </p>
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="inline-flex items-center rounded-sm border border-[#d4af37]/50 px-4 py-2 text-[11px] uppercase tracking-widest text-[#d4af37]"
                >
                  Go to sign in
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} noValidate className="space-y-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-[#d4af37] block mb-1.5">
                    Membership Cohort
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRegGender('male');
                        setRegPhoto(PRESET_AVATARS[0].url);
                      }}
                      className={`py-2 px-3 text-xs uppercase tracking-wider font-semibold rounded-sm border transition-all ${
                        regGender === 'male'
                          ? 'border-[#d4af37] bg-[#151515] text-[#d4af37]'
                          : 'border-[#333333] bg-[#0a0a0a] text-[#888888] hover:text-white'
                      }`}
                    >
                      Accomplished Gentleman
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRegGender('female');
                        setRegPhoto(PRESET_AVATARS[2].url);
                      }}
                      className={`py-2 px-3 text-xs uppercase tracking-wider font-semibold rounded-sm border transition-all ${
                        regGender === 'female'
                          ? 'border-[#d4af37] bg-[#151515] text-[#d4af37]'
                          : 'border-[#333333] bg-[#0a0a0a] text-[#888888] hover:text-white'
                      }`}
                    >
                      Exceptional Woman
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label htmlFor="reg-name" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1">
                      Full Legal Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Julian Sterling"
                      value={regName}
                      aria-invalid={Boolean(regErrors.name)}
                      aria-describedby={regErrors.name ? 'reg-name-error' : undefined}
                      onChange={(event) => {
                        setRegName(event.target.value);
                        setRegErrors((current) => ({ ...current, name: undefined }));
                      }}
                      className={inputClass(Boolean(regErrors.name), 'px-3.5 py-2')}
                    />
                    <FieldError id="reg-name-error" message={regErrors.name} />
                  </div>
                  <div>
                    <label htmlFor="reg-age" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1">
                      Age
                    </label>
                    <input
                      id="reg-age"
                      type="number"
                      min={18}
                      max={80}
                      value={regAge}
                      aria-invalid={Boolean(regErrors.age)}
                      aria-describedby={regErrors.age ? 'reg-age-error' : undefined}
                      onChange={(event) => {
                        setRegAge(event.target.value);
                        setRegErrors((current) => ({ ...current, age: undefined }));
                      }}
                      className={inputClass(Boolean(regErrors.age), 'px-3.5 py-2')}
                    />
                    <FieldError id="reg-age-error" message={regErrors.age} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-email" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1">
                      VIP Email Address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      placeholder="your.name@private.com"
                      value={regEmail}
                      aria-invalid={Boolean(regErrors.email)}
                      aria-describedby={regErrors.email ? 'reg-email-error' : undefined}
                      onChange={(event) => {
                        setRegEmail(event.target.value);
                        setRegErrors((current) => ({ ...current, email: undefined }));
                      }}
                      className={inputClass(Boolean(regErrors.email), 'px-3.5 py-2')}
                    />
                    <FieldError id="reg-email-error" message={regErrors.email} />
                  </div>
                  <div>
                    <label htmlFor="reg-passcode" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1">
                      Private Passcode
                    </label>
                    <input
                      id="reg-passcode"
                      type="password"
                      autoComplete="new-password"
                      placeholder={`At least ${PASSCODE_MIN_LENGTH} characters`}
                      value={regPassword}
                      aria-invalid={Boolean(regErrors.passcode)}
                      aria-describedby="reg-passcode-hint"
                      onChange={(event) => {
                        setRegPassword(event.target.value);
                        setRegErrors((current) => ({ ...current, passcode: undefined }));
                      }}
                      className={inputClass(Boolean(regErrors.passcode), 'px-3.5 py-2')}
                    />
                    <p id="reg-passcode-hint" className={`mt-1 text-[11px] ${regErrors.passcode ? 'text-rose-300' : 'text-[#666666]'}`} role={regErrors.passcode ? 'alert' : undefined}>
                      {regErrors.passcode || `At least ${PASSCODE_MIN_LENGTH} characters.`}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-city" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1">
                      Primary Residence
                    </label>
                    <select
                      id="reg-city"
                      value={regCity}
                      onChange={(event) => setRegCity(event.target.value)}
                      className={inputClass(false, 'px-3 py-2')}
                    >
                      <option value="Monaco">Monaco</option>
                      <option value="London">London, UK</option>
                      <option value="Paris">Paris, France</option>
                      <option value="New York">New York, USA</option>
                      <option value="Dubai">Dubai, UAE</option>
                      <option value="Zurich">Zurich, Switzerland</option>
                      <option value="Milan">Milan, Italy</option>
                      <option value="Los Angeles">Los Angeles, USA</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="reg-tier" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1">
                      Liquid Asset Tier
                    </label>
                    <select
                      id="reg-tier"
                      value={regNetWorth}
                      onChange={(event) => setRegNetWorth(event.target.value)}
                      className={inputClass(false, 'px-3 py-2')}
                    >
                      <option value="$5M - $10M Verified">$5M - $10M Verified</option>
                      <option value="$10M - $25M Verified">$10M - $25M Verified</option>
                      <option value="$25M - $50M Verified">$25M - $50M Verified</option>
                      <option value="$50M+ Forbes Tier">$50M+ Forbes Tier</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-profession" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1">
                      Profession & Role
                    </label>
                    <input
                      id="reg-profession"
                      type="text"
                      value={regProfession}
                      onChange={(event) => setRegProfession(event.target.value)}
                      className={inputClass(false, 'px-3.5 py-2')}
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-enterprise" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1">
                      Enterprise / Alma Mater
                    </label>
                    <input
                      id="reg-enterprise"
                      type="text"
                      value={regCompany}
                      onChange={(event) => setRegCompany(event.target.value)}
                      className={inputClass(false, 'px-3.5 py-2')}
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1.5">
                    Select Verified Portrait
                  </span>
                  <div className="flex items-center space-x-3 overflow-x-auto py-1">
                    {PRESET_AVATARS.map((avatar) => (
                      <button
                        key={avatar.url}
                        type="button"
                        onClick={() => setRegPhoto(avatar.url)}
                        aria-label={avatar.label}
                        className={`relative rounded-full p-0.5 transition-all shrink-0 ${
                          regPhoto === avatar.url ? 'ring-2 ring-[#d4af37]' : 'opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={avatar.url} alt="" className="h-12 w-12 rounded-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-bio" className="text-[11px] font-semibold uppercase tracking-widest text-[#888888] block mb-1">
                    Lifestyle Statement & Bio
                  </label>
                  <textarea
                    id="reg-bio"
                    rows={2}
                    value={regBio}
                    onChange={(event) => setRegBio(event.target.value)}
                    className={inputClass(false, 'px-3.5 py-2')}
                  />
                </div>

                {regError && (
                  <p role="alert" className="rounded-sm border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {regError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={regLoading}
                  className="w-full flex items-center justify-center space-x-2 rounded-sm bg-gradient-to-tr from-[#c5a059] to-[#8e6e3d] py-3 text-xs uppercase tracking-widest font-bold text-white hover:brightness-110 transition-all shadow-md disabled:opacity-50"
                >
                  <FileCheck2 className="h-4 w-4" />
                  <span>{regLoading ? 'Submitting application...' : 'Submit Application'}</span>
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
