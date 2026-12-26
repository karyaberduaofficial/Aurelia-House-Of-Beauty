export type UserRole = 'customer' | 'staff' | 'admin' | 'owner';
export type AccountStatus = 'active' | 'pending_approval' | 'suspended';

export interface NotificationPrefs {
  booking: boolean;
  promo: boolean;
  security: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone: string;
  avatarUrl?: string;
  address?: string;
  accountStatus: AccountStatus;
  emailVerified: boolean;
  notificationPrefs: NotificationPrefs;
  staffId?: string;
  staffPosition?: string;
  staffSpecialties?: string[];
  staffAvailability?: 'available' | 'busy' | 'off';
  staffPublishableExp?: string;
  customerId?: string;
  mfaVerified: boolean;
  sessionIssuedAt: string;
  isDemo?: boolean;
  demoExpiresAt?: string;
}

export interface ActiveSessionInfo {
  id: string;
  deviceLabel: string;
  rememberMe: boolean;
  createdAt: string;
  isCurrent: boolean;
}

export interface LoginActivityRecord {
  id: string;
  email: string;
  role: UserRole;
  deviceLabel: string;
  outcome: 'success' | 'failed' | 'blocked_role' | 'pending_approval';
  timestamp: string;
}

export interface ManagedUserSummary {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  accountStatus: AccountStatus;
  staffPosition?: string;
  staffSpecialties?: string[];
  createdAt: string;
}

export type ServiceCategory =
  | 'Hair'
  | 'Hair Coloring'
  | 'Nail'
  | 'Facial'
  | 'Brow & Lash'
  | 'Body & Wellness'
  | 'Paket Kombinasi';

export interface ServiceItem {
  id: string;
  name: string;
  category: ServiceCategory;
  shortDescription: string;
  fullDescription: string;
  durationMinutes: number;
  bufferMinutes: number;
  price: number;
  isStartingPrice: boolean;
  priceFactors?: string;
  image: string;
  preparation: string;
  aftercare: string;
  cautions: string;
  keyProducts: string;
  depositPolicy: string;
  requiredSkill: string;
  requiresVerifiedCert: boolean;
  active: boolean;
  featured?: boolean;
  bom: { productId: string; productName: string; qty: number; unit: string }[];
}

export type CertificationStatus = 'verified' | 'unverified' | 'expired';

export interface StaffCertification {
  id: string;
  title: string;
  issuer: string;
  isInternalTraining: boolean;
  status: CertificationStatus;
  issuedDate?: string;
  expiryDate?: string;
  publicVisible: boolean;
  proofFileName?: string;
}

export interface StaffProfile {
  id: string;
  publicName: string;
  roleTitle: string;
  image: string;
  wearsHijab: boolean;
  bio: string;
  approvedExperience: string;
  skills: string[];
  assignedServiceIds: string[];
  shiftLabel: string;
  leaveDates: string[];
  dailyHoursUsed: number;
  maxDailyHours: number;
  completedThisMonth: number;
  workingHoursThisMonth: number;
  onTimeRate: number;
  rating: number;
  certifications: StaffCertification[];
}

export interface RoomHotspot {
  id: string;
  yaw: number;   // degrees -180..180
  pitch: number; // degrees -60..60
  label: string;
  detail: string;
  targetRoomId?: string;
}

export interface RoomFacility {
  id: string;
  sequenceOrder: number;
  name: string;
  category: string;
  description: string;
  facilities: string[];
  usageRules: string;
  image: string;
  panorama360: string;
  assetOrigin: 'development_placeholder' | 'verified_actual';
  hotspots: RoomHotspot[];
  active: boolean;
}

export type BookingStatus =
  | 'Draft'
  | 'Pending Payment'
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Checked-in'
  | 'In Service'
  | 'Completed'
  | 'Cancelled'
  | 'Rescheduled'
  | 'No-show'
  | 'Refund Pending'
  | 'Refunded';

export type BookingSource = 'Online' | 'Walk-in';

export interface ConsultationRecord {
  allergiesOrSensitivity: string;
  preferences: string[];
  notes: string;
  servicePolicyAccepted: boolean;
  marketingOptIn: boolean;
  policyVersion: string;
  submittedAt: string;
}

export interface BeforeAfterRecord {
  beforeLabel: string;
  afterLabel: string;
  capturedAt: string;
  staffName: string;
  internalConsent: boolean;
  marketingConsent: boolean;
}

export type PaymentVerificationStatus =
  | 'verified'
  | 'pending_payment'
  | 'processing'
  | 'unverified'
  | 'failed'
  | 'cancelled';

