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
  bookingOpensHoursBefore: number; // default 24
  bookingClosesHoursBefore: number; // default 1
  autoOpenBooking: boolean; // default true
  allowWalkins: boolean; // default true
  status: 'OPEN' | 'CLOSED' | 'PAUSED';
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
  bookingOpensHoursBefore?: number; // 24
  bookingClosesHoursBefore?: number; // 1
  isActive: boolean;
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
  status: 'SCHEDULED' | 'BOOKING_NOT_OPEN' | 'BOOKING_OPEN' | 'PAUSED' | 'FULL' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  manualBookingOverride?: 'OPEN' | 'CLOSED' | 'PAUSED' | null;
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

export interface Chamber {
  id: string;
  ownerUserId?: string;
  name: string;
  slug?: string;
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
  rating?: number;
  reviewCount?: number;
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
  gatewayProvider?: 'razorpay' | 'cashfree' | 'phonepe' | 'mock';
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
