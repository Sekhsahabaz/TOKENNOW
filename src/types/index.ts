export interface ChamberTokenSettings {
  startingTokenNumber: number; // default 1
  maxDailyTokens: number; // default 50
  maxOnlineTokens: number; // default 35
  maxWalkinTokens: number; // default 15
  bufferTokens: number; // default 5
  allowCancellation: boolean; // default true
  cancellationCutoffMinutes: number; // default 60
}

export interface ChamberBookingSettings {
  defaultMode: 'AUTOMATIC' | 'MANUAL'; // default 'AUTOMATIC'
  advanceBookingMinutes: number; // default 1440 (24h)
  autoCloseMinutesBefore: number; // default 0 (at session start)
  allowWalkins: boolean; // default true
  allowOnlineBooking: boolean; // default true
  bookingOpensHoursBefore?: number; // legacy alias
  bookingClosesHoursBefore?: number; // legacy alias
  autoOpenBooking?: boolean;
  status?: 'OPEN' | 'CLOSED' | 'PAUSED';
}

export interface ChamberStaff {
  id: string;
  chamberId: string;
  userId?: string;
  name: string;
  phone: string;
  email?: string;
  role: 'receptionist' | 'manager';
  status: 'active' | 'invited' | 'inactive' | 'removed';
  createdAt: string;
}

export interface DoctorSchedule {
  id: string;
  doctorId: string;
  chamberId: string;
  dayOfWeek: number; // 0=Sun, 1=Mon, 2=Tue, 3=Wed, 4=Thu, 5=Fri, 6=Sat
  dayName: string; // 'Monday', 'Tuesday', etc.
  sessionName: string; // e.g. "Morning OPD", "Evening Session"
  startTime: string; // "10:00 AM"
  endTime: string; // "01:00 PM"
  consultationDurationMinutes: number; // 8 mins
  maxTokens: number; // 30
  onlineTokenLimit?: number; // e.g. 20
  offlineTokenLimit?: number; // e.g. 10
  bookingMode?: 'AUTOMATIC' | 'MANUAL';
  advanceBookingMinutes?: number;
  autoCloseMinutesBefore?: number;
  allowWalkins?: boolean;
  allowOnlineBooking?: boolean;
  bookingOpensHoursBefore?: number; // 24
  bookingClosesHoursBefore?: number; // 1
  isActive: boolean;
  createdAt: string;
}

export interface DoctorChamber {
  id: string;
  doctorId: string;
  chamberId: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
}