export interface BookingRecord {
  id: string;
  bookingCode: string;
  qrToken?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  serviceIds: string[];
  date: string;
  startTime: string;
  totalDurationMinutes: number;
  bufferMinutes: number;
  status: BookingStatus;
  source: BookingSource;
  assignedStaffId?: string;
  assignedStaffName?: string;
  roomName: string;
  subtotal: number;
  discountAmount: number;
  pointsUsed: number;
  totalAmount: number;
  depositPaid: number;
  paymentMethod: 'QRIS' | 'Virtual Account' | 'E-Wallet' | 'EDC / Kartu' | 'Tunai' | 'Bayar di Lokasi';
  paymentStatus: 'Unpaid' | 'Deposit Paid' | 'Paid' | 'Refund Pending' | 'Refunded';
  paymentVerified?: boolean;
  paymentVerificationStatus?: PaymentVerificationStatus;
  paymentReferenceNo?: string;
  paymentVerifiedAt?: string;
  paymentVerifiedBy?: string;
  paymentVerifiedVia?: 'payment_gateway_webhook' | 'admin_cash_verification';
  checkedInAt?: string;
  checkedInBy?: string;
  checkedInByRole?: UserRole;
  voucherCode?: string;
  consultation?: ConsultationRecord;
  treatmentNotes?: string;
  aftercareSummary?: string;
  bomDeducted?: boolean;
  pointsCredited?: boolean;
  beforeAfter?: BeforeAfterRecord;
  reviewed?: boolean;
  statusHistory: { at: string; actor: string; from: string; to: string; reason?: string }[];
}

export type QaStatus = 'New' | 'Assigned' | 'Waiting for Staff' | 'Replied' | 'Resolved' | 'Closed';

export type MessageDeliveryStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface QaMessage {
  id: string;
  clientMessageId?: string;
  senderRole: 'customer' | 'staff' | 'admin';
  senderName: string;
  text: string;
  timestamp: string;
  deliveryStatus?: MessageDeliveryStatus;
}

export interface QaConversation {
  id: string;
  customerName: string;
  customerContact: string;
  topic: string;
  status: QaStatus;
  assignedStaffId?: string;
  assignedStaffName?: string;
  flaggedSpam?: boolean;
  blockedSession?: boolean;
  createdAt: string;
  messages: QaMessage[];
}

export interface PosOrderItem {
  id: string;
  type: 'service' | 'retail';
  refId: string;
  name: string;
  staffName?: string;
  qty: number;
  unitPrice: number;
}

export interface TransactionRecord {
  id: string;
  receiptNo: string;
  idempotencyKey: string;
  bookingCode?: string;
  customerName: string;
  items: PosOrderItem[];
  subtotal: number;
  discountAmount: number;
  depositApplied: number;
  netPaid: number;
  paymentMethod: string;
  status: 'Paid' | 'Void Requested' | 'Refund Pending' | 'Refunded';
  createdAt: string;
  cashierName: string;
}

export interface InventoryProduct {
  id: string;
  sku: string;
  name: string;
  category: 'Bahan Treatment' | 'Produk Retail';
  unit: string;
  costPrice: number;
  sellPrice?: number;
  stock: number;
  minStock: number;
  expiryDate: string;
  blockedExpired?: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  city: string;
  active: boolean;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierName: string;
  itemsSummary: string;
  productId: string;
  qtyOrdered: number;
  totalCost: number;
  status: 'Draft' | 'Dipesan' | 'Diterima';
  createdAt: string;
}

export interface StockMovement {
  id: string;
  timestamp: string;
  type: 'Stock-in PO' | 'Stock-out BOM' | 'Stock-out POS' | 'Penyesuaian' | 'Retur';
  productName: string;
  delta: number;
  unit: string;
  beforeStock: number;
  afterStock: number;
  actor: string;
  reference: string;
  reason?: string;
  ownerApproved?: boolean;
}

export type MembershipTierKey = 'Bronze' | 'Silver' | 'Gold';

export interface MembershipTierRule {
  key: MembershipTierKey;
  displayName: string;
  minSpendIdr: number;
  maxSpendIdr: number | null;
  bonusPointPercent: number;
  memberDiscountPercent: number;
  benefits: string[];
}

export interface MembershipProgramConfig {
  pointBaseAmountIdr: number;
  pointsPerBase: number;
  evaluationPeriod: 'permanent' | 'semi_annual_6m' | 'annual_12m';
  reversePointsOnRefund: boolean;
  tiers: MembershipTierRule[];
}

export interface LoyaltyRewardItem {
  id: string;
  title: string;
  rewardType: 'discount_nominal' | 'discount_percent' | 'bonus_service';
  valueAmount: number;
  pointsRequired: number;
  validityDays: number;
  maxUsagePerMember: number;
  description: string;
  active: boolean;
}

export interface PointLedgerEntry {
  id: string;
  idempotencyKey: string;
  customerId: string;
  entryType: 'earned' | 'redeemed' | 'reversed' | 'promo_bonus' | 'expired';
  pointsDelta: number;
  referenceCode: string;
  description: string;
  createdAt: string;
  expiresAt?: string;
}

