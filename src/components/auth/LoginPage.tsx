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
import { appFetch } from '../../utils/apiResolution';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleAuthProvider } from '../../lib/firebase';

export const LoginPage: React.FC = () => {
  const { login, loginWithGoogle, academicSession, resetUserPassword } = useSchool();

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
  const [generatedTicket, setGeneratedTicket] = useState<{
    ticketRef: string;
    resetToken: string;
    expiresAt: string;
    staff: { id?: string; name: string; email: string; role: string };
  } | null>(null);

  // Token Reset Phase
  const [resetTokenInput, setResetTokenInput] = useState<string>('');
  const [newPasswordInput, setNewPasswordInput] = useState<string>('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState<string>('');
  const [showNewPassword, setShowNewPassword] = useState<boolean>(false);
  const [isExecutingReset, setIsExecutingReset] = useState<boolean>(false);
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);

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
      const result = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await result.user.getIdToken();
      const res = await loginWithGoogle(
        idToken,
        result.user.email || '',
        result.user.displayName || undefined
      );
      if (!res.success) {
        setErrorMessage(res.error || 'Google authentication failed.');
      }
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setErrorMessage(err?.message || 'Unable to complete Google Sign-In. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Automated Reset Ticket Generation
  const handleRequestResetTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);
    setResetSuccessMessage(null);

    const email = recoveryEmail.trim();
    if (!email) {
      setRecoveryError('Please enter your verified official staff email address.');
      return;
    }

    setIsRequestingTicket(true);
    try {
      const res = await appFetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setRecoveryError(
          data.error ||
            'No matching staff member found. Please enter your verified school email (e.g. staff@julitola.edu.ng).'
        );
        setIsRequestingTicket(false);
        return;
      }

      setGeneratedTicket({
        ticketRef: data.ticketRef,
        resetToken: data.resetToken,
        expiresAt: data.expiresAt,
        staff: data.staff,
      });
      setResetTokenInput(data.resetToken);
    } catch (err: any) {
      setRecoveryError('Unable to connect to credential recovery engine. Please try again.');
    } finally {
      setIsRequestingTicket(false);
    }
  };

  // Complete Password Reset with Verification Token
  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryError(null);

    if (!resetTokenInput.trim()) {
      setRecoveryError('Please provide the valid recovery verification token.');
      return;
    }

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
      const res = await appFetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: resetTokenInput.trim(),
          newPassword: newPasswordInput,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setRecoveryError(data.error || 'Password reset failed. Verification token may be expired.');
        setIsExecutingReset(false);
        return;
      }

      // Synchronize in local context if staff record matches
      if (generatedTicket?.staff?.id && resetUserPassword) {
        await resetUserPassword(generatedTicket.staff.id, newPasswordInput);
      }

      setResetSuccessMessage('Password successfully updated and sealed! You can now sign in.');
      setTimeout(() => {
        setIsRecoveryMode(false);
        setGeneratedTicket(null);
        setResetSuccessMessage(null);
        setEmailInput(generatedTicket?.staff.email || recoveryEmail);
        setPasswordInput('');
      }, 2500);
    } catch (err: any) {
      setRecoveryError('Communication error resetting credentials. Please try again.');
    } finally {
      setIsExecutingReset(false);
    }
  };

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr] text-slate-800 dark:text-slate-100 transition-colors duration-200 bg-slate-50 dark:bg-slate-950">
      {/* Brand panel */}
      <aside className="relative isolate overflow-hidden hidden lg:flex flex-col justify-between p-10 xl:p-14 text-white bg-gradient-to-br from-forest via-[#0c4a30] to-forest-deep">
        <div aria-hidden="true" className="absolute -top-28 -left-20 w-[28rem] h-[28rem] rounded-full bg-lime-crest/25 blur-3xl animate-drift -z-10" />
        <div aria-hidden="true" className="absolute bottom-[-8rem] right-[-4rem] w-[30rem] h-[30rem] rounded-full bg-gold-crest/20 blur-3xl animate-drift -z-10" />
        <div aria-hidden="true" className="absolute top-1/3 right-0 w-80 h-80 rounded-full bg-crown/30 blur-3xl animate-drift -z-10" />
        <div className="flex items-center gap-2 text-xs font-semibold text-white/80">
          <span className="px-2.5 py-1 rounded-full bg-white/12 ring-1 ring-white/20">JTOS · {academicSession}</span>
          <span>Lokoja, Kogi State</span>
        </div>

        <div className="flex flex-col items-center text-center">
          <img src="/src/assets/school-logo.png" onError={(e) => { e.currentTarget.src = schoolLogo; }}
            alt="Julitola International Schools crest" className="h-64 xl:h-72 object-contain drop-shadow-[0_18px_40px_rgba(0,0,0,.45)] animate-float" />
          <h1 className="mt-8 text-4xl xl:text-5xl font-display font-semibold leading-[1.05]">Julitola<br />International Schools</h1>
          <p className="mt-3 text-lg font-display italic jt-text-crest">Laying the foundation for a brighter future</p>
        </div>

        <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto w-full">
          {[['Governance', 'Dual sign-off board desk'], ['Academics', 'Results, clearance & insights'], ['Operations', 'Clinic, fleet & finance']].map(([t, d]) => (
            <div key={t} className="rounded-2xl bg-white/10 ring-1 ring-white/15 backdrop-blur p-3 text-left">
              <div className="text-sm font-bold">{t}</div>
              <div className="text-[11px] text-white/65 leading-snug mt-0.5">{d}</div>
            </div>
          ))}
        </div>
      </aside>

      <div className="flex flex-col justify-between min-h-screen lg:min-h-0 relative">
      {/* Top Bar */}
      <header className="w-full px-4 sm:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3 lg:invisible">
          <img src="/src/assets/school-logo.png" onError={(e) => { e.currentTarget.src = schoolLogo; }} alt="Crest" className="w-9 h-10 object-contain" />
          <div className="text-sm font-display font-bold text-slate-900 dark:text-white">Julitola International Schools</div>
        </div>
        <button type="button" onClick={toggleTheme} title="Toggle Theme"
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
          {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-6">
          {/* Card */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-lg relative overflow-hidden text-left">
            {/* Top decorative gradient line in Leaf Green & Crown Purple */}
            <div className="absolute top-0 left-0 right-0 h-1.5 jt-crest-line" />

            {!isRecoveryMode ? (
              /* =========================================================================
                 STANDARD LOGIN VIEW
                 ========================================================================= */
              <>
                {/* Logo and Headings */}
                <div className="text-center space-y-2 mb-6">
                  <div className="inline-block p-3 rounded-2xl bg-gradient-to-br from-leaf-50 to-amber-50 dark:from-purple-950/40 dark:to-emerald-950/40 ring-1 ring-leaf-200 dark:ring-slate-700 mx-auto shadow-xs lg:hidden">
                    <img
                      src="/src/assets/school-logo.png"
                      onError={(e) => {
                        e.currentTarget.src = schoolLogo;
                      }}
                      alt="Julitola International Schools (JTIS) Crest"
                      className="w-14 h-14 object-contain mx-auto"
                    />
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">
                    Welcome back
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Julitola International Schools (JTIS) · Session 2026/2027
                  </p>
                </div>

                {/* Error Notification */}
                {errorMessage && (
                  <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-900 dark:text-rose-200 text-xs flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <span className="leading-snug">{errorMessage}</span>
                  </div>
                )}

                {/* Login Form */}
                <form onSubmit={handleManualSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      Institutional Email or Username
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Mail className="w-4 h-4" />
                      </div>
                      <input
                        type="text"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="e.g. chairman@julitola.edu.ng or ed"
                        autoComplete="username"
                        className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white outline-none focus:border-[#15803d] focus:ring-2 focus:ring-[#15803d]/20 transition-all font-medium"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                        Password
                      </label>
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Key className="w-4 h-4" />
                      </div>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder="Enter your confidential account password"
                        autoComplete="current-password"
                        className="w-full text-xs pl-9 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white outline-none focus:border-[#15803d] focus:ring-2 focus:ring-[#15803d]/20 transition-all font-mono"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4 text-slate-400" />}
                      </button>
                    </div>
                  </div>

                  {/* Adjacent Credential Controls: Remember Me + Forgot Password */}
                  <div className="flex items-center justify-between text-xs pt-1">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-400">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-slate-300 text-[#15803d] focus:ring-[#15803d] cursor-pointer"
                      />
                      <span>Remember my session</span>
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        setIsRecoveryMode(true);
                        setRecoveryError(null);
                        setGeneratedTicket(null);
                      }}
                      className="font-bold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors cursor-pointer hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 px-4 bg-gradient-to-r from-leaf-700 via-leaf-600 to-leaf-500 hover:from-leaf-600 hover:to-lime-crest shadow-md hover:shadow-lg text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isLoading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Verifying Secure Credentials...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Secure Sign In</span>
                      </>
                    )}
                  </button>

                  <div className="relative flex py-1.5 items-center">
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
                    <span className="shrink mx-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      or continue with
                    </span>
                    <div className="flex-grow border-t border-slate-200 dark:border-slate-700" />
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={isLoading}
                    className="w-full py-2.5 px-4 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-100 border border-slate-200 dark:border-slate-700 text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Sign in with Google Workspace</span>
                  </button>
                </form>

                {/* Assistance Section */}
                <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 text-xs space-y-2">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-semibold">
                    <HelpCircle className="w-4 h-4 text-purple-700 dark:text-purple-400 shrink-0" />
                    <span>JTIS Governance Credentials Policy</span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Account access is restricted to verified Julitola International Schools staff and governors. Use the <strong>Forgot Password</strong> link above to request a self-service reset ticket.
                  </p>
                </div>
              </>
            ) : (
              /* =========================================================================
                 INSTITUTIONAL RECOVERY VIEW
                 ========================================================================= */
              <div className="space-y-4">
                {/* Header with Back Button */}
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setIsRecoveryMode(false);
                      setGeneratedTicket(null);
                      setRecoveryError(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Sign In</span>
                  </button>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 rounded border border-indigo-200 dark:border-indigo-800">
                    Recovery Engine
                  </span>
                </div>

                <div className="text-center space-y-1 py-1">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Institutional Password Recovery
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Julitola International Schools (JTIS) Administrative Verification
                  </p>
                </div>

                {/* Recovery Error Banner */}
                {recoveryError && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 rounded-xl text-rose-900 dark:text-rose-200 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <span className="leading-snug">{recoveryError}</span>
                  </div>
                )}

                {/* Reset Success Message */}
                {resetSuccessMessage && (
                  <div className="p-3 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-900 dark:text-emerald-200 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{resetSuccessMessage}</span>
                  </div>
                )}

                {!generatedTicket ? (
                  /* STEP 1: Ask for verified staff email */
                  <form onSubmit={handleRequestResetTicket} className="space-y-4">
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      Enter your verified staff email address registered in the JTIS directory to automatically generate an authorized verification recovery ticket.
                    </p>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                        Verified Staff Email Address *
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                          <Mail className="w-4 h-4" />
                        </div>
                        <input
                          type="email"
                          required
                          value={recoveryEmail}
                          onChange={(e) => setRecoveryEmail(e.target.value)}
                          placeholder="e.g. ed@julitola.edu.ng or chairman@julitola.edu.ng"
                          className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20 font-medium"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isRequestingTicket}
                      className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {isRequestingTicket ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Generating Verification Ticket...</span>
                        </>
                      ) : (
                        <>
                          <Ticket className="w-4 h-4" />
                          <span>Generate Recovery Ticket</span>
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  /* STEP 2: Token Generated & Complete Reset */
                  <div className="space-y-4">
                    {/* Ticket Summary Box */}
                    <div className="p-3.5 bg-indigo-50/80 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 dark:border-indigo-800 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-indigo-900 dark:text-indigo-200 font-bold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Reset Ticket Generated</span>
                        </div>
                        <span className="font-mono text-[10px] text-indigo-700 dark:text-indigo-300 font-bold">
                          {generatedTicket.ticketRef}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                        <div>Staff: <strong>{generatedTicket.staff.name}</strong> ({generatedTicket.staff.role})</div>
                        <div>Email: <span className="font-mono">{generatedTicket.staff.email}</span></div>
                        <div className="flex items-center gap-1 text-slate-500 pt-1">
                          <Clock className="w-3 h-3 text-amber-500" />
                          <span>15-Minute Expiration Window</span>
                        </div>
                      </div>

                      <div className="p-2 bg-white dark:bg-slate-900 rounded-lg border border-indigo-200 dark:border-indigo-800 flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-400">Token:</span>
                        <strong className="text-indigo-700 dark:text-indigo-300 text-sm">{generatedTicket.resetToken}</strong>
                      </div>
                    </div>

                    {/* Reset Form */}
                    <form onSubmit={handleCompleteReset} className="space-y-3 text-xs">
                      <div>
                        <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                          Recovery Verification Token *
                        </label>
                        <input
                          type="text"
                          required
                          value={resetTokenInput}
                          onChange={(e) => setResetTokenInput(e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-xs uppercase"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                          New Target Password (Min. 8 characters) *
                        </label>
                        <div className="relative">
                          <input
                            type={showNewPassword ? 'text' : 'password'}
                            required
                            value={newPasswordInput}
                            onChange={(e) => setNewPasswordInput(e.target.value)}
                            placeholder="Enter new password"
                            className="w-full pr-10 pl-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => setShowNewPassword((p) => !p)}
                            className="absolute right-3 top-2.5 text-slate-400"
                          >
                            {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                          Confirm New Password *
                        </label>
                        <input
                          type="password"
                          required
                          value={confirmPasswordInput}
                          onChange={(e) => setConfirmPasswordInput(e.target.value)}
                          placeholder="Re-type new password"
                          className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-xs"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isExecutingReset}
                        className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 active:scale-98 text-white text-xs font-bold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        {isExecutingReset ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Updating Credentials...</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" />
                            <span>Complete Password Reset</span>
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Security Guarantee */}
          <div className="p-3 bg-white/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl text-center text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
            <div className="flex items-center justify-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Julitola International Schools (JTIS) · Security Architecture</span>
            </div>
            <p className="text-[10px]">
              SHA-256 Hashed Passwords · Tokenized Recovery Vectors · JTOS Enterprise Governance Engine
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-4 py-4 text-center text-xs text-slate-400 dark:text-slate-600">
        © 2026 Julitola International Schools (JTIS)
      </footer>
      </div>
    </div>
  );
};

export default LoginPage;
