import React from 'react';
import { useApp } from '../../context/AppContext';
import { normalizeRole } from '../../types/rbac';
import { PatientHeader } from '../headers/PatientHeader';
import { ChamberHeader } from '../headers/ChamberHeader';
import { DoctorHeader } from '../headers/DoctorHeader';
import { AdminHeader } from '../headers/AdminHeader';

export const Header: React.FC = () => {
  const { currentUser, currentView } = useApp();
  const canonicalRole = normalizeRole(currentUser?.role);

  // 1. Super Admin Header - ONLY if verified ADMIN role
  if (canonicalRole === 'ADMIN' && currentView === 'admin_dashboard') {
    return <AdminHeader />;
  }

  // 2. Doctor OPD Console Header - ONLY if verified DOCTOR role
  if (canonicalRole === 'DOCTOR' && currentView === 'doctor_dashboard') {
    return <DoctorHeader />;
  }

  // 3. Chamber Desk / Receptionist Header - ONLY if verified CHAMBER_OWNER or RECEPTIONIST
  if ((canonicalRole === 'CHAMBER_OWNER' || canonicalRole === 'RECEPTIONIST') && currentView === 'chamber_dashboard') {
    return <ChamberHeader />;
  }

  // 4. Default Patient & Visitor Header
  return <PatientHeader />;
};
