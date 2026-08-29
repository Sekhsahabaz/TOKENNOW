import React from 'react';
import {
  CheckCircle2,
  Clock,
  XCircle,
  Coffee,
  Calendar,
  AlertCircle
} from 'lucide-react';
import type { Doctor } from '../../types/index';

interface Props {
  doctor: Doctor;
  size?: 'sm' | 'md' | 'lg';
  showNote?: boolean;
  className?: string;
  compact?: boolean;
}

export const DoctorStatusBadge: React.FC<Props> = ({
  doctor,
  size = 'md',
  showNote = false,
  className = '',
  compact = false,
}) => {
  const status = doctor.shiftStatus || 'not_started';
  const isLive = status === 'in_session' || status === 'arrived';
  const isDelayed = status === 'delayed';
  const isAbsent = status === 'absent' || !doctor.isAvailableToday;
  const isOnBreak = status === 'on_break';
  const isCompleted = status === 'completed';

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 font-bold gap-1 leading-tight',
    md: 'text-xs px-2.5 py-0.5 font-bold gap-1.5 leading-tight',
    lg: 'text-sm px-3 py-1 font-extrabold gap-2 leading-tight'
  };

  const iconSizes = {
    sm: 'w-2.5 h-2.5',
    md: 'w-3 h-3',
    lg: 'w-3.5 h-3.5'
  };

  const getStatusDisplay = () => {
    if (isAbsent) {
      return {
        label: compact ? 'Absent' : 'Absent Today',
        subtext: doctor.absenceReason || doctor.statusNote || 'Doctor is not consulting today',
        bg: 'bg-rose-50 text-rose-700 border-rose-200',
        noteBg: 'bg-rose-50 text-rose-800 border-rose-200',
        dot: 'bg-rose-500',
        icon: XCircle
      };
    }
    if (isLive) {
      return {
        label: compact ? 'Live' : 'Live OPD',
        subtext: doctor.arrivedAt ? `Doctor arrived at ${doctor.arrivedAt} • OPD active` : (doctor.statusNote || 'Doctor present in chamber • Live OPD'),
        bg: 'bg-emerald-50 text-emerald-800 border-emerald-300',
        noteBg: 'bg-emerald-50/70 text-emerald-900 border-emerald-200',
        dot: 'bg-emerald-500 animate-pulse',
        icon: CheckCircle2
      };
    }
    if (isDelayed) {
      const delay = doctor.delayMinutes || 20;
      const label = compact
        ? `+${delay}m Late`
        : doctor.expectedArrivalTime
        ? `Late (~${doctor.expectedArrivalTime})`
        : `Late (+${delay}m)`;
      return {
        label,
        subtext: doctor.statusNote || `Doctor is delayed by ~${delay} mins${doctor.expectedArrivalTime ? ` (ETA: ${doctor.expectedArrivalTime})` : ''}`,
        bg: 'bg-amber-50 text-amber-800 border-amber-300',
        noteBg: 'bg-amber-50 text-amber-900 border-amber-200',
        dot: 'bg-amber-500 animate-ping',
        icon: Clock
      };
    }
    if (isOnBreak) {
      return {
        label: '15m Break',
        subtext: doctor.statusNote || 'Doctor is on a short 15-minute break',
        bg: 'bg-purple-50 text-purple-700 border-purple-200',
        noteBg: 'bg-purple-50 text-purple-800 border-purple-200',
        dot: 'bg-purple-500',
        icon: Coffee
      };
    }
    if (isCompleted) {
      return {
        label: 'OPD Ended',
        subtext: doctor.statusNote || 'Today’s OPD session has concluded',
        bg: 'bg-slate-100 text-slate-700 border-slate-200',
        noteBg: 'bg-slate-50 text-slate-700 border-slate-200',
        dot: 'bg-slate-400',
        icon: Calendar
      };
    }
    return {
      label: 'Scheduled',
      subtext: doctor.todayTiming || 'Consultation will start as scheduled',
      bg: 'bg-slate-100 text-slate-700 border-slate-200',
      noteBg: 'bg-slate-50 text-slate-700 border-slate-200',
      dot: 'bg-blue-500',
      icon: Clock
    };
  };

  const config = getStatusDisplay();
  const Icon = config.icon;

  const hasSpecialNote = Boolean(
    doctor.statusNote ||
    isDelayed ||
    isAbsent ||
    doctor.expectedArrivalTime
  );

  return (
    <div className={`inline-flex flex-col max-w-full ${className}`}>
      {/* Crisp Pill Badge (Guaranteed to fit comfortably in card headers) */}
      <span
        className={`inline-flex items-center shrink-0 self-start rounded-full border shadow-2xs transition-all whitespace-nowrap overflow-hidden ${sizeClasses[size]} ${config.bg}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dot}`} />
        <Icon className={`${iconSizes[size]} shrink-0`} />
        <span className="truncate">{config.label}</span>
      </span>

      {/* Optional Note Callout (Wrapped inside neat card boundary) */}
      {showNote && hasSpecialNote && (
        <div
          className={`mt-2 p-2 rounded-xl border text-[11px] leading-tight font-medium flex items-start gap-1.5 w-full break-words ${config.noteBg}`}
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-80" />
          <span className="flex-1 break-words">
            {doctor.statusNote || config.subtext}
          </span>
        </div>
      )}
    </div>
  );
};
