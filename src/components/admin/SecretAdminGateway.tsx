import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldAlert, ShieldCheck, X, ArrowRight, Lock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { supabase, withTimeout } from '../../lib/supabase';
import { normalizeRole } from '../../types/rbac';

export const SecretAdminGateway: React.FC = () => {
  const { isSecretAdminModalOpen, closeSecretAdminModal, currentUser, setCurrentView, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isSecretAdminModalOpen) return null;

  const currentRole = normalizeRole(currentUser?.role);
  const isAlreadyAdmin = currentRole === 'ADMIN';

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      setErrorMessage('Admin credentials required. Please enter email and password.');
      return;
    }

    setIsVerifying(true);
    setErrorMessage(null);

    try {
      // 1. Authenticate with Supabase Auth with timeout protection
      const { data, error } = await withTimeout(
        supabase.auth.signInWithPassword({
          email: cleanEmail,
          password: cleanPassword,
        }),
        10000,
        'Admin authentication timed out. Please check your network connection.'
      );

      if (error) {
        throw error;
      }

      if (!data?.user || !data?.session) {
        throw new Error('Could not establish authenticated session.');
      }

      // 2. Fetch server-verified profile to verify ADMIN role
      const { data: profile, error: profileErr } = await withTimeout(
        supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .maybeSingle(),
        8000,
        'Profile verification timed out.'
      );

      if (profileErr) {
        throw profileErr;
      }

      // Role check: prioritize profile table role, then fallback to user_metadata
      const rawRole = profile?.role || (data.user.user_metadata?.role as string);
      const verifiedRole = normalizeRole(rawRole);

      if (verifiedRole !== 'ADMIN') {
        // Sign out immediately if not authorized as platform admin
        await supabase.auth.signOut().catch(() => {});
        throw new Error('Access Denied (403): This account does not possess Platform Administrator privileges.');
      }

      // Store valid admin session token
      if (data.session?.access_token) {
        localStorage.setItem('tokennow_admin_token', data.session.access_token);
      }

      showToast('Admin Access Granted', 'Platform administrator verified successfully.', 'success');
      closeSecretAdminModal();
      setCurrentView('admin_dashboard');
    } catch (err: any) {
      console.error('Admin authentication rejected:', err);
      let msg = err?.message || 'Access Denied: Unauthorized admin credentials';
      if (msg.toLowerCase().includes('invalid login credentials')) {
        msg = 'Invalid administrator email or password.';
      }
      setErrorMessage(msg);
      showToast('Access Denied (403)', msg, 'error');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleGoToAdminDashboard = () => {
    closeSecretAdminModal();
    setCurrentView('admin_dashboard');
  };


  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md"
        id="secret-admin-gateway-overlay"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 30 }}
          className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden text-white"
          id="secret-admin-card"
        >
          {/* Header */}
          <div className="p-6 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm tracking-tight text-white">TokenNow Platform Security</h3>
                <p className="text-[11px] text-slate-400 font-mono">RBAC Authorization Gate</p>
              </div>
            </div>
            <button
              onClick={closeSecretAdminModal}
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-4">
            {isAlreadyAdmin ? (
              <div className="space-y-4 text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-semibold text-white">Authenticated as Administrator</h4>
                  <p className="text-xs text-slate-400 mt-1">{currentUser?.email || currentUser?.name}</p>
                </div>
                <button
                  onClick={handleGoToAdminDashboard}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
                >
                  Enter Admin Console <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleAdminSignIn} className="space-y-4">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Administrator access requires verified database credentials. Self-assigned roles or bypass codes are rejected.
                </p>

                {errorMessage && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">Admin Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@tokennow.in"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm focus:border-purple-500 outline-none transition-all placeholder:text-slate-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1">Admin Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm focus:border-purple-500 outline-none transition-all placeholder:text-slate-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isVerifying}
                  className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-medium rounded-xl text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isVerifying ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Verify Admin Session</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
