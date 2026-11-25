import React, { useState, useEffect } from 'react';
import { useSchool } from '../../context/SchoolContext';
import { SCHOOL_INFO } from '../../data/mockData';
import schoolLogo from '../../assets/school-logo.png';
import {
  Lock,
  Mail,
  Key,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle,
  HelpCircle,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Sun,
  Moon,
  Phone,
  ShieldAlert,
  CheckCircle2,
  RefreshCw,
  Clock,
  Ticket,
} from 'lucide-react';
import { signInWithGoogle, requestPasswordResetEmail, updateOwnPassword } from '../../utils/cryptoAuth';
import { useAuthSession } from '../../context/AuthBoundary';

export const LoginPage: React.FC = () => {
  const { login, academicSession } = useSchool();
  const { recovery, finishRecovery } = useAuthSession();

  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Recovery View States
  const [isRecoveryMode, setIsRecoveryMode] = useState<boolean>(false);
  const [recoveryEmail, setRecoveryEmail] = useState<string>('');
  const [isRequestingTicket, setIsRequestingTicket] = useState<boolean>(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState<boolean>(false);

  // New-password phase (reached from the emailed recovery link)
  const [newPasswordInput, setNewPasswordInput] = useState<string>('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState<string>('');
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [isExecutingReset, setIsExecutingReset] = useState<boolean>(false);
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);

  // Arriving from the recovery email opens the new-password form.
  useEffect(() => {
    if (recovery) setIsRecoveryMode(true);
  }, [recovery]);

  // Real-time dark / light mode toggle state
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('julitola_theme_mode') === 'dark';
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const toggleTheme = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('julitola_theme_mode', next ? 'dark' : 'light');
      if (next) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return next;
    });
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const email = emailInput.trim();
    const password = passwordInput.trim();

    if (!email) {
      setErrorMessage('Please enter your official institutional email, username, or phone number.');
      return;
    }

    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await login(email, password);
      if (!result.success) {
        setErrorMessage(
          result.error ||
            'Invalid institutional credentials or password. Please verify and try again, or use the Forgot Password option.'
        );
      }
    } catch (err: any) {
      setErrorMessage('Authentication service error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setIsLoading(true);
    try {
      // Redirects to Google and back. The session is then verified by the server, which decides the role.
      const { error } = await signInWithGoogle();
      if (error) setErrorMessage(error.message || 'Unable to start Google Sign-In. Please try again.');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to start Google Sign-In. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Step 1: email a recovery link. The answer is deliberately the same whether or not the address has an account.
  const handleRequestResetTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);
    setResetSuccessMessage(null);

    const email = recoveryEmail.trim();
    if (!email) {
      setRecoveryError('Please enter your official staff email address.');
      return;
    }

    setIsRequestingTicket(true);
    try {
      const { error } = await requestPasswordResetEmail(email);
      if (error && /rate|too many|seconds/i.test(error.message || '')) {
        setRecoveryError('Too many requests. Please wait a minute and try again.');
        return;
      }
      setEmailSent(true);
    } catch {
      setRecoveryError('Unable to reach the recovery service. Please try again.');
    } finally {
      setIsRequestingTicket(false);
    }
  };

  // Step 2 (after the user opens the emailed link): choose a new password.
  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);

    if (newPasswordInput.length < 8) {
      setRecoveryError('The new password must be at least 8 characters long.');
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setRecoveryError('New password and confirmation inputs do not match.');
      return;
    }

    setIsExecutingReset(true);
    try {
      const { error } = await updateOwnPassword(newPasswordInput);
      if (error) {
        setRecoveryError(error.message || 'Password reset failed. Request a new recovery link and try again.');
        return;
      }
      setResetSuccessMessage('Password updated. Signing you in…');
      setTimeout(() => finishRecovery(), 1200);
    } catch {
      setRecoveryError('Communication error resetting credentials. Please try again.');
    } finally {
      setIsExecutingReset(false);
    }
  };

  const inputCls =
    'h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px] text-slate-900 placeholder:text-slate-400 ' +
    'focus:outline-none focus:border-jtis-600 focus:ring-2 focus:ring-jtis-600/25 disabled:bg-slate-100 ' +
    'dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:border-jtis-400 dark:focus:ring-jtis-400/30';
  const labelCls = 'mb-1.5 block text-sm font-semibold text-slate-800 dark:text-slate-200';
  const primaryBtn =
    'inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-jtis-800 px-4 text-[15px] font-semibold text-white ' +
    'hover:bg-jtis-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jtis-600 disabled:cursor-not-allowed disabled:opacity-60';
  const secondaryBtn =
    'inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-[15px] font-semibold text-slate-800 ' +
    'hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800';
  const linkBtn =
    'text-sm font-semibold text-jtis-700 underline-offset-4 hover:underline dark:text-jtis-300';

  const passwordField = (
    id: string,
    value: string,
    onChange: (v: string) => void,
    visible: boolean,
    toggle: () => void,
    autoComplete: string,
    placeholder: string
  ) => (
    <div className="relative">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={`${inputCls} pr-11`}
        required
      />
      <button
        type="button"
        onClick={toggle}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Institution panel: solid forest green, one gold spine */}
      <aside className="relative hidden flex-col bg-jtis-900 px-12 py-12 text-white lg:flex xl:px-16">
        <span aria-hidden="true" className="absolute inset-y-0 right-0 w-1 bg-gold-400" />
        <div className="flex items-center gap-4">
          <img src={schoolLogo} alt="Julitola International Schools crest" className="h-16 w-14 object-contain" />
          <div>
            <p className="font-display text-xl font-semibold leading-tight">Julitola International Schools</p>
            <p className="text-sm text-jtis-200">Lokoja, Kogi State</p>
          </div>
        </div>

        <div className="mt-auto max-w-xl pb-10">
          <h1 className="font-display text-5xl font-semibold leading-[1.08] text-balance xl:text-6xl">
            Every report, decision and sign-off, on the record.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-jtis-100">
            The executive accountability platform for the school: KPI reporting, board governance and daily operations in one place.
          </p>

          <dl className="mt-10 max-w-md divide-y divide-white/15 border-y border-white/15">
            {[
              ['Governance', 'Board meetings, quorum, minutes and dual sign-off'],
              ['Academics', 'Results, clearance and performance insight'],
              ['Operations', 'Clinic, fleet, finance and staff reporting'],
            ].map(([t, d]) => (
              <div key={t} className="grid grid-cols-[7rem_1fr] gap-4 py-3">
                <dt className="font-semibold text-gold-300">{t}</dt>
                <dd className="text-sm leading-snug text-jtis-100">{d}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex items-end justify-between gap-6 text-sm text-jtis-200">
          <p className="font-display text-lg italic text-gold-300">Laying the foundation for a brighter future</p>
          <p className="tabular-nums">Session {academicSession}</p>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:min-h-0">
        <header className="flex items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3 lg:invisible">
            <img src={schoolLogo} alt="" className="h-10 w-9 object-contain" />
            <span className="font-display text-base font-semibold text-slate-900 dark:text-white">Julitola International Schools</span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDarkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            className="grid h-10 w-10 place-items-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        <main className="grid flex-1 place-items-center px-5 py-8 sm:px-8">
          <div className="w-full max-w-sm">
            {!isRecoveryMode ? (
              <>
                <h2 className="text-3xl font-semibold text-slate-900 dark:text-white">Sign in</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
                  Use your official staff email, username or phone number.
                </p>

                {errorMessage && (
                  <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-lg border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <form onSubmit={handleManualSubmit} className="mt-6 space-y-5" noValidate={false}>
                  <div>
                    <label htmlFor="login-identity" className={labelCls}>Email, username or phone</label>
                    <input
                      id="login-identity"
                      type="text"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="name@julitola.edu.ng"
                      autoComplete="username"
                      className={inputCls}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="login-password" className={labelCls}>Password</label>
                    {passwordField('login-password', passwordInput, setPasswordInput, showPassword, () => setShowPassword((p) => !p), 'current-password', 'Your account password')}
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-slate-400 text-jtis-700 focus:ring-jtis-600"
                      />
                      <span>Keep me signed in</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setIsRecoveryMode(true);
                        setRecoveryError(null);
                        setEmailSent(false);
                      }}
                      className={linkBtn}
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button type="submit" disabled={isLoading} className={primaryBtn}>
                    {isLoading ? (
                      <>
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
                        <span>Signing in…</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4" aria-hidden="true" />
                        <span>Sign in</span>
                      </>
                    )}
                  </button>
                </form>

                <div className="my-5 flex items-center gap-3 text-sm text-slate-500">
                  <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  <span>or</span>
                  <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>

                <button type="button" onClick={handleGoogleSignIn} disabled={isLoading} className={secondaryBtn}>
                  <ShieldCheck className="h-4 w-4 text-jtis-700 dark:text-jtis-300" aria-hidden="true" />
                  <span>Sign in with Google Workspace</span>
                </button>

                <p className="mt-8 border-t border-slate-200 pt-5 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  Access is limited to verified Julitola staff and governors. If you cannot sign in, use <strong className="font-semibold text-slate-800 dark:text-slate-200">Forgot password</strong> to get a reset link by email.
                </p>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsRecoveryMode(false);
                    setEmailSent(false);
                    setRecoveryError(null);
                  }}
                  className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back to sign in</span>
                </button>

                <h2 className="text-3xl font-semibold text-slate-900 dark:text-white">
                  {recovery ? 'Choose a new password' : 'Reset your password'}
                </h2>

                {recoveryError && (
                  <div role="alert" className="mt-6 flex items-start gap-2.5 rounded-lg border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
                    <span>{recoveryError}</span>
                  </div>
                )}
                {resetSuccessMessage && (
                  <div role="status" className="mt-6 flex items-center gap-2.5 rounded-lg border border-jtis-300 bg-jtis-50 p-3 text-sm text-jtis-900 dark:border-jtis-700 dark:bg-jtis-950/60 dark:text-jtis-100">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-jtis-700 dark:text-jtis-300" />
                    <span>{resetSuccessMessage}</span>
                  </div>
                )}

                {recovery ? (
                  <form onSubmit={handleCompleteReset} className="mt-6 space-y-5">
                    <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
                      Your recovery link is verified. Pick a password of at least 8 characters.
                    </p>
                    <div>
                      <label htmlFor="new-password" className={labelCls}>New password</label>
                      {passwordField('new-password', newPasswordInput, setNewPasswordInput, showNewPassword, () => setShowNewPassword((p) => !p), 'new-password', 'At least 8 characters')}
                    </div>
                    <div>
                      <label htmlFor="confirm-password" className={labelCls}>Confirm new password</label>
                      <input
                        id="confirm-password"
                        type="password"
                        required
                        autoComplete="new-password"
                        value={confirmPasswordInput}
                        onChange={(e) => setConfirmPasswordInput(e.target.value)}
                        placeholder="Type it again"
                        className={inputCls}
                      />
                    </div>
                    <button type="submit" disabled={isExecutingReset} className={primaryBtn}>
                      {isExecutingReset ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Saving password…</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-4 w-4" aria-hidden="true" />
                          <span>Save new password</span>
                        </>
                      )}
                    </button>
                  </form>
                ) : emailSent ? (
                  <div role="status" className="mt-6 rounded-lg border border-jtis-300 bg-jtis-50 p-4 text-[15px] leading-relaxed text-jtis-900 dark:border-jtis-700 dark:bg-jtis-950/60 dark:text-jtis-100">
                    <p className="flex items-center gap-2 font-semibold">
                      <CheckCircle2 className="h-4 w-4 text-jtis-700 dark:text-jtis-300" aria-hidden="true" />
                      Check your email
                    </p>
                    <p className="mt-2">
                      If that address belongs to a staff account, a reset link is on its way. Open it on this device. The link expires, so use it soon.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleRequestResetTicket} className="mt-6 space-y-5">
                    <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
                      Enter your official staff email. We will send you a link to choose a new password.
                    </p>
                    <div>
                      <label htmlFor="recovery-email" className={labelCls}>Staff email</label>
                      <input
                        id="recovery-email"
                        type="email"
                        required
                        value={recoveryEmail}
                        onChange={(e) => setRecoveryEmail(e.target.value)}
                        placeholder="name@julitola.edu.ng"
                        autoComplete="email"
                        className={inputCls}
                      />
                    </div>
                    <button type="submit" disabled={isRequestingTicket} className={primaryBtn}>
                      {isRequestingTicket ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Sending link…</span>
                        </>
                      ) : (
                        <>
                          <Mail className="h-4 w-4" aria-hidden="true" />
                          <span>Email me a reset link</span>
                        </>
                      )}
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </main>

        <footer className="px-5 py-5 text-center text-sm text-slate-500 sm:px-8 dark:text-slate-500">
          Sessions are verified by the server on every request. © 2026 Julitola International Schools
        </footer>
      </div>
    </div>
  );
};

export default LoginPage;
