import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  User, 
  Mail, 
  Phone, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  AlertCircle, 
  CheckCircle2, 
  Building2, 
  KeyRound, 
  HelpCircle 
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { supabase, withTimeout } from '../../lib/supabase';
import { api } from '../../utils/api';
import { TokenNowLogo } from '../common/TokenNowLogo';
import type { PlatformUser } from '../../types/index';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    showToast,
    login,
    authModalRole,
    openChamberRegistrationModal,
  } = useApp();

  const [mode, setMode] = useState<'signin' | 'register' | 'forgot_password'>('signin');
  const [accountType, setAccountType] = useState<'patient' | 'chamber_doctor'>('patient');

  // Form Fields
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // States
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);

  // Sync role if opened with a specific intent (e.g. Doctor or Chamber)
  useEffect(() => {
    if (authModalRole === 'chamber_admin' || authModalRole === 'doctor') {
      setAccountType('chamber_doctor');
      setMode('signin');
    } else {
      setAccountType('patient');
    }
  }, [authModalRole, isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const handleModeSwitch = (newMode: 'signin' | 'register' | 'forgot_password') => {
    setMode(newMode);
    setErrorMessage(null);
    setSuccessInfo(null);
    setPassword('');
    setConfirmPassword('');
  };

  const handleOpenChamberRegister = () => {
    closeAuthModal();
    openChamberRegistrationModal();
  };

  // ----------------------------------------------------
  // SUBMIT HANDLER
  // ----------------------------------------------------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessInfo(null);

    // 1. FORGOT PASSWORD FLOW
    if (mode === 'forgot_password') {
      const resetEmail = (email || identifier).trim().toLowerCase();
      if (!resetEmail || !resetEmail.includes('@')) {
        setErrorMessage('Please enter a valid registered email address to receive password reset instructions.');
        return;
      }

      setIsLoading(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
          redirectTo: window.location.origin,
        });

        if (error) {
          throw error;
        }

        setSuccessInfo(`Password reset link has been dispatched to ${resetEmail}. Please check your inbox.`);
      } catch (err: any) {
        setErrorMessage(err?.message || 'Unable to initiate password reset. Please verify your email.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // 2. SIGN IN FLOW (Strict authentication - Existing users ONLY)
    if (mode === 'signin') {
      const cleanId = identifier.trim();
      const cleanPass = password.trim();

      if (!cleanId || !cleanPass) {
        setErrorMessage('Please enter both your login identifier and password.');
        return;
      }

      setIsLoading(true);
      try {
        if (accountType === 'chamber_doctor') {
          // Clinic / Doctor Login via verified backend credentials
          const res = await api.login({
            email: cleanId,
            password: cleanPass,
            role: authModalRole || 'chamber_admin',
          });

          if (res && res.success) {
            login(res.user, res.token);
            showToast('Welcome Back', `Signed in as ${res.role.replace('_', ' ').toUpperCase()}`, 'success');
            closeAuthModal();
            return;
          }
          throw new Error('Invalid clinic or doctor credentials.');
        }

        // Patient Login Flow
        const cleanDigits = cleanId.replace(/\D/g, '');
        const isEmailFormat = cleanId.includes('@');
        const authEmail = isEmailFormat ? cleanId.toLowerCase() : `${cleanDigits.slice(-10)}@patient.tokennow.in`;

        // A. Attempt Supabase Auth login
        let supabaseSession: any = null;
        try {
          const { data, error } = await withTimeout(
            supabase.auth.signInWithPassword({
              email: authEmail,
              password: cleanPass,
            }),
            8000,
            'Supabase sign in request timed out.'
          );
          if (!error && data?.session) {
            supabaseSession = data.session;
          }
        } catch {
          // Fall through to backend validation
        }

        // B. Verify with backend database
        let backendRes: any = null;
        try {
          backendRes = await api.login({
            email: cleanId,
            password: cleanPass,
            role: 'patient',
          });
        } catch (err: any) {
          backendRes = { success: false, error: err?.message || 'Invalid login credentials' };
        }

        if (backendRes && backendRes.success && backendRes.user) {
          const patientUser: PlatformUser = {
            ...backendRes.user,
            role: 'patient',
          };
          login(patientUser, backendRes.token || supabaseSession?.access_token);
          showToast('Welcome Back', `Signed in as ${patientUser.name}`, 'success');
          closeAuthModal();
          return;
        }

        if (supabaseSession?.user) {
          // User authenticated in Supabase - verify profile completeness
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', supabaseSession.user.id)
            .maybeSingle();

          if (!profile && !supabaseSession.user.user_metadata?.full_name) {
            await supabase.auth.signOut();
            setErrorMessage('Your patient profile is not complete. Please complete registration using the New Patient tab.');
            return;
          }

          const platformUser: PlatformUser = {
            id: supabaseSession.user.id,
            name: profile?.full_name || supabaseSession.user.user_metadata?.full_name || 'Patient',
            email: profile?.email || supabaseSession.user.email || '',
            phone: profile?.phone || supabaseSession.user.phone || cleanDigits.slice(-10),
            role: 'patient',
          };
          login(platformUser, supabaseSession.access_token);
          showToast('Welcome Back', `Signed in as ${platformUser.name}`, 'success');
          closeAuthModal();
          return;
        }

        // Neither backend nor Supabase verified credentials
        const msg = (backendRes as any)?.error || 'Invalid login credentials. Please check your details or create an account.';
        setErrorMessage(msg);
      } catch (err: any) {
        console.error('Sign in error:', err);
        setErrorMessage(err?.message || 'Invalid credentials. Please verify your mobile number/email and password.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    // 3. SIGN UP FLOW (New Patients ONLY - Registers Supabase user + creates patient profile)
    if (mode === 'register') {
      const cleanName = name.trim();
      const cleanPhone = phone.replace(/\D/g, '').slice(-10);
      const cleanEmail = email.trim().toLowerCase();
      const cleanPass = password.trim();
      const cleanConfirm = confirmPassword.trim();

      if (!cleanName || cleanName.length < 2) {
        setErrorMessage('Please enter your full name (at least 2 characters).');
        return;
      }

      if (cleanPhone.length !== 10) {
        setErrorMessage('Please enter a valid 10-digit Indian mobile number.');
        return;
      }

      if (cleanEmail && !cleanEmail.includes('@')) {
        setErrorMessage('Please enter a valid email address.');
        return;
      }

      if (cleanPass.length < 6) {
        setErrorMessage('Password must be at least 6 characters long.');
        return;
      }

      if (cleanPass !== cleanConfirm) {
        setErrorMessage('Passwords do not match. Please re-enter.');
        return;
      }

      setIsLoading(true);
      try {
        const signupEmail = cleanEmail || `${cleanPhone}@patient.tokennow.in`;

        // A. Create Supabase Auth Account
        let authUserId: string | null = null;
        let supabaseToken: string | undefined;

        try {
          const { data, error } = await supabase.auth.signUp({
            email: signupEmail,
            password: cleanPass,
            options: {
              data: {
                full_name: cleanName,
                phone: cleanPhone,
                role: 'PATIENT',
              },
            },
          });

          if (error) {
            if (error.message.toLowerCase().includes('already registered') || error.message.toLowerCase().includes('user already exists')) {
              setErrorMessage('An account with this email or mobile number already exists. Please Sign In instead.');
              setIsLoading(false);
              return;
            }
            throw error;
          }

          if (data?.user) {
            authUserId = data.user.id;
            supabaseToken = data.session?.access_token;
          }
        } catch (supabaseErr: any) {
          console.warn('Supabase Auth warning during signup:', supabaseErr);
          if (supabaseErr?.message?.toLowerCase().includes('already registered')) {
            setErrorMessage('An account with this email or mobile number already exists. Please Sign In instead.');
            setIsLoading(false);
            return;
          }
        }

        // B. Create / Sync Patient Profile in Backend
        const backendRes = await api.register({
          name: cleanName,
          email: cleanEmail || signupEmail,
          phone: cleanPhone,
          password: cleanPass,
          role: 'patient',
        });

        if (backendRes && backendRes.success) {
          const registeredUser: PlatformUser = {
            id: authUserId || backendRes.user.id,
            name: cleanName,
            email: cleanEmail || signupEmail,
            phone: cleanPhone,
            role: 'patient',
          };

          // Upsert Supabase Profile table
          if (authUserId) {
            Promise.resolve(
              supabase
                .from('profiles')
                .upsert({
                  id: authUserId,
                  full_name: cleanName,
                  email: cleanEmail || signupEmail,
                  phone: cleanPhone,
                  role: 'PATIENT',
                })
            ).catch((e) => console.warn('Profile upsert warning:', e));
          }

          login(registeredUser, supabaseToken || backendRes.token);
          showToast('Account Created Successfully', 'Welcome to TokenNow! You are now signed in.', 'success');
          closeAuthModal();
          return;
        }

        throw new Error('Could not complete registration. Please try again.');
      } catch (err: any) {
        console.error('Registration error:', err);
        setErrorMessage(err?.message || 'Registration failed. Please check your information and try again.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
          onClick={closeAuthModal}
        />

        {/* Modal Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 14 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100"
        >
          {/* Header */}
          <div className="pt-6 px-7 pb-3 text-center">
            <button
              onClick={closeAuthModal}
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex justify-center mb-2.5">
              <TokenNowLogo variant="stacked" size="md" showSlogan={true} />
            </div>

            <h2 className="text-xl font-bold text-slate-900 tracking-tight">
              {mode === 'signin' && 'Sign In to TokenNow'}
              {mode === 'register' && 'New Patient Registration'}
              {mode === 'forgot_password' && 'Reset Your Password'}
            </h2>
            <p className="text-slate-500 text-xs mt-1">
              {mode === 'signin' && 'Enter your registered details to access your OPD dashboard'}
              {mode === 'register' && 'Create your official patient account for live doctor OPD tokens'}
              {mode === 'forgot_password' && 'Receive recovery instructions for your registered account'}
            </p>
          </div>

          <div className="px-7 pb-7">
            {/* Mode Switcher Tabs (Sign In vs Register) */}
            {mode !== 'forgot_password' && (
              <div className="flex p-1 bg-slate-100 rounded-2xl mb-4">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('signin')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('register')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-blue-600 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  New Patient Sign Up
                </button>
              </div>
            )}

            {/* Account Type Selector (Only on Sign In) */}
            {mode === 'signin' && (
              <div className="grid grid-cols-2 gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => {
                    setAccountType('patient');
                    setErrorMessage(null);
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                    accountType === 'patient'
                      ? 'bg-blue-50 border-blue-300 text-blue-700 shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Patient</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAccountType('chamber_doctor');
                    setErrorMessage(null);
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                    accountType === 'chamber_doctor'
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-700 shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Clinic / Doctor</span>
                </button>
              </div>
            )}

            {/* Error Message Box */}
            {errorMessage && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-700 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium leading-relaxed">{errorMessage}</div>
              </div>
            )}

            {/* Success Info Box */}
            {successInfo && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-800 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium leading-relaxed">{successInfo}</div>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-3">
              {/* REGISTER MODE FIELDS */}
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (errorMessage) setErrorMessage(null);
                        }}
                        className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                        placeholder="e.g. Rahul Sharma"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Mobile Number (10 digits) <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value.replace(/\D/g, ''));
                          if (errorMessage) setErrorMessage(null);
                        }}
                        className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                        placeholder="9876543210"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Email Address <span className="text-slate-400 text-[10px] font-normal">(Optional)</span>
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errorMessage) setErrorMessage(null);
                        }}
                        className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                        placeholder="rahul@example.com"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* SIGN IN / FORGOT PASSWORD IDENTIFIER */}
              {mode === 'signin' && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    {accountType === 'patient' ? 'Mobile Number or Email' : 'Chamber ID / Doctor Login'}
                  </label>
                  <div className="relative">
                    {accountType === 'chamber_doctor' ? (
                      <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    ) : identifier.replace(/\D/g, '').length >= 5 ? (
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    ) : (
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    )}
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                      placeholder={
                        accountType === 'patient'
                          ? 'Enter 10-digit mobile or email'
                          : 'e.g. CHM-723101-0001 or reception ID'
                      }
                    />
                  </div>
                </div>
              )}

              {mode === 'forgot_password' && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Registered Email Address <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={email || identifier}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setIdentifier(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                      placeholder="Enter registered email"
                    />
                  </div>
                </div>
              )}

              {/* PASSWORD FIELDS */}
              {mode !== 'forgot_password' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      Password <span className="text-red-500">*</span>
                    </label>
                    {mode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => handleModeSwitch('forgot_password')}
                        className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      className="w-full pl-10 pr-11 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                      placeholder={mode === 'register' ? 'Create a secure password (min 6 chars)' : 'Enter your password'}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              {/* CONFIRM PASSWORD ON REGISTRATION */}
              {mode === 'register' && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Confirm Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-all outline-none"
                      placeholder="Repeat your password"
                    />
                  </div>
                </div>
              )}

              {/* SUBMIT BUTTON */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded-xl font-bold transition-all shadow-md shadow-blue-500/20 disabled:opacity-50 mt-4 text-sm cursor-pointer"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>
                      {mode === 'signin' && 'Verifying Credentials...'}
                      {mode === 'register' && 'Creating Account...'}
                      {mode === 'forgot_password' && 'Sending Reset Link...'}
                    </span>
                  </div>
                ) : (
                  <>
                    <span>
                      {mode === 'signin' && 'Sign In Securely'}
                      {mode === 'register' && 'Create Patient Account'}
                      {mode === 'forgot_password' && 'Send Password Reset Link'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* FORGOT PASSWORD FOOTER */}
            {mode === 'forgot_password' && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('signin')}
                  className="text-xs text-blue-600 hover:underline font-semibold cursor-pointer"
                >
                  ← Back to Sign In
                </button>
              </div>
            )}

            {/* CLINIC REGISTRATION PROMOTION */}
            {mode !== 'forgot_password' && (
              <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Own a clinic chamber?</span>
                <button
                  type="button"
                  onClick={handleOpenChamberRegister}
                  className="text-blue-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>+ Register Chamber</span>
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
