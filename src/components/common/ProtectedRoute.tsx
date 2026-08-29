import React from 'react';
import { useApp } from '../../context/AppContext';
import { normalizeRole, type UserRole, type AppPermission } from '../../types/rbac';
import { can, canAccessChamber } from '../../utils/rbac';
import { ShieldAlert, LogIn, ArrowLeft, Home, Lock } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: (UserRole | string)[];
  requiredPermission?: AppPermission;
  targetChamberId?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  requiredPermission,
  targetChamberId,
}) => {
  const { currentUser, openAuthModal, setCurrentView } = useApp();

  // 1. Unauthenticated -> Prompt Sign-in
  if (!currentUser) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center max-w-lg mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4 shadow-sm border border-blue-100">
          <LogIn className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Authentication Required</h2>
        <p className="text-slate-600 mb-6 leading-relaxed">
          You must be signed in to access this section of TokenNow. Please sign in with your verified credentials.
        </p>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentView('home')}
            className="px-5 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium rounded-xl transition-all flex items-center gap-2"
          >
            <Home className="w-4 h-4" /> Back to Home
          </button>
          <button
            onClick={() => openAuthModal()}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-xl transition-all shadow-sm flex items-center gap-2"
          >
            <LogIn className="w-4 h-4" /> Sign In Securely
          </button>
        </div>
      </div>
    );
  }

  const currentCanonicalRole = normalizeRole(currentUser.role);

  // 2. Role Check
  if (allowedRoles && allowedRoles.length > 0) {
    const normalizedAllowed = allowedRoles.map((r) => normalizeRole(r));
    const hasRole = normalizedAllowed.includes(currentCanonicalRole);

    if (!hasRole) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4 shadow-sm border border-rose-100">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Access Denied (403)</h2>
          <p className="text-slate-600 mb-6 leading-relaxed">
            You do not have the required permissions to view this resource. This area is restricted to authorized roles.
          </p>
          <button
            onClick={() => setCurrentView('home')}
            className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-xl transition-all flex items-center gap-2"
          >
            <Home className="w-4 h-4" /> Return to Home
          </button>
        </div>
      );
    }
  }

  // 3. Permission Check
  if (requiredPermission && !can(currentUser, requiredPermission)) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4 shadow-sm border border-amber-100">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Permission Restricted (403)</h2>
        <p className="text-slate-600 mb-6 leading-relaxed">
          Your account role does not have authorization to perform this action ({requiredPermission}).
        </p>
        <button
          onClick={() => setCurrentView('home')}
          className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-xl transition-all flex items-center gap-2"
        >
          <Home className="w-4 h-4" /> Return to Home
        </button>
      </div>
    );
  }

  // 4. Multi-Tenant Chamber Isolation Check
  if (targetChamberId && !canAccessChamber(currentUser, targetChamberId)) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4 shadow-sm border border-rose-100">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Tenant Isolation (403)</h2>
        <p className="text-slate-600 mb-6 leading-relaxed">
          Cross-chamber access is prohibited. You are not an authorized owner or staff member of this clinic chamber.
        </p>
        <button
          onClick={() => setCurrentView('home')}
          className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-xl transition-all flex items-center gap-2"
        >
          <Home className="w-4 h-4" /> Return to Home
        </button>
      </div>
    );
  }

  return <>{children}</>;
};