export interface RedeemedVoucherRecord {
  id: string;
  voucherCode: string;
  rewardId: string;
  rewardTitle: string;
  rewardType: LoyaltyRewardItem['rewardType'];
  valueAmount: number;
  pointsSpent: number;
  status: 'active' | 'used' | 'expired';
  issuedAt: string;
  expiresAt: string;
}

export interface LoyaltyAccount {
  memberId: string;
  customerId: string;
  customerName: string;
  totalSpendIdr: number;
  points: number;
  totalPointsEarned: number;
  totalPointsUsed: number;
  tier: MembershipTierKey;
  joinedAt: string;
  status: 'Aktif' | 'Nonaktif';
  referralCode: string;
  referralsCount: number;
  giftCardCode: string;
  giftCardBalance: number;
  giftCardExpiry: string;
}

export interface InvoiceRecord {
  invoiceNo: string;
  bookingCode: string;
  issuedAt: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  assignedStaffName?: string;
  roomName: string;
  date: string;
  startTime: string;
  totalDurationMinutes: number;
  items: { name: string; duration: number; price: number }[];
  subtotal: number;
  discountAmount: number;
  pointsUsed: number;
  pointsValueIdr: number;
  totalAmount: number;
  depositPaid: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentVerified: boolean;
  paymentVerificationStatus: PaymentVerificationStatus;
  paymentReferenceNo?: string;
  paymentDate?: string;
  paymentVerifiedAt?: string;
  paymentVerifiedBy?: string;
  paymentVerifiedVia?: 'payment_gateway_webhook' | 'admin_cash_verification';
  notes?: string;
}

export interface GoogleIntegrationStatusState {
  configured: boolean;
  missingEnv: string[];
  connected: boolean;
  status: 'not_configured' | 'disconnected' | 'connected' | 'expired' | 'error';
  connectedEmail: string | null;
  scopes: string[];
  lastSyncAt: string | null;
  lastError: string | null;
  driveFolders: {
    key: string;
    name: string;
    visibility: string;
    remoteFolderId: string | null;
  }[];
  syncedEventCount: number;
}

export interface VoucherItem {
  code: string;
  title: string;
  type: 'nominal' | 'percent';
  value: number;
  minTransaction: number;
  validUntil: string;
  applicableCategory: string;
  quotaRemaining: number;
}

export interface ReviewItem {
  id: string;
  bookingCode: string;
  customerName: string;
  serviceName: string;
  rating: number;
  tags: string[];
  comment: string;
  createdAt: string;
  adminReply?: string;
}

export interface ExpenseRecord {
  id: string;
  category: string;
  description: string;
  date: string;
  amount: number;
  receiptRef: string;
  recordedBy: string;
  status: 'Pending Approval' | 'Approved' | 'Rejected';
}

export interface OwnerApprovalItem {
  id: string;
  kind: 'Refund' | 'Pengeluaran' | 'Penyesuaian Stok' | 'Diskon Khusus';
  title: string;
  detail: string;
  amount: number;
  requestedBy: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  createdAt: string;
  relatedRef?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: UserRole | 'system';
  action: string;
  entity: string;
  outcome: 'Berhasil' | 'Ditolak' | 'Diblokir';
  detail: string;
}

export type GoLiveStatus = 'belum_diperiksa' | 'perlu_diperbaiki' | 'terverifikasi';

export type GoLiveCategory =
  | 'Identitas Salon'
  | 'Layanan & Harga'
  | 'Staf & Kompetensi'
  | 'Fasilitas & Ruangan'
  | 'Kontak & Lokasi'
  | 'Konfigurasi Sistem';

export interface GoLiveCheckItem {
  id: string;
  label: string;
  category: GoLiveCategory;
  status: GoLiveStatus;
  requirementNote: string;
  remediationHint: string;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface BusinessSettings {
  brandName: string;
  tagline: string;
  locationArea: string;
  address: string;
  latitude: number;
  longitude: number;
  coordinatesVerified: boolean;
  mapExternalUrl: string;
  operatingHoursWeekday: string;
  operatingHoursSunday: string;
  holidayNote: string;
  whatsappAdminNumber: string;
  email: string;
  currency: 'IDR';
  timezone: 'Asia/Jakarta';
  minBookingLeadHours: number;
  depositPercent: number;
  freeCancelHours: number;
  maxRescheduleHours: number;
  adminMaxDiscountPercent: number;
  stockAdjustmentOwnerThreshold: number;
  paymentProvider: string;
  webhookSignatureVerified: boolean;
  qaServiceHours: string;
  qaEstimatedResponse: string;
  mfaEnforcedForManagement: boolean;
  lastEncryptedBackup: string;
  lastRestoreDrill: string;
  heroHeadline: string;
  heroSubtitle: string;
  faqs: { id: string; q: string; a: string }[];
}
