import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldAlert,
  Building2,
  Stethoscope,
  Users,
  IndianRupee,
  Activity,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  History,
  Lock,
  Search,
  Filter,
  RefreshCw,
  SlidersHorizontal,
  TrendingUp,
  CreditCard,
  Ban,
  Check,
  PauseCircle,
  PlayCircle,
  Megaphone,
  Save,
  ArrowUpRight,
  Eye,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Sparkles,
  Phone,
  MapPin,
  Clock,
  UserCheck,
  QrCode,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../utils/api';
import { normalizeRole } from '../../types/rbac';
import { AdminChamberQrModal } from './AdminChamberQrModal';
import type { Chamber, Doctor, AuditLog, PlatformStats, SuperAdminAnalytics, ChamberAnalytics, DoctorAnalytics, PlatformTransaction, PaymentRefund, ReconciliationAnomaly, FinancialAnalyticsSummary } from '../../types/index';

export const SuperAdminDashboard: React.FC = () => {
  const { chambers, doctors, tokens, refreshData, showToast, currentUser, openSecretAdminModal, setCurrentView, adminToken: ctxAdminToken } = useApp();

  const [analytics, setAnalytics] = useState<SuperAdminAnalytics | null>(null);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'financials' | 'chambers' | 'doctors' | 'queues' | 'settings' | 'logs'>('overview');
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedChamberDetails, setSelectedChamberDetails] = useState<Chamber | null>(null);
  const [isAdminQrModalOpen, setIsAdminQrModalOpen] = useState(false);
  const [selectedQrChamber, setSelectedQrChamber] = useState<Chamber | null>(null);

  // Financial & Settlement State
  const [financialData, setFinancialData] = useState<{
    summary: FinancialAnalyticsSummary;
    recentTransactions: PlatformTransaction[];
    recentRefunds: PaymentRefund[];
    anomalies: ReconciliationAnomaly[];
  } | null>(null);
  const [selectedRefundTokenId, setSelectedRefundTokenId] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [isProcessingRefund, setIsProcessingRefund] = useState(false);

  // Platform settings state
  const [platformFee, setPlatformFee] = useState<number>(20);
  const [allowRegistration, setAllowRegistration] = useState<boolean>(true);
  const [announcementTicker, setAnnouncementTicker] = useState<string>('');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const adminToken = ctxAdminToken || localStorage.getItem('tokennow_admin_token') || '';

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [analyticsRes, queuesRes, statsRes, financialsRes] = await Promise.all([
        api.getDetailedAnalytics(adminToken).catch(() => null),
        api.getAdminAllQueues(adminToken).catch(() => ({ chambers: [], doctors: [], tokens: [], auditLogs: [] })),
        api.getAdminStats(adminToken).catch(() => null),
        api.getAdminFinancials(adminToken).catch(() => null),
      ]);

      if (analyticsRes) {
        setAnalytics(analyticsRes);
      }
      if (queuesRes && queuesRes.auditLogs) {
        setLogs(queuesRes.auditLogs as AuditLog[]);
      }
      if (financialsRes) {
        setFinancialData(financialsRes);
      }
      if (statsRes?.settings) {
        setPlatformFee(statsRes.settings.platformFee || 20);
        setAllowRegistration(statsRes.settings.allowRegistration ?? true);
        setAnnouncementTicker(statsRes.settings.announcementTicker || '');
      }
    } catch (err) {
      console.error('Failed to load admin telemetry', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [adminToken]);

  const canonicalRole = normalizeRole(currentUser?.role);

  // Access Control: Strictly protect Super Admin Dashboard
  if (canonicalRole !== 'ADMIN') {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-6" id="super-admin-locked-screen">
        <div className="w-16 h-16 rounded-3xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-600 mx-auto shadow-xl">
          <Lock className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-900">Restricted Platform Control Plane</h2>
          <p className="text-sm text-slate-500 mt-1">
            This section is reserved exclusively for the Platform Owner / Super Administrator. Chambers and patients do not have permission to view this data.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={openSecretAdminModal}
            className="w-full sm:w-auto px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-purple-600/30 flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Verify Admin Session</span>
          </button>
          <button
            onClick={() => setCurrentView('home')}
            className="w-full sm:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
          >
            Return to Portal
          </button>
        </div>
      </div>
    );
  }

  // Robust live calculation of Chamber analytics ensuring every registered chamber is displayed
  const effectiveChambers: ChamberAnalytics[] = useMemo(() => {
    // 1. If backend analytics returned items, merge with live chambers
    const backendBreakdown = analytics?.chamberBreakdown || [];
    
    // Create map from backend breakdown
    const breakdownMap = new Map<string, ChamberAnalytics>();
    backendBreakdown.forEach((item) => {
      breakdownMap.set(item.chamberId, item);
    });

    // Merge or fallback from live AppContext chambers
    const allChamberList = chambers.length > 0 ? chambers : [];

    const mergedList: ChamberAnalytics[] = allChamberList.map((ch) => {
      const existing = breakdownMap.get(ch.id);
      const chTokens = tokens.filter((t) => t.chamberId === ch.id);
      const onlinePaidTokens = chTokens.filter((t) => t.source === 'online' && t.bookingFeePaid);
      const walkinTokens = chTokens.filter((t) => t.source === 'walkin' || !t.bookingFeePaid);
      const docCount = ch.doctors?.length || doctors.filter((d) => d.chamberId === ch.id).length;
      const consultationCash = chTokens.reduce((sum, t) => sum + (t.consultationFee || 0), 0);

      return {
        chamberId: ch.id,
        chamberName: ch.name || existing?.chamberName || 'Unnamed Chamber',
        area: ch.area || ch.address || existing?.area || 'Purulia Center',
        ownerName: ch.ownerName || existing?.ownerName || 'Chamber Desk',
        contactPhone: ch.phone || existing?.contactPhone || '',
        status: (ch.status || existing?.status || 'active') as 'active' | 'pending' | 'suspended' | 'rejected',
        doctorCount: docCount || existing?.doctorCount || 0,
        totalBookings: existing?.totalBookings ?? chTokens.length,
        onlineBookings: existing?.onlineBookings ?? onlinePaidTokens.length,
        walkinBookings: existing?.walkinBookings ?? walkinTokens.length,
        platformRevenue: existing?.platformRevenue ?? (onlinePaidTokens.length * (platformFee || 20)),
        chamberConsultationRevenue: existing?.chamberConsultationRevenue ?? consultationCash,
      };
    });

    // Also include any items in breakdownMap that weren't in chambers list
    backendBreakdown.forEach((item) => {
      if (!mergedList.some((m) => m.chamberId === item.chamberId)) {
        mergedList.push(item);
      }
    });

    return mergedList;
  }, [analytics?.chamberBreakdown, chambers, doctors, tokens, platformFee]);

  // Robust live calculation of Doctor analytics
  const effectiveDoctors: DoctorAnalytics[] = useMemo(() => {
    const backendBreakdown = analytics?.doctorBreakdown || [];
    const breakdownMap = new Map<string, DoctorAnalytics>();
    backendBreakdown.forEach((item) => {
      breakdownMap.set(item.doctorId, item);
    });

    const allDoctorList = doctors.length > 0 ? doctors : [];

    const mergedList: DoctorAnalytics[] = allDoctorList.map((doc) => {
      const existing = breakdownMap.get(doc.id);
      const docTokens = tokens.filter((t) => t.doctorId === doc.id);
      const onlinePaidTokens = docTokens.filter((t) => t.source === 'online' && t.bookingFeePaid);
      const walkinTokens = docTokens.filter((t) => t.source === 'walkin' || !t.bookingFeePaid);
      const docChamber = chambers.find((c) => c.id === doc.chamberId);
      const consultationCash = docTokens.reduce((sum, t) => sum + (t.consultationFee || doc.consultationFee || 0), 0);

      return {
        doctorId: doc.id,
        doctorName: doc.name || existing?.doctorName || 'Doctor',
        specialty: doc.specialty || existing?.specialty || 'General Physician',
        chamberId: doc.chamberId || existing?.chamberId || '',
        chamberName: docChamber?.name || existing?.chamberName || 'Main Chamber',
        consultationFee: doc.consultationFee || existing?.consultationFee || 500,
        totalBookings: existing?.totalBookings ?? docTokens.length,
        onlineBookings: existing?.onlineBookings ?? onlinePaidTokens.length,
        walkinBookings: existing?.walkinBookings ?? walkinTokens.length,
        totalConsultationRevenue: existing?.totalConsultationRevenue ?? consultationCash,
        shiftStatus: doc.shiftStatus || existing?.shiftStatus || 'not_started',
        isBookingLive: doc.isBookingLive ?? existing?.isBookingLive ?? true,
      };
    });

    backendBreakdown.forEach((item) => {
      if (!mergedList.some((m) => m.doctorId === item.doctorId)) {
        mergedList.push(item);
      }
    });

    return mergedList;
  }, [analytics?.doctorBreakdown, doctors, chambers, tokens]);

  // Real-time Platform Stats
  const effectiveStats: PlatformStats = useMemo(() => {
    const onlinePaidTokens = tokens.filter((t) => t.source === 'online' && t.bookingFeePaid);
    const totalConsultationCash = tokens.reduce((acc, t) => acc + (t.consultationFee || 0), 0);

    return {
      totalChambers: effectiveChambers.length || chambers.length,
      activeChambers: effectiveChambers.filter((c) => c.status === 'active').length,
      pendingChambers: effectiveChambers.filter((c) => c.status === 'pending').length,
      totalDoctors: effectiveDoctors.length || doctors.length,
      tokensIssuedToday: tokens.length,
      platformRevenueToday: (onlinePaidTokens.length * (platformFee || 20)),
      totalCompletedConsultations: tokens.filter((t) => t.status === 'completed').length,
      activeQueuesCount: doctors.filter((d) => d.shiftStatus === 'in_session').length,
      totalPlatformRevenue: analytics?.stats?.totalPlatformRevenue ?? (onlinePaidTokens.length * (platformFee || 20)),
      totalChamberRevenue: analytics?.stats?.totalChamberRevenue ?? totalConsultationCash,
      totalOnlineBookings: analytics?.stats?.totalOnlineBookings ?? onlinePaidTokens.length,
      totalWalkinBookings: analytics?.stats?.totalWalkinBookings ?? (tokens.length - onlinePaidTokens.length),
    };
  }, [analytics?.stats, effectiveChambers, effectiveDoctors, chambers, doctors, tokens, platformFee]);

  // Filtered Chambers List
  const displayChambers = useMemo(() => {
    return effectiveChambers.filter((ch) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        ch.chamberName.toLowerCase().includes(q) ||
        ch.area.toLowerCase().includes(q) ||
        ch.ownerName.toLowerCase().includes(q) ||
        ch.contactPhone.includes(q);

      if (!matchesSearch) return false;
      if (statusFilter !== 'all' && ch.status !== statusFilter) return false;
      return true;
    });
  }, [effectiveChambers, searchQuery, statusFilter]);

  // Filtered Doctors List
  const displayDoctors = useMemo(() => {
    return effectiveDoctors.filter((doc) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        doc.doctorName.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.chamberName.toLowerCase().includes(q);

      return matchesSearch;
    });
  }, [effectiveDoctors, searchQuery]);

  // Actions
  const handleResolveAnomaly = async (anomalyId: string, action: 'confirm_token' | 'issue_refund' | 'dismiss') => {
    try {
      const res = await api.fixReconciliationAnomaly({ anomalyId, action }, adminToken);
      if (res.success) {
        showToast('Anomaly Resolved', `Action ${action} executed successfully.`, 'success');
        fetchAdminData();
      }
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to resolve anomaly', 'error');
    }
  };

  const handleProcessRefundAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRefundTokenId) {
      showToast('Missing Token', 'Please select or enter a token ID for refund', 'error');
      return;
    }
    setIsProcessingRefund(true);
    try {
      const res = await api.processRefund(
        {
          tokenId: selectedRefundTokenId,
          reason: refundReason || 'Admin issued manual refund',
        },
        adminToken
      );
      if (res.success) {
        showToast('Refund Processed', `Refund of ₹${res.refund.amountInr} initiated. Ref: ${res.refund.gatewayRefundId}`, 'success');
        setSelectedRefundTokenId('');
        setRefundReason('');
        fetchAdminData();
      }
    } catch (err) {
      showToast('Refund Error', err instanceof Error ? err.message : 'Failed to process refund', 'error');
    } finally {
      setIsProcessingRefund(false);
    }
  };

  const handleSetChamberStatus = async (chamberId: string, status: 'active' | 'pending' | 'suspended' | 'rejected', reason?: string) => {
    try {
      await api.setChamberStatus(adminToken, chamberId, status, reason);
      showToast(
        `Chamber ${status.toUpperCase()}`,
        status === 'active'
          ? 'Chamber approved and published to public booking directory'
          : status === 'rejected'
          ? 'Chamber registration rejected'
          : `Chamber marked as ${status}`,
        status === 'active' ? 'success' : 'warning'
      );
      await refreshData();
      await fetchAdminData();
    } catch (err) {
      showToast('Error', 'Failed to update chamber status', 'error');
    }
  };

  const handleDeleteChamber = async (chamberId: string, chamberName: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete '${chamberName}' from the network? This action cannot be undone.`)) {
      return;
    }
    try {
      await api.deleteChamber(adminToken, chamberId);
      showToast('Chamber Deleted', `${chamberName} has been removed from platform`, 'info');
      await refreshData();
      await fetchAdminData();
    } catch (err) {
      showToast('Error', err instanceof Error ? err.message : 'Failed to delete chamber', 'error');
    }
  };

  const handleToggleDoctorBooking = async (doctorId: string, current: boolean) => {
    try {
      await api.updateDoctor(doctorId, { isBookingLive: !current });
      showToast('Doctor Updated', !current ? 'Online booking enabled' : 'Online booking paused', 'info');
      await refreshData();
      await fetchAdminData();
    } catch (err) {
      showToast('Error', 'Failed to update doctor', 'error');
    }
  };

  const handleUpdateDoctorShiftStatus = async (doctorId: string, shiftStatus: 'not_started' | 'in_session' | 'on_break' | 'completed') => {
    try {
      await api.updateDoctor(doctorId, { shiftStatus });
      showToast('Shift Updated', `Doctor shift set to ${shiftStatus.replace('_', ' ').toUpperCase()}`, 'success');
      await refreshData();
      await fetchAdminData();
    } catch (err) {
      showToast('Error', 'Failed to update shift status', 'error');
    }
  };

  const handleSavePlatformSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      await api.updateAdminSettings(adminToken, {
        platformFee: Number(platformFee),
        allowRegistration,
        announcementTicker,
      });
      showToast('Settings Saved', 'Platform fees and global rules updated instantly', 'success');
      await fetchAdminData();
    } catch (err) {
      showToast('Error', 'Failed to save settings', 'error');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const pendingChambersList = effectiveChambers.filter((c) => c.status === 'pending');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-24" id="super-admin-dashboard">
      {/* Top Banner with Platform Telemetry */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gradient-to-br from-slate-950 via-slate-900 to-purple-950 text-white p-6 sm:p-8 rounded-3xl border border-purple-500/30 shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 shrink-0 shadow-lg shadow-purple-500/20">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 bg-purple-500/20 text-purple-300 text-[10px] font-mono font-black uppercase rounded-full border border-purple-500/30">
                Master Governance Plane
              </span>
              <span className="text-xs text-emerald-400 flex items-center gap-1 font-mono font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                Live Network Active
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white mt-1">
              TokenNow Super Admin Control Center
            </h1>
            <p className="text-xs text-purple-200/80 mt-0.5">
              Live multi-chamber financial analytics, doctor rosters, approval dispatch & token telemetry
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchAdminData}
            disabled={loading}
            className="px-4 py-2.5 bg-purple-900/60 hover:bg-purple-800 text-purple-200 text-xs font-bold rounded-xl transition-all border border-purple-700/50 flex items-center gap-2 cursor-pointer"
            id="btn-admin-refresh-telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sync Live Telemetry</span>
          </button>
        </div>
      </div>

      {/* Pending Chamber Approvals Priority Banner */}
      {pendingChambersList.length > 0 && (
        <div className="p-4 sm:p-5 bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-orange-500/15 border-2 border-amber-400/80 rounded-2xl shadow-md space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 animate-bounce" />
              <div>
                <h3 className="text-sm font-black text-amber-950">
                  {pendingChambersList.length} Chamber Application{pendingChambersList.length > 1 ? 's' : ''} Awaiting Super Admin Review
                </h3>
                <p className="text-xs text-amber-800">
                  New clinic onboardings are currently in pending state and hidden from the public patient directory.
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('chambers')}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Review in Chambers Tab
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {pendingChambersList.map((ch) => (
              <div key={ch.chamberId} className="bg-white/90 p-3.5 rounded-xl border border-amber-200 flex items-center justify-between gap-3 shadow-xs">
                <div>
                  <div className="font-black text-slate-900 text-xs">{ch.chamberName}</div>
                  <div className="text-[11px] text-slate-500 font-medium">{ch.area} • Ph: {ch.contactPhone}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleSetChamberStatus(ch.chamberId, 'active')}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs cursor-pointer transition-colors"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleSetChamberStatus(ch.chamberId, 'rejected', 'Failed verification criteria')}
                    className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold rounded-lg cursor-pointer transition-colors"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Primary Financial Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Platform Booking Fee Revenue */}
        <div className="p-6 bg-gradient-to-br from-white to-purple-50/40 rounded-3xl border border-purple-200/80 shadow-sm space-y-2 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-purple-900">Platform Revenue (₹20/Booking)</span>
            <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black font-mono text-purple-950">
            ₹{effectiveStats.totalPlatformRevenue}
          </div>
          <p className="text-xs text-purple-700 font-medium">
            From <strong>{effectiveStats.totalOnlineBookings} online bookings</strong> across all chambers
          </p>
        </div>

        {/* Total Chamber Consultation Cash Flow */}
        <div className="p-6 bg-gradient-to-br from-white to-emerald-50/40 rounded-3xl border border-emerald-200/80 shadow-sm space-y-2 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-900">Chamber Consultation Cash</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black font-mono text-emerald-900">
            ₹{effectiveStats.totalChamberRevenue}
          </div>
          <p className="text-xs text-emerald-700 font-medium">
            Paid directly in cash at clinic reception desks
          </p>
        </div>

        {/* Total Chambers Registered */}
        <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Chambers Network</span>
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black font-mono text-slate-900">
            {effectiveStats.totalChambers}
          </div>
          <div className="flex items-center gap-2 text-[11px] font-bold">
            <span className="text-emerald-600">{effectiveStats.activeChambers} Active</span>
            <span className="text-slate-300">•</span>
            <span className="text-amber-600">{effectiveStats.pendingChambers} Pending</span>
          </div>
        </div>

        {/* Total Doctors Registered */}
        <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Registered Doctors</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Stethoscope className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black font-mono text-slate-900">
            {effectiveStats.totalDoctors}
          </div>
          <p className="text-xs text-slate-500">
            <strong>{effectiveStats.activeQueuesCount} active OPD rooms</strong> in session
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
            activeTab === 'overview' ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Overview & Live Telemetry
        </button>
        <button
          onClick={() => setActiveTab('chambers')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'chambers' ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Chambers & Revenue ({effectiveChambers.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('doctors')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'doctors' ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Stethoscope className="w-3.5 h-3.5" />
          <span>Doctors Breakdown ({effectiveDoctors.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('financials')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'financials' ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <IndianRupee className="w-3.5 h-3.5" />
          <span>Financials & Gateway Ledger ({financialData?.recentTransactions?.length || 0})</span>
        </button>
        <button
          onClick={() => setActiveTab('queues')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'queues' ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Live Queue Stream ({tokens.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'settings' ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Governance Rules</span>
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'logs' ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>Audit Trail ({logs.length})</span>
        </button>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Top Chambers by Revenue & Volume */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chambers Performance Ranking */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-purple-600" />
                  <span>Chambers Performance Ranking ({effectiveChambers.length})</span>
                </h3>
                <button
                  onClick={() => setActiveTab('chambers')}
                  className="text-xs font-bold text-purple-600 hover:text-purple-700 flex items-center gap-1 cursor-pointer"
                >
                  <span>Manage All</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {effectiveChambers.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
                  <p className="text-xs font-bold text-slate-600">No chambers registered yet.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {effectiveChambers.slice(0, 6).map((ch) => (
                    <div key={ch.chamberId} className="py-3.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-black text-slate-900">{ch.chamberName}</h4>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                              ch.status === 'active'
                                ? 'bg-emerald-100 text-emerald-800'
                                : ch.status === 'pending'
                                ? 'bg-amber-100 text-amber-800 animate-pulse'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {ch.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {ch.area} • {ch.doctorCount} Doctors Listed • Ph: {ch.contactPhone}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-xs font-black font-mono text-purple-700">
                            ₹{ch.platformRevenue} <span className="text-[10px] text-slate-400 font-sans font-normal">(Fee)</span>
                          </div>
                          <div className="text-[10px] text-emerald-600 font-mono font-bold">
                            ₹{ch.chamberConsultationRevenue} Cash
                          </div>
                        </div>

                        {ch.status !== 'active' ? (
                          <button
                            onClick={() => handleSetChamberStatus(ch.chamberId, 'active')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors shadow-xs"
                          >
                            Approve
                          </button>
                        ) : (
                          <button
                            onClick={() => handleSetChamberStatus(ch.chamberId, 'suspended', 'Admin suspension')}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            Suspend
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Doctors Top Bookings */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-blue-600" />
                  <span>Doctor Bookings & Consultation Cash ({effectiveDoctors.length})</span>
                </h3>
                <button
                  onClick={() => setActiveTab('doctors')}
                  className="text-xs font-bold text-purple-600 hover:text-purple-700 flex items-center gap-1 cursor-pointer"
                >
                  <span>Manage All</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {effectiveDoctors.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
                  <p className="text-xs font-bold text-slate-600">No doctors registered yet.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {effectiveDoctors.slice(0, 6).map((doc) => (
                    <div key={doc.doctorId} className="py-3.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-black text-slate-900">Dr. {doc.doctorName.replace(/^Dr\.?\s*/i, '')}</h4>
                          <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded text-[9px] font-bold">
                            {doc.specialty}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{doc.chamberName} • Fee: ₹{doc.consultationFee}</p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-xs font-black font-mono text-slate-900">
                            {doc.totalBookings} Tokens ({doc.onlineBookings} Online / {doc.walkinBookings} Walkin)
                          </div>
                          <div className="text-[10px] text-emerald-600 font-mono font-bold">
                            ₹{doc.totalConsultationRevenue} Collected
                          </div>
                        </div>

                        <button
                          onClick={() => handleToggleDoctorBooking(doc.doctorId, doc.isBookingLive)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors border ${
                            doc.isBookingLive
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                              : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {doc.isBookingLive ? 'Live' : 'Paused'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CHAMBERS TAB (Granular Booking & Revenue Breakdown + Approval/Reject Controls) */}
      {activeTab === 'chambers' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-purple-600" />
                <span>Chamber Granular Financial & Booking Breakdown</span>
              </h3>
              <p className="text-xs text-slate-500">
                Full audit of all clinic chambers, bookings count, platform fee generated, and instant approval / suspension dispatch
              </p>
            </div>

            {/* Filter controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search chamber / area / phone..."
                  className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="pending">Pending Approval</option>
                <option value="suspended">Suspended</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {displayChambers.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-xs font-bold text-slate-600">No chambers matching search criteria.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                    <th className="py-3 px-4">Chamber Details</th>
                    <th className="py-3 px-4">Owner & Contact</th>
                    <th className="py-3 px-4 text-center">Doctors</th>
                    <th className="py-3 px-4 text-center">Total Bookings</th>
                    <th className="py-3 px-4 text-right">Platform Revenue (₹20)</th>
                    <th className="py-3 px-4 text-right">Chamber Cash Volume</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Super Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayChambers.map((ch) => (
                    <tr key={ch.chamberId} className="hover:bg-slate-50/80 transition-colors">
                      {/* Name & Area */}
                      <td className="py-3.5 px-4">
                        <div className="font-black text-slate-900 text-sm">{ch.chamberName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{ch.area}</div>
                      </td>

                      {/* Owner & Phone */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800">{ch.ownerName || 'Chamber Desk'}</div>
                        <div className="text-[11px] text-slate-500 font-mono">+91 {ch.contactPhone}</div>
                      </td>

                      {/* Doctors count */}
                      <td className="py-3.5 px-4 text-center font-bold font-mono">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-800 rounded-md font-bold">
                          {ch.doctorCount} Doctors
                        </span>
                      </td>

                      {/* Total Bookings */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="font-black font-mono text-slate-900">{ch.totalBookings}</div>
                        <div className="text-[10px] text-slate-400">
                          {ch.onlineBookings} online • {ch.walkinBookings} walk-in
                        </div>
                      </td>

                      {/* Platform Revenue */}
                      <td className="py-3.5 px-4 text-right font-black font-mono text-purple-700 text-sm">
                        ₹{ch.platformRevenue}
                      </td>

                      {/* Chamber Cash Turnover */}
                      <td className="py-3.5 px-4 text-right font-black font-mono text-emerald-700 text-sm">
                        ₹{ch.chamberConsultationRevenue}
                      </td>

                      {/* Status Badge */}
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            ch.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ch.status === 'pending'
                              ? 'bg-amber-100 text-amber-800 animate-pulse'
                              : ch.status === 'suspended'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {ch.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => {
                            const fullChamber = chambers.find((c) => c.id === ch.chamberId) || ({
                              id: ch.chamberId,
                              name: ch.chamberName,
                              slug: (ch as any).slug || ch.chamberId,
                              area: ch.area,
                              status: ch.status,
                            } as any);
                            setSelectedQrChamber(fullChamber);
                            setIsAdminQrModalOpen(true);
                          }}
                          className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-[10px] font-bold cursor-pointer transition-colors inline-flex items-center gap-1 shadow-2xs"
                          title="Manage Chamber QR Code & Print Standee"
                          id={`btn-admin-qr-${ch.chamberId}`}
                        >
                          <QrCode className="w-3 h-3 text-indigo-600" />
                          <span>QR Code</span>
                        </button>

                        {ch.status !== 'active' && (
                          <button
                            onClick={() => handleSetChamberStatus(ch.chamberId, 'active')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors shadow-xs"
                            title="Approve & publish to public directory"
                          >
                            Approve
                          </button>
                        )}

                        {ch.status === 'active' && (
                          <button
                            onClick={() => handleSetChamberStatus(ch.chamberId, 'suspended', 'Admin suspension')}
                            className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                            title="Temporary pause chamber"
                          >
                            Suspend
                          </button>
                        )}

                        {ch.status !== 'rejected' && (
                          <button
                            onClick={() => handleSetChamberStatus(ch.chamberId, 'rejected', 'Failed platform criteria')}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                            title="Reject chamber application"
                          >
                            Reject
                          </button>
                        )}

                        <button
                          onClick={() => handleDeleteChamber(ch.chamberId, ch.chamberName)}
                          className="px-2 py-1 bg-slate-100 hover:bg-rose-100 hover:text-rose-700 text-slate-500 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                          title="Delete Chamber from Network"
                        >
                          <Trash2 className="w-3 h-3 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* DOCTORS TAB (Doctor-level Bookings & Consultation Turnover Breakdown) */}
      {activeTab === 'doctors' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-blue-600" />
                <span>Doctor Bookings & Cash Collection Analytics</span>
              </h3>
              <p className="text-xs text-slate-500">
                Breakdown of bookings per doctor under each chamber, consultation cash volume, shift states & booking controls
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter doctor / specialty / chamber..."
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {displayDoctors.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-xs font-bold text-slate-600">No doctors found.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                    <th className="py-3 px-4">Doctor</th>
                    <th className="py-3 px-4">Specialty</th>
                    <th className="py-3 px-4">Associated Chamber</th>
                    <th className="py-3 px-4 text-center">Consultation Fee</th>
                    <th className="py-3 px-4 text-center">Total Bookings</th>
                    <th className="py-3 px-4 text-right">Doctor Cash Turnover</th>
                    <th className="py-3 px-4 text-center">OPD Shift Status</th>
                    <th className="py-3 px-4 text-right">Booking Control</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayDoctors.map((doc) => (
                    <tr key={doc.doctorId} className="hover:bg-slate-50/80 transition-colors">
                      {/* Doctor Name */}
                      <td className="py-3.5 px-4 font-bold text-slate-900 text-sm">
                        Dr. {doc.doctorName.replace(/^Dr\.?\s*/i, '')}
                      </td>

                      {/* Specialty */}
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-md text-[10px] font-bold">
                          {doc.specialty}
                        </span>
                      </td>

                      {/* Chamber */}
                      <td className="py-3.5 px-4 font-medium text-slate-800">
                        {doc.chamberName}
                      </td>

                      {/* Consultation Fee */}
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-900">
                        ₹{doc.consultationFee}
                      </td>

                      {/* Total Bookings */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="font-black font-mono text-slate-900">{doc.totalBookings}</div>
                        <div className="text-[10px] text-slate-400">
                          {doc.onlineBookings} online • {doc.walkinBookings} walk-in
                        </div>
                      </td>

                      {/* Total Consultation Cash */}
                      <td className="py-3.5 px-4 text-right font-black font-mono text-emerald-700 text-sm">
                        ₹{doc.totalConsultationRevenue}
                      </td>

                      {/* OPD Shift Status Selector */}
                      <td className="py-3.5 px-4 text-center">
                        <select
                          value={doc.shiftStatus}
                          onChange={(e) => handleUpdateDoctorShiftStatus(doc.doctorId, e.target.value as any)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold border border-slate-300 bg-white cursor-pointer"
                        >
                          <option value="not_started">Not Started</option>
                          <option value="in_session">🟢 In Session</option>
                          <option value="on_break">🟡 On Break</option>
                          <option value="completed">⚪ Completed</option>
                        </select>
                      </td>

                      {/* Live Booking Toggle */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleToggleDoctorBooking(doc.doctorId, doc.isBookingLive)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition-colors border ${
                            doc.isBookingLive
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                              : 'bg-slate-100 border-slate-300 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {doc.isBookingLive ? 'Booking Live' : 'Booking Paused'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* FINANCIALS & RECONCILIATION TAB */}
      {activeTab === 'financials' && (
        <div className="space-y-6">
          {/* Top Financial KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Gross Online Processed</span>
                <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <IndianRupee className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-black font-mono text-slate-900">
                ₹{financialData?.summary.grossOnlineAmountInr ?? effectiveStats.totalPlatformRevenue}
              </div>
              <p className="text-xs text-slate-500">
                <strong>{financialData?.summary.totalTransactionsCount ?? effectiveStats.totalOnlineBookings} transactions</strong> captured
              </p>
            </div>

            <div className="p-6 bg-gradient-to-br from-white to-emerald-50/50 rounded-3xl border border-emerald-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-900">Net Platform Revenue</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-black font-mono text-emerald-950">
                ₹{financialData?.summary.netPlatformRevenueInr ?? effectiveStats.totalPlatformRevenue}
              </div>
              <p className="text-xs text-emerald-700">
                100% of ₹20 platform booking fees retained
              </p>
            </div>

            <div className="p-6 bg-white rounded-3xl border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Refunds Issued</span>
                <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                  <RotateCcw className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-black font-mono text-rose-600">
                ₹{financialData?.summary.totalRefundsInr ?? 0}
              </div>
              <p className="text-xs text-slate-500">
                <strong>{financialData?.summary.totalRefundsCount ?? 0} refunds</strong> processed
              </p>
            </div>

            <div className={`p-6 rounded-3xl border shadow-sm space-y-2 ${
              (financialData?.summary.unresolvedAnomaliesCount || 0) > 0
                ? 'bg-amber-50/60 border-amber-300'
                : 'bg-white border-slate-200'
            }`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Reconciliation Status</span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                  (financialData?.summary.unresolvedAnomaliesCount || 0) > 0
                    ? 'bg-amber-500 text-white'
                    : 'bg-emerald-100 text-emerald-700'
                }`}>
                  <ShieldAlert className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-black font-mono text-slate-900">
                {financialData?.summary.unresolvedAnomaliesCount || 0}
              </div>
              <p className="text-xs text-slate-500">
                {(financialData?.summary.unresolvedAnomaliesCount || 0) === 0
                  ? 'Zero ledger discrepancies'
                  : 'Action required on pending anomalies'}
              </p>
            </div>
          </div>

          {/* Reconciliation Engine & Manual Refund Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Reconciliation Anomalies */}
            <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-purple-600" />
                    <span>Cashfree vs Internal Ledger Reconciliation Engine</span>
                  </h3>
                  <p className="text-xs text-slate-500">Real-time discrepancy detection across payment gateway callbacks and database tokens</p>
                </div>
                <button
                  onClick={fetchAdminData}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Re-scan</span>
                </button>
              </div>

              {(!financialData?.anomalies || financialData.anomalies.length === 0) ? (
                <div className="p-8 text-center bg-emerald-50/50 rounded-2xl border border-emerald-200/80 space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <h4 className="text-sm font-bold text-emerald-900">All Gateway Payments Perfectly Reconciled</h4>
                  <p className="text-xs text-emerald-700">Every Cashfree captured transaction has a valid confirmed token and ledger entry.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {financialData.anomalies.map((anom) => (
                    <div key={anom.id} className="p-4 rounded-2xl border border-amber-200 bg-amber-50/50 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-amber-200 text-amber-900">
                              {anom.type.replace('_', ' ')}
                            </span>
                            <span className="text-xs font-mono font-bold text-slate-900">Token ID: {anom.tokenId || 'N/A'}</span>
                          </div>
                          <p className="text-xs text-slate-700">{anom.description}</p>
                        </div>
                        <span className="text-xs font-bold text-amber-900 font-mono">₹{anom.amountInr}</span>
                      </div>

                      {anom.status === 'open' ? (
                        <div className="flex items-center gap-2 pt-1 border-t border-amber-200/60">
                          <button
                            onClick={() => handleResolveAnomaly(anom.id, 'confirm_token')}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
                          >
                            Confirm Token Slot
                          </button>
                          <button
                            onClick={() => handleResolveAnomaly(anom.id, 'issue_refund')}
                            className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
                          >
                            Issue Refund
                          </button>
                          <button
                            onClick={() => handleResolveAnomaly(anom.id, 'dismiss')}
                            className="px-3 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg transition-colors cursor-pointer"
                          >
                            Dismiss
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] font-bold text-slate-500">Resolved: {anom.resolution}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Manual Refund Dispatch Form */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <RotateCcw className="w-5 h-5 text-rose-600" />
                  <span>Instant Refund Dispatch</span>
                </h3>
                <p className="text-xs text-slate-500">Initiate automated 100% refund of ₹20 booking fee to patient source account</p>
              </div>

              <form onSubmit={handleProcessRefundAction} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Target Token ID</label>
                  <input
                    type="text"
                    value={selectedRefundTokenId}
                    onChange={(e) => setSelectedRefundTokenId(e.target.value)}
                    placeholder="e.g. tok_1740000000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono focus:bg-white focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Refund Reason</label>
                  <input
                    type="text"
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    placeholder="e.g. Doctor emergency cancelled shift"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:bg-white focus:outline-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isProcessingRefund}
                  className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-rose-600/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className={`w-3.5 h-3.5 ${isProcessingRefund ? 'animate-spin' : ''}`} />
                  <span>{isProcessingRefund ? 'Processing Refund...' : 'Issue ₹20 Instant Refund'}</span>
                </button>
              </form>
            </div>
          </div>

          {/* Gateway Transactions Ledger Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">Live Gateway Transactions Ledger</h3>
                <p className="text-xs text-slate-500">Immutable ledger of all verified online payments with Cashfree reference identifiers</p>
              </div>
            </div>

            {(!financialData?.recentTransactions || financialData.recentTransactions.length === 0) ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
                <p className="text-xs font-bold text-slate-600">No gateway transactions recorded yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600 border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                      <th className="py-3 px-4">Time</th>
                      <th className="py-3 px-4">Token #</th>
                      <th className="py-3 px-4">Patient</th>
                      <th className="py-3 px-4">Gateway Payment ID</th>
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {financialData.recentTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 text-slate-400">
                          {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="py-3 px-4 font-bold text-purple-900 font-sans">
                          {tx.tokenNumber}
                        </td>
                        <td className="py-3 px-4 font-sans font-medium text-slate-800">
                          {tx.patientName}
                        </td>
                        <td className="py-3 px-4 text-slate-700 select-all">
                          {tx.gatewayPaymentId}
                        </td>
                        <td className="py-3 px-4 text-slate-500">
                          {tx.gatewayOrderId}
                        </td>
                        <td className="py-3 px-4 uppercase text-slate-600 font-sans text-[10px] font-bold">
                          {tx.paymentMethod}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-700 font-sans">
                          ₹{tx.grossAmountInr}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            ['success', 'captured'].includes(String(tx.status).toLowerCase())
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : String(tx.status).toLowerCase() === 'refunded'
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}>
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* LIVE QUEUE STREAM ACROSS ENTIRE NETWORK */}
      {activeTab === 'queues' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-purple-600" />
              <span>Full Network Live Token Stream ({tokens.length} Total Tokens)</span>
            </h3>
            <span className="text-xs text-slate-400 font-mono">Real-time synchronized across all chambers</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600 border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50/50">
                  <th className="py-3 px-4">Token #</th>
                  <th className="py-3 px-4">Patient Name & Phone</th>
                  <th className="py-3 px-4">Doctor & Chamber</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Fee Status</th>
                  <th className="py-3 px-4 text-right">Current Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tokens.slice(0, 50).map((t) => {
                  const doc = doctors.find((d) => d.id === t.doctorId);
                  const cham = chambers.find((c) => c.id === t.chamberId);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-black text-slate-900">
                        {t.tokenNumber}
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-800">
                        <div>{t.patientName} ({t.patientAge}y)</div>
                        <div className="text-[10px] text-slate-400 font-mono">+91 {t.patientPhone}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">Dr. {doc?.name.replace(/^Dr\.?\s*/i, '') || 'Doctor'}</div>
                        <div className="text-[10px] text-slate-500">{cham?.name || 'Chamber'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          t.source === 'online' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                        }`}>
                          {t.source}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-emerald-700 font-bold">
                        {t.bookingFeePaid ? '₹20 Online Paid' : 'Walk-In'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          t.status === 'in-consultation'
                            ? 'bg-emerald-500 text-white animate-pulse'
                            : t.status === 'completed'
                            ? 'bg-slate-100 text-slate-700'
                            : 'bg-blue-50 text-blue-700'
                        }`}>
                          {t.status.replace('-', ' ')}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PLATFORM GOVERNANCE SETTINGS */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6 max-w-3xl">
          <div>
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-purple-600" />
              <span>Platform Governance & Financial Rules</span>
            </h3>
            <p className="text-xs text-slate-500">Configure global rates, public onboarding rules, and emergency broadcasts</p>
          </div>

          <form onSubmit={handleSavePlatformSettings} className="space-y-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Fixed Online Token Booking Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                max="500"
                required
                value={platformFee}
                onChange={(e) => setPlatformFee(Number(e.target.value))}
                className="w-full max-w-xs px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-sm font-bold focus:bg-white focus:outline-none"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Default is ₹20 charged to patient per online booking. Clinic consultations remain 100% cash-at-chamber.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="check-allow-registration"
                checked={allowRegistration}
                onChange={(e) => setAllowRegistration(e.target.checked)}
                className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
              />
              <label htmlFor="check-allow-registration" className="text-xs font-bold text-slate-800">
                Allow New Clinics to Submit Self-Registration Applications
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Emergency System Broadcast Ticker
              </label>
              <input
                type="text"
                value={announcementTicker}
                onChange={(e) => setAnnouncementTicker(e.target.value)}
                placeholder="e.g. All Purulia town OPDs operational normally today."
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSavingSettings}
              className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-purple-600/30 flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{isSavingSettings ? 'Saving Settings...' : 'Update Platform Settings'}</span>
            </button>
          </form>
        </div>
      )}

      {/* AUDIT LOGS TAB */}
      {activeTab === 'logs' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-purple-600" />
            <span>Platform Security & Transaction Audit Trail</span>
          </h3>

          {logs.length === 0 ? (
            <p className="text-xs text-slate-500">No logs recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] uppercase font-bold text-slate-400 bg-slate-50">
                    <th className="py-2.5 px-3">Time</th>
                    <th className="py-2.5 px-3">Actor</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3">Entity ID</th>
                    <th className="py-2.5 px-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {logs.slice(0, 50).map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 text-slate-400">
                        {new Date(l.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">{l.actor}</td>
                      <td className="py-2.5 px-3 font-bold text-purple-700">{l.action}</td>
                      <td className="py-2.5 px-3 text-slate-500">{l.entityId || '-'}</td>
                      <td className="py-2.5 px-3 text-slate-700">{typeof l.details === 'string' ? l.details : JSON.stringify(l.details || '')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {/* Super Admin Dedicated QR Code & Standee Management Modal */}
      <AdminChamberQrModal
        isOpen={isAdminQrModalOpen}
        chamber={selectedQrChamber}
        onClose={() => {
          setIsAdminQrModalOpen(false);
          setSelectedQrChamber(null);
        }}
      />
    </div>
  );
};