export interface DoctorSession {
  id: string;
  doctorId: string;
  chamberId: string;
  scheduleId?: string;
  sessionDate: string; // 'YYYY-MM-DD'
  dayName: string; // 'Monday', 'Tuesday', etc.
  sessionName: string; // 'Morning Session', 'Evening OPD'
  startTime: string; // "10:00 AM"
  endTime: string; // "01:00 PM"
  consultationDurationMinutes: number;
  maxTokens: number;
  onlineTokenLimit: number;
  offlineTokenLimit: number;
  bookingOpenAt: string; // ISO string
  bookingCloseAt: string; // ISO string
  sessionStartIso?: string;
  sessionEndIso?: string;
  bookingMode?: 'AUTOMATIC' | 'MANUAL'; // 'AUTOMATIC' or 'MANUAL'
  advanceBookingMinutes?: number; // e.g. 1440 (24h)
  autoCloseMinutesBefore?: number; // e.g. 0 (at session start), 15, 30, 60
  allowWalkins?: boolean; // default true
  allowOnlineBooking?: boolean; // default true
  status: 'SCHEDULED' | 'BOOKING_NOT_OPEN' | 'BOOKING_OPEN' | 'PAUSED' | 'FULL' | 'CLOSED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  manualBookingOverride?: 'MANUAL_ON' | 'MANUAL_OFF' | 'PAUSED' | 'OPEN' | 'CLOSED' | null;
  manualOverrideReason?: string;
  manualOverrideUpdatedAt?: string;
  manualOverrideActor?: string;
  currentTokenNumber: string | null;
  nextUpcomingToken: string | null;
  tokensIssued: number;
  onlineTokensCount: number;
  offlineTokensCount: number;
  delayMinutes?: number;
  delayNotice?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TokenBookingStatusInfo {
  sessionId: string;
  doctorId: string;
  chamberId: string;
  sessionDate: string;
  startTime: string;
  endTime: string;
  status: 'BOOKING_OPEN' | 'BOOKING_NOT_OPEN' | 'PAUSED' | 'FULL' | 'CLOSED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  statusLabel: string;
  statusColor: 'green' | 'red' | 'yellow' | 'orange' | 'gray';
  bookingMode: 'AUTOMATIC' | 'MANUAL';
  manualOverride: 'MANUAL_ON' | 'MANUAL_OFF' | 'PAUSED' | 'OPEN' | 'CLOSED' | null;
  manualOverrideReason?: string;
  manualOverrideUpdatedAt?: string;
  manualOverrideActor?: string;
  bookingOpenAt: string;
  bookingCloseAt: string;
  sessionStartIso: string;
  sessionEndIso: string;
  advanceBookingMinutes: number;
  autoCloseMinutesBefore: number;
  tokensIssued: number;
  onlineTokensCount: number;
  offlineTokensCount: number;
  maxTokens: number;
  onlineTokenLimit: number;
  offlineTokenLimit: number;
  availableOnlineTokens: number;
  allowWalkins: boolean;
  allowOnlineBooking: boolean;
  doctorShiftStatus: Doctor['shiftStatus'];
  doctorIsAvailableToday: boolean;
  isBookingActive: boolean;
  rejectionReason?: string;
}

export interface ChamberQrAnalytics {
  scans: number;
  pageVisits: number;
  bookClicks: number;
  confirmedBookings: number;
  lastScannedAt?: string;
}

export interface Chamber {
  id: string;
  loginId?: string;
  password?: string;
  ownerUserId?: string;
  name: string;
  slug?: string;
  qrPublicUrl?: string;
  qrCodeDataUrl?: string;
  qrAnalytics?: ChamberQrAnalytics;
  area: string;
  fullAddress: string;
  city?: string;
  district?: string;
  state?: string;
  pincode?: string;
  landmark?: string;
  website?: string;
  whatsappNumber?: string;
  imageUrl?: string;
  photoUrl?: string;
  coverImageUrl?: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  ownerName: string;
  contactPhone: string;
  email?: string;
  openingHours: string;
  facilities: string[];
  licenceNumber?: string;
  status: 'pending' | 'active' | 'suspended' | 'rejected' | 'inactive';
  bookingStatus?: 'OPEN' | 'CLOSED' | 'PAUSED';
  tokenSettings?: ChamberTokenSettings;
  bookingSettings?: ChamberBookingSettings;
  staff?: ChamberStaff[];
  createdAt: string;
  updatedAt?: string;
  rating?: number;
  reviewCount?: number;
}

export interface PublicChamberDoctor extends Doctor {
  todaySession?: DoctorSession | null;
  todaySchedule?: string;
  bookingStatusLabel?: string;
  bookingStatusColor?: 'green' | 'red' | 'yellow' | 'gray';
  isBookingOpen?: boolean;
  nextAvailableTokenNumber?: string | null;
  currentServingTokenNumber?: string | null;
  waitingCount?: number;
  estimatedWaitMinutes?: number;
}

export interface PublicChamberData {
  chamber: Chamber;
  doctors: PublicChamberDoctor[];
  sessions: DoctorSession[];
  bookingOpen: boolean;
  bookingStatusNote?: string;
  qrPublicUrl: string;
  qrCodeDataUrl?: string;
}

export interface ChamberAnalytics {
  chamberId: string;
  chamberName: string;
  area: string;
  ownerName: string;
  contactPhone: string;
  status: 'pending' | 'active' | 'suspended' | 'rejected';
  doctorCount: number;
  totalBookings: number;
  onlineBookings: number;
  walkinBookings: number;
  platformRevenue: number; // ₹20 fee * online tokens
  chamberConsultationRevenue: number; // cash consultations collected at desk
}

export interface DoctorAnalytics {
  doctorId: string;
  doctorName: string;
  specialty: string;
  chamberId: string;
  chamberName: string;
  totalBookings: number;
  onlineBookings: number;
  walkinBookings: number;
  consultationFee: number;
  totalConsultationRevenue: number;
  isBookingLive: boolean;
  shiftStatus: string;
}

export interface SuperAdminAnalytics {
  stats: PlatformStats & {
    totalPlatformRevenue: number;
    totalChamberRevenue: number;
    totalOnlineBookings: number;
    totalWalkinBookings: number;
  };
  chamberBreakdown: ChamberAnalytics[];
  doctorBreakdown: DoctorAnalytics[];
}

export interface Doctor {
  id: string;
  userId?: string;
  chamberId: string;
  chamberIds?: string[];
  name: string;
  photoUrl?: string;
  roomNumber?: string;
  specialty: string;
  qualification: string;
  registrationNumber?: string;
  experienceYears: number;
  consultationFee: number; // cash at chamber, never charged online
  tokenPrefix: string; // unique letter per doctor within a chamber
  dailyTokenLimit: number;
  todayTiming?: string;
  avgConsultationMinutes?: number;
  isAvailableToday: boolean;
  isBookingLive?: boolean;
  bookingOpensRule?: string;
  bookingClosesRule?: string;
  bio?: string;
  languages?: string[];
  gender?: string;
  status?: 'active' | 'inactive';
  schedules?: DoctorSchedule[];
  currentServingToken: string | null;
  nextUpcomingToken: string | null;
  tokensIssuedToday: number;
  shiftStatus: 'not_started' | 'arrived' | 'in_session' | 'on_break' | 'delayed' | 'absent' | 'completed';
  delayMinutes?: number;
  statusNote?: string;
  arrivedAt?: string;
  expectedArrivalTime?: string;
  absenceReason?: string;
  lastStatusUpdatedAt?: string;
  rating?: number;
  totalReviews?: number;
}

export interface Token {
  id: string;
  tokenNumber: string; // e.g. "A-027"
  chamberId: string;
  doctorId: string;
  sessionId?: string; // Links token to the specific DoctorSession
  sessionDate?: string; // 'YYYY-MM-DD'
  sessionTime?: string; // '06:00 PM - 08:30 PM'
  patientUserId: string;
  patientName: string;
  patientAge: number;
  patientGender: string;
  patientPhone: string;
  patientBloodGroup?: string;
  relationToAccountHolder: 'self' | 'spouse' | 'child' | 'parent' | 'other';
  source: 'online' | 'walk-in';
  status: 'reserved' | 'confirmed' | 'waiting' | 'called' | 'next-in-line' | 'in-consultation' | 'completed' | 'skipped' | 'no-show' | 'cancelled';
  isEmergencyBumped: boolean;
  bookingFeePaid: boolean;
  bookingFeeAmount: number; // 20 for online, 0 for walk-in
  consultationFeeAtBooking: number; // snapshot for display only, paid at chamber
  reservationExpiresAt?: string; // ISO string timestamp for hold (e.g. 10 mins)
  createdAt: string;
  calledAt?: string;
  completedAt?: string;
  queuePosition: number;
  consultationNotes?: string; // private, doctor-only
  trackingRef: string;
  lastAnnouncedAt?: string;
  hasReviewed?: boolean;
}

export interface Review {
  id: string;
  tokenId?: string;
  patientUserId: string;
  patientName: string;
  chamberId: string;
  chamberName: string;
  doctorId: string;
  doctorName: string;
  doctorRating: number; // 1 to 5
  chamberRating: number; // 1 to 5
  waitTimeRating?: number; // 1 to 5
  overallRating: number; // 1 to 5
  comment: string;
  tags: string[];
  doctorFeedbackPrivate?: string;
  isAnonymous?: boolean;
  createdAt: string;
  reply?: {
    text: string;
    repliedAt: string;
    authorRole: 'chamber_admin' | 'doctor';
    authorName: string;
  };
}

export interface ReviewSummary {
  averageRating: number;
  totalReviews: number;
  doctorAverage: number;
  chamberAverage: number;
  waitTimeAverage: number;
  starBreakdown: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
  topTags: { tag: string; count: number }[];
}

export interface FamilyMember {
  id: string;
  accountHolderUserId: string;
  name: string;
  age: number;
  gender: string;
  bloodGroup?: string;
  relation: 'self' | 'spouse' | 'child' | 'parent' | 'other';
}

export interface PlatformUser {
  id: string;
  role: 'patient' | 'chamber_admin' | 'doctor' | 'super_admin';
  name: string;
  phone: string;
  email?: string;
  loginId?: string;
  password?: string;
  photoURL?: string;
  linkedChamberId?: string;
  linkedDoctorId?: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  role: string;
  action: string;
  entity: string;
  entityId: string;
  timestamp: string;
  details?: string;
}

export interface PlatformStats {
  totalChambers: number;
  activeChambers: number;
  pendingChambers: number;
  totalDoctors: number;
  tokensIssuedToday: number;
  platformRevenueToday: number; // total ₹20 fees collected today
  totalCompletedConsultations: number;
  activeQueuesCount: number;
  totalPlatformRevenue?: number;
  totalChamberRevenue?: number;
  totalOnlineBookings?: number;
  totalWalkinBookings?: number;
}

export type PaymentStatus = 
  | 'CREATED' 
  | 'PENDING' 
  | 'AUTHORIZED' 
  | 'CAPTURED' 
  | 'FAILED' 
  | 'CANCELLED' 
  | 'REFUNDED' 
  | 'PARTIALLY_REFUNDED' 
  | 'EXPIRED';

export interface PaymentFeeConfig {
  model: 'fixed' | 'percentage' | 'hybrid';
  fixedFeeInr: number; // default 20
  percentageFee: number; // e.g. 0
  minFeeInr: number; // default 20
  maxFeeInr?: number;
}

export interface PaymentOrder {
  id: string; // pord_...
  gatewayOrderId: string; // order_...
  gatewayProvider?: 'cashfree' | 'phonepe' | 'mock';
  tokenId: string;
  tokenNumber: string;
  patientUserId: string;
  patientName: string;
  patientPhone: string;
  chamberId: string;
  doctorId: string;
  sessionId?: string;
  amountPaise: number; // e.g. 2000 for ₹20.00
  amountInr: number; // 20
  platformFeePaise: number; // 2000
  chamberAmountPaise: number; // 0 for online booking fee
  currency: 'INR';
  status: PaymentStatus;
  isTestMode?: boolean;
  gatewayPaymentId?: string;
  gatewaySignature?: string;
  paymentMethod?: string; // upi, card, netbanking, wallet
  holdExpiresAt?: string; // ISO string (10 minutes)
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformTransaction {
  id: string; // ptxn_...
  paymentOrderId: string;
  gatewayPaymentId: string;
  gatewayOrderId: string;
  gatewayProvider?: 'cashfree' | 'phonepe' | 'mock' | string;
  tokenId: string;
  tokenNumber: string;
  patientUserId: string;
  patientName: string;
  patientPhone: string;
  chamberId: string;
  doctorId: string;
  sessionId?: string;
  grossAmountPaise: number;
  grossAmountInr: number;
  platformFeePaise: number;
  platformFeeInr: number;
  chamberAmountPaise: number;
  chamberAmountInr: number;
  paymentMethod: string;
  currency: 'INR';
  status: 'CAPTURED' | 'REFUNDED' | 'RECONCILED' | 'captured' | 'refunded' | 'reconciled' | 'success';
  createdAt: string;
}

export interface ChamberEarning {
  id: string; // cearn_...
  chamberId: string;
  doctorId: string;
  sessionId?: string;
  tokenId: string;
  tokenNumber: string;
  paymentOrderId?: string;
  source: 'online_booking' | 'desk_consultation';
  grossAmountPaise: number;
  platformFeePaise: number;
  netChamberAmountPaise: number;
  grossAmountInr: number;
  platformFeeInr: number;
  netChamberAmountInr: number;
  settlementStatus: 'pending' | 'settled' | 'refunded';
  settledAt?: string;
  settlementRef?: string;
  createdAt: string;
}

export interface PaymentRefund {
  id: string; // ref_...
  paymentOrderId: string;
  platformTransactionId?: string;
  gatewayRefundId?: string;
  gatewayPaymentId?: string;
  tokenId: string;
  patientUserId?: string;
  amountPaise: number;
  amountInr: number;
  reason: 'patient_cancellation' | 'chamber_cancellation' | 'doctor_absent' | 'duplicate_payment' | 'system_error' | 'late_payment_expired' | string;
  status: 'PENDING' | 'PROCESSED' | 'FAILED' | 'pending' | 'processed' | 'failed';
  processedBy?: string;
  processedAt?: string;
  createdAt: string;
}

export interface ReconciliationAnomaly {
  id: string;
  type: 'PAYMENT_CAPTURED_TOKEN_NOT_CONFIRMED' | 'TOKEN_CONFIRMED_PAYMENT_NOT_CAPTURED' | 'LATE_PAYMENT_EXPIRED_TOKEN' | 'AMOUNT_MISMATCH' | string;
  paymentOrderId?: string;
  tokenId?: string;
  gatewayPaymentId?: string;
  amountInr?: number;
  description: string;
  status: 'OPEN' | 'RESOLVED' | 'open' | 'resolved';
  detectedAt: string;
  resolvedAt?: string;
  resolution?: string;
  resolutionNotes?: string;
  resolutionAction?: string;
}

export interface FinancialAnalyticsSummary {
  totalGrossVolumeInr?: number;
  totalPlatformRevenueInr?: number;
  totalChamberPayablesInr?: number;
  totalRefundsInr?: number;
  totalCapturedPayments?: number;
  totalFailedPayments?: number;
  totalRefundedPayments?: number;
  grossVolumeInr?: number;
  grossVolumePaise?: number;
  platformRevenueInr?: number;
  platformRevenuePaise?: number;
  chamberPayablesInr?: number;
  chamberPayablesPaise?: number;
  refundedAmountInr?: number;
  refundedAmountPaise?: number;
  totalOnlineTransactions?: number;
  totalRefundsCount?: number;
  totalFailedOrdersCount?: number;
  openAnomaliesCount?: number;
  recentTransactions?: PlatformTransaction[];
  recentEarnings?: ChamberEarning[];
  anomaliesCount?: number;
  grossOnlineAmountInr?: number;
  netPlatformRevenueInr?: number;
  totalTransactionsCount?: number;
  unresolvedAnomaliesCount?: number;
}

export type NotificationEventType =
  | 'TOKEN_BOOKED'
  | 'TOKEN_CANCELLED'
  | 'TOKEN_RESCHEDULED'
  | 'DOCTOR_SESSION_STARTED'
  | 'DOCTOR_SESSION_ENDED'
  | 'QUEUE_DELAY'
  | 'DOCTOR_DELAYED'
  | 'DOCTOR_STATUS_CHANGED'
  | 'SESSION_DELAY_ANNOUNCED'
  | 'WALK_IN_TOKEN'
  | 'NEW_CHAMBER_REGISTERED'
  | 'TOKEN_CALLED'
  | 'TOKEN_APPROACHING';

export interface ChamberNotification {
  id: string; // notif_...
  idempotencyKey?: string; // e.g. "TOKEN_BOOKED:tok_123"
  chamberId: string;
  doctorId: string;
  bookingId?: string; // paymentOrderId or booking ref
  tokenId: string;
  tokenNumber: string;
  patientId?: string;
  patientPhone?: string;
  patientName: string;
  patientAge?: number;
  patientGender?: string;
  doctorName: string;
  doctorSpecialty?: string;
  sessionName?: string;
  sessionTime?: string;
  eventType: NotificationEventType;
  title: string;
  message: string;
  bookingType: 'online' | 'walk-in';
  paymentStatus: 'PAID' | 'UNPAID' | 'FREE';
  amountInr?: number;
  isRead: boolean;
  createdAt: string;
  readAt?: string;
  metadata?: Record<string, unknown>;
}

export interface ChamberNotificationSettings {
  chamberId: string;
  masterEnabled: boolean; // default true
  newTokenBooking: boolean; // default true
  walkInBooking: boolean; // default false
  tokenCancellation: boolean; // default true
  tokenRescheduled: boolean; // default true
  doctorDelay: boolean; // default false
  queueDelay: boolean; // default false
  soundEnabled: boolean; // default false
  audioTrack?: string;
  volume?: number;
  desktopAlertsEnabled?: boolean;
  visualBannerEnabled?: boolean;
  repeatAlerts?: boolean;
  repeatCount?: number;
  enabledEventTypes?: NotificationEventType[];
  browserEnabled: boolean; // default false
  inAppAlerts: boolean; // default true
  updatedAt: string;
}

