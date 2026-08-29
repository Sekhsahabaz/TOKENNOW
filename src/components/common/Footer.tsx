import React from 'react';
import {
  Activity,
  ShieldCheck,
  MapPin,
  Phone,
  Mail,
  Clock,
  Building2,
  Stethoscope,
  Tv,
  Ticket,
  Compass,
  FileText,
  HelpCircle,
  Lock,
  ArrowUpRight,
  HeartHandshake,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const Footer: React.FC = () => {
  const {
    setCurrentView,
    openChamberRegistrationModal,
    openSecretAdminModal,
    openAuthModal,
    setSearchQuery
  } = useApp();

  const handleSpecialtyClick = (specialty: string) => {
    setSearchQuery(specialty);
    setCurrentView('explore');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavClick = (view: 'home' | 'explore' | 'appointments' | 'tv_view') => {
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800/80 font-sans" id="main-footer">
      {/* Top Value Assurance & Feature Banner */}
      <div className="border-b border-slate-850 bg-slate-900/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                <Ticket className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-black text-white uppercase tracking-wider">Instant Online Token</h4>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">₹20 flat fee • Guaranteed queue spot</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-black text-white uppercase tracking-wider">Live OPD Queue</h4>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">Real-time status & doctor call bell</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-black text-white uppercase tracking-wider">Direct Chamber Cash</h4>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">Doctor fee paid directly at clinic</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-900/80 border border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                <Tv className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-black text-white uppercase tracking-wider">Waiting Hall TV Sync</h4>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">Audible chime & Bengali speech alerts</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Sitemap Directory Structure */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          
          {/* Col 1: Brand & Purpose (4 cols on lg) */}
          <div className="lg:col-span-4 space-y-4">
            <div
              className="flex items-center gap-3 cursor-pointer group"
              onClick={() => handleNavClick('home')}
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 ring-1 ring-blue-400/30 group-hover:scale-105 transition-transform">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <span className="text-2xl font-black tracking-tight text-white leading-none">
                  Token<span className="text-blue-400">Now</span>
                </span>
                <span className="block text-[10px] font-black uppercase tracking-wider text-blue-400 mt-0.5">
                  Purulia Healthcare Gateway
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed font-normal">
              Purulia’s dedicated multi-chamber Out-Patient Department queue orchestration system. Connecting patients, specialist doctors, and clinic reception desks for a seamless, zero-wait healthcare journey.
            </p>

            {/* Quick Contact & Hub Details */}
            <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800/90 space-y-2.5 text-xs text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <span className="leading-snug">Main Town Clinic Hub, Court Road, Purulia, WB 723101</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-mono font-bold text-white">+91 94340 12345 (OPD Helpline)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>support@tokennow.in</span>
              </div>
            </div>

            {/* Safety & Trust Badges */}
            <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1">
              <span className="flex items-center gap-1 text-emerald-400 font-bold bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded-md">
                <ShieldCheck className="w-3.5 h-3.5" /> 256-Bit SSL
              </span>
              <span className="flex items-center gap-1 text-blue-300 font-bold bg-blue-950/60 border border-blue-800/60 px-2 py-0.5 rounded-md">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified Chambers
              </span>
            </div>
          </div>

          {/* Col 2: Patient Sitemap (2.5 cols on lg) */}
          <div className="lg:col-span-3 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-850">
              <Compass className="w-4 h-4 text-blue-400" />
              <h4 className="text-xs font-black text-white uppercase tracking-wider">Patient Sitemap</h4>
            </div>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  onClick={() => handleNavClick('home')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center justify-between w-full py-1 group text-left"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform">Home / Quick Booking</span>
                  <ArrowUpRight className="w-3 h-3 text-slate-600 group-hover:text-blue-400 transition-colors" />
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNavClick('explore')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center justify-between w-full py-1 group text-left"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform">Find Specialist Doctors</span>
                  <ArrowUpRight className="w-3 h-3 text-slate-600 group-hover:text-blue-400 transition-colors" />
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNavClick('appointments')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center justify-between w-full py-1 group text-left"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform">Live Token & Queue Tracker</span>
                  <ArrowUpRight className="w-3 h-3 text-slate-600 group-hover:text-blue-400 transition-colors" />
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNavClick('tv_view')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center justify-between w-full py-1 group text-left"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform">Waiting Hall Smart TV Display</span>
                  <ArrowUpRight className="w-3 h-3 text-slate-600 group-hover:text-blue-400 transition-colors" />
                </button>
              </li>
              <li>
                <button
                  onClick={() => openAuthModal('patient')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center justify-between w-full py-1 group text-left"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform">Patient Login & Family Profiles</span>
                  <ArrowUpRight className="w-3 h-3 text-slate-600 group-hover:text-blue-400 transition-colors" />
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Clinics & Doctors Sitemap (2.5 cols on lg) */}
          <div className="lg:col-span-3 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-850">
              <Stethoscope className="w-4 h-4 text-emerald-400" />
              <h4 className="text-xs font-black text-white uppercase tracking-wider">Clinics & Doctors</h4>
            </div>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  onClick={openChamberRegistrationModal}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center justify-between w-full py-1 group text-left"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform">Register Clinic / Chamber</span>
                  <ArrowUpRight className="w-3 h-3 text-slate-600 group-hover:text-emerald-400 transition-colors" />
                </button>
              </li>
              <li>
                <button
                  onClick={() => openAuthModal('chamber_admin')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center justify-between w-full py-1 group text-left"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform">Reception Desk Console</span>
                  <ArrowUpRight className="w-3 h-3 text-slate-600 group-hover:text-emerald-400 transition-colors" />
                </button>
              </li>
              <li>
                <button
                  onClick={() => openAuthModal('doctor')}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center justify-between w-full py-1 group text-left"
                >
                  <span className="group-hover:translate-x-0.5 transition-transform">Doctor Consultation Suite</span>
                  <ArrowUpRight className="w-3 h-3 text-slate-600 group-hover:text-emerald-400 transition-colors" />
                </button>
              </li>
              <li>
                <span className="text-slate-500 py-1 flex items-center justify-between">
                  <span>Walk-in Thermal Slip Printing</span>
                  <span className="text-[10px] text-slate-600 font-mono">58mm/80mm</span>
                </span>
              </li>
              <li>
                <span className="text-slate-500 py-1 flex items-center justify-between">
                  <span>Shift Delays & Break Controls</span>
                  <span className="text-[10px] text-emerald-500 font-bold">Auto Broadcast</span>
                </span>
              </li>
            </ul>
          </div>

          {/* Col 4: Top Specialties & Locality (2 cols on lg) */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-850">
              <Building2 className="w-4 h-4 text-amber-400" />
              <h4 className="text-xs font-black text-white uppercase tracking-wider">Purulia Specialties</h4>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {['Cardiology', 'General Medicine', 'Pediatrics', 'Orthopedics', 'Gynecology', 'Neurology', 'ENT', 'Dermatology'].map((spec) => (
                <button
                  key={spec}
                  onClick={() => handleSpecialtyClick(spec)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800 transition-all cursor-pointer"
                >
                  {spec}
                </button>
              ))}
            </div>
            <div className="pt-2">
              <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider block mb-1">
                Coverage Locations
              </span>
              <p className="text-[11px] text-slate-500">
                Court Rd • Station Rd • Ranchi Rd • Central Bus Stand • Sadar Hospital Area
              </p>
            </div>
          </div>

        </div>

        {/* Emergency Care Disclaimer Box */}
        <div className="mt-10 p-4 rounded-2xl bg-amber-950/20 border border-amber-800/40 text-amber-200/90 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <span className="font-extrabold text-amber-300 uppercase tracking-wide mr-1">Medical Notice:</span>
            TokenNow is an appointment and queue management system for routine Out-Patient Department (OPD) clinic consultations. For acute medical emergencies or trauma cases, please immediately report to the nearest government emergency hospital or call emergency ambulance services (102 / 108).
          </div>
        </div>

        {/* Bottom Bar: Copyright, Telemetry, Security Pass */}
        <div className="border-t border-slate-850 mt-10 pt-6 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/60 border border-emerald-800/50 text-emerald-400 text-[10px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              All OPD Nodes Active
            </span>
            <p
              onDoubleClick={openSecretAdminModal}
              className="cursor-default select-none hover:text-slate-400 transition-colors"
              title="TokenNow Production Platform"
              id="footer-copyright-text"
            >
              © {new Date().getFullYear()} TokenNow.in • Purulia Chamber Network.
            </p>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span className="hover:text-white transition-colors cursor-pointer" onClick={() => handleNavClick('home')}>
              Privacy Policy
            </span>
            <span>•</span>
            <span className="hover:text-white transition-colors cursor-pointer" onClick={() => handleNavClick('home')}>
              Terms & ₹20 Token Policy
            </span>
            <span>•</span>
            <span className="hover:text-white transition-colors cursor-pointer" onClick={() => handleNavClick('home')}>
              Chamber SLA
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

