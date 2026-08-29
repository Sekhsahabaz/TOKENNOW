import { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  can,
  isAdmin,
  isChamberOwner,
  isDoctor,
  isReceptionist,
  isPatient,
  canAccessChamber,
  canAccessDoctor,
  canManageToken,
  canViewPatientData,
} from '../utils/rbac';
import { normalizeRole, type AppPermission, type UserRole } from '../types/rbac';
import type { Token } from '../types/index';

export function useAuthorization() {
  const { currentUser, chambers } = useApp();

  const userRole: UserRole = useMemo(() => {
    return normalizeRole(currentUser?.role);
  }, [currentUser?.role]);

  // Derived user chambers
  const ownedChamberIds = useMemo(() => {
    if (!currentUser || userRole !== 'CHAMBER_OWNER') return [];
    if (currentUser.linkedChamberId) return [currentUser.linkedChamberId];
    return chambers
      .filter((c) => c.ownerName === currentUser.name || c.contactPhone === currentUser.phone)
      .map((c) => c.id);
  }, [currentUser, userRole, chambers]);

  const checkCan = (permission: AppPermission): boolean => {
    return can(currentUser, permission);
  };

  const checkCanAccessChamber = (chamberId: string): boolean => {
    return canAccessChamber(currentUser, chamberId, ownedChamberIds);
  };

  const checkCanAccessDoctor = (doctorId: string): boolean => {
    return canAccessDoctor(currentUser, doctorId);
  };

  const checkCanManageToken = (token: Token): boolean => {
    return canManageToken(currentUser, token, ownedChamberIds);
  };

  const checkCanViewPatientData = (patientUserId: string, token?: Token): boolean => {
    return canViewPatientData(currentUser, patientUserId, token);
  };

  return {
    currentUser,
    userRole,
    isAdmin: isAdmin(currentUser),
    isChamberOwner: isChamberOwner(currentUser),
    isDoctor: isDoctor(currentUser),
    isReceptionist: isReceptionist(currentUser),
    isPatient: isPatient(currentUser),
    can: checkCan,
    canAccessChamber: checkCanAccessChamber,
    canAccessDoctor: checkCanAccessDoctor,
    canManageToken: checkCanManageToken,
    canViewPatientData: checkCanViewPatientData,
    ownedChamberIds,
  };
}
