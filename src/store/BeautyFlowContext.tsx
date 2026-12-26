import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  INITIAL_APPROVALS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BOOKINGS,
  INITIAL_DEMO_BOOKINGS,
  INITIAL_EXPENSES,
  INITIAL_GOLIVE_CHECKS,
  INITIAL_INVENTORY,
  INITIAL_LOYALTY,
  INITIAL_LOYALTY_REWARDS,
  INITIAL_MEMBER_DIRECTORY,
  INITIAL_MEMBERSHIP_CONFIG,
  INITIAL_POINT_LEDGER,
  INITIAL_POS_ORDERS,
  INITIAL_QA,
  INITIAL_REDEEMED_VOUCHERS,
  INITIAL_REVIEWS,
  INITIAL_ROOMS,
  INITIAL_SERVICES,
  INITIAL_SETTINGS,
  INITIAL_STAFF,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_SUPPLIERS,
  INITIAL_TRANSACTIONS,
  INITIAL_VOUCHERS,
} from '../data/seedData';
import type {
  AuditLogEntry,
  BookingRecord,
  BookingStatus,
  BusinessSettings,
  CertificationStatus,
  ConsultationRecord,
  ExpenseRecord,
  GoLiveCheckItem,
  GoLiveStatus,
  GoogleIntegrationStatusState,
  InventoryProduct,
  InvoiceRecord,
  LoyaltyAccount,
  LoyaltyRewardItem,
  MembershipProgramConfig,
  MembershipTierKey,
  OwnerApprovalItem,
  PointLedgerEntry,
  PosOrderItem,
  PurchaseOrder,
  QaConversation,
  QaMessage,
  QaStatus,
  RedeemedVoucherRecord,
  ReviewItem,
  RoomFacility,
  ServiceItem,
  StaffProfile,
  StockMovement,
  Supplier,
  TransactionRecord,
  UserRole,
  VoucherItem,
} from '../types/domain';
import { formatIdr, formatTimeNowWib, hasTimeOverlap } from '../utils/format';
import { generateOpaqueQrToken, parseBookingQrPayload, verifyQrTokenMatches } from '../utils/qrBooking';
import { createIdempotencyKey, hasPermission, sanitizePlainText } from '../utils/security';
import { useAuth } from './AuthContext';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'warning' | 'error' | 'info';
  text: string;
}

interface CreateBookingInput {
  customerName: string;
  customerPhone: string;
  serviceIds: string[];
  date: string;
  startTime: string;
  source: 'Online' | 'Walk-in';
  paymentMethod: BookingRecord['paymentMethod'];
  payDepositOnly?: boolean;
  voucherCode?: string;
  usePoints?: boolean;
  consultation?: ConsultationRecord;
}

interface BeautyFlowContextValue {
  isOffline: boolean;
  settings: BusinessSettings;
  updateSettings: (patch: Partial<BusinessSettings>) => void;
  services: ServiceItem[];
  toggleServiceActive: (serviceId: string) => void;
  updateServicePrice: (serviceId: string, price: number, durationMinutes: number) => void;
  staff: StaffProfile[];
  updateCertificationStatus: (staffId: string, certId: string, status: CertificationStatus, proofFileName?: string) => void;
  rooms: RoomFacility[];
  bookings: BookingRecord[];
  checkSlotAvailability: (date: string, startTime: string, durationWithBuffer: number, roomName: string) => boolean;
  createBooking: (input: CreateBookingInput) => { ok: boolean; booking?: BookingRecord; error?: string };
  updateBookingStatus: (bookingId: string, newStatus: BookingStatus, reason?: string) => void;
  verifyBookingQr: (rawPayload: string) => Promise<{ ok: boolean; booking?: BookingRecord; token?: string; error?: string }>;
  confirmBookingCheckIn: (bookingCode: string, qrToken?: string) => Promise<{ ok: boolean; booking?: BookingRecord; error?: string }>;
  revertBookingCheckIn: (bookingCode: string, reason: string) => Promise<{ ok: boolean; error?: string }>;
  verifyBookingPayment: (bookingId: string, paymentMethod: string, referenceNo?: string) => Promise<{ ok: boolean; error?: string }>;
  assignStaffToBooking: (bookingId: string, staffId: string) => { ok: boolean; warning?: string; error?: string };
  updateTreatmentAndConsent: (
    bookingId: string,
    payload: {
      treatmentNotes?: string;
      aftercareSummary?: string;
      internalConsent?: boolean;
      marketingConsent?: boolean;
    }
  ) => void;
  completePosCheckout: (payload: {
    bookingId?: string;
    customerName: string;
    items: PosOrderItem[];
    discountPercent: number;
    depositApplied: number;
    paymentMethod: string;
  }) => { ok: boolean; transaction?: TransactionRecord; error?: string };
  requestRefundOrVoid: (receiptNo: string, amount: number, reason: string) => void;
  qaList: QaConversation[];
  activeCustomerThreadId: string;
  isStaffTyping: boolean;
  sendCustomerChatMessage: (customerName: string, contact: string, topic: string, text: string) => Promise<{ ok: boolean; error?: string }>;
  retryCustomerChatMessage: (threadId: string, clientMessageId: string) => Promise<void>;
  replyQaConversation: (qaId: string, replyText: string, senderOverride?: string) => void;
  assignQaStaff: (qaId: string, staffId: string, status?: QaStatus) => void;
  toggleQaSpam: (qaId: string) => void;
  inventory: InventoryProduct[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  stockMovements: StockMovement[];
  createPurchaseOrder: (supplierName: string, productId: string, qty: number) => void;
  receivePurchaseOrder: (poId: string) => void;
  adjustStock: (productId: string, delta: number, reason: string) => { ok: boolean; pendingOwnerApproval?: boolean; error?: string };
  transactions: TransactionRecord[];
  loyalty: LoyaltyAccount;
  memberDirectory: LoyaltyAccount[];
  membershipConfig: MembershipProgramConfig;
  updateMembershipConfig: (next: MembershipProgramConfig) => void;
  rewards: LoyaltyRewardItem[];
  saveReward: (reward: LoyaltyRewardItem) => void;
  toggleRewardActive: (rewardId: string) => void;
  pointLedger: PointLedgerEntry[];
  redeemedVouchers: RedeemedVoucherRecord[];
  redeemReward: (rewardId: string) => Promise<{ ok: boolean; voucher?: RedeemedVoucherRecord; error?: string }>;
  vouchers: VoucherItem[];
  buildInvoiceForBooking: (bookingId: string) => InvoiceRecord | null;
  googleStatus: GoogleIntegrationStatusState;
  refreshGoogleStatus: () => Promise<void>;
  syncBookingCalendar: (bookingId: string, action?: 'upsert' | 'cancel') => Promise<{ ok: boolean; message: string }>;
  archiveDocumentToDrive: (
    folderCategory: 'invoices' | 'pdf_reports' | 'excel_reports' | 'administration' | 'staff_training' | 'operations',
    fileName: string,
    mimeType: string,
    base64Content: string
  ) => Promise<{ ok: boolean; message: string }>;
  sendInvoiceByEmail: (bookingCode: string, toEmail: string, summaryText: string) => Promise<{ ok: boolean; message: string }>;
  reviews: ReviewItem[];
  submitReview: (bookingId: string, rating: number, tags: string[], comment: string) => { ok: boolean; error?: string };
  expenses: ExpenseRecord[];
  addExpense: (category: string, description: string, amount: number, receiptRef: string) => void;
  approvals: OwnerApprovalItem[];
  resolveApproval: (approvalId: string, decision: 'Approved' | 'Rejected') => void;
  auditLogs: AuditLogEntry[];
  goLiveChecks: GoLiveCheckItem[];
  setGoLiveItemStatus: (id: string, status: GoLiveStatus) => void;
  pushEnabled: boolean;
  enablePushNotifications: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (tone: ToastMessage['tone'], text: string) => void;
}

const GOLIVE_STORAGE_KEY = 'aurelia_golive_checks_v2';
const QA_STORAGE_KEY = 'aurelia_qa_threads_v2';
const BOOKINGS_STORAGE_KEY = 'aurelia_bookings_v3';
const DEMO_BOOKINGS_STORAGE_KEY = 'aurelia_demo_bookings_v3';
const MEMBERSHIP_CFG_KEY = 'aurelia_membership_cfg_v3';
const REWARDS_KEY = 'aurelia_rewards_v3';
const LOYALTY_ACCT_KEY = 'aurelia_loyalty_acct_v3';
const POINT_LEDGER_KEY = 'aurelia_point_ledger_v3';
const REDEEMED_VOUCHERS_KEY = 'aurelia_redeemed_vouchers_v3';

const DEFAULT_GOOGLE_STATUS: GoogleIntegrationStatusState = {
  configured: false,
  missingEnv: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI', 'GOOGLE_TOKEN_ENCRYPTION_KEY'],
  connected: false,
  status: 'not_configured',
  connectedEmail: null,
  scopes: [],
  lastSyncAt: null,
  lastError: null,
  driveFolders: [
    { key: 'invoices', name: '01_Invoices_Pelanggan', visibility: 'private_owner_admin', remoteFolderId: null },
    { key: 'pdf_reports', name: '02_Arsip_Laporan_PDF', visibility: 'private_owner_admin', remoteFolderId: null },
    { key: 'excel_reports', name: '03_Arsip_Laporan_Excel', visibility: 'private_owner_admin', remoteFolderId: null },
    { key: 'administration', name: '04_Dokumen_Administrasi', visibility: 'private_owner_admin', remoteFolderId: null },
    { key: 'staff_training', name: '05_Dokumen_Pelatihan_Staf', visibility: 'private_owner_admin_staff', remoteFolderId: null },
    { key: 'operations', name: '06_Pendukung_Operasional', visibility: 'private_owner_admin', remoteFolderId: null },
  ],
  syncedEventCount: 0,
};

function computeTierForSpend(totalSpendIdr: number, cfg: MembershipProgramConfig): MembershipTierKey {
  const sorted = [...cfg.tiers].sort((a, b) => b.minSpendIdr - a.minSpendIdr);
  const matched = sorted.find((t) => totalSpendIdr >= t.minSpendIdr);
  return matched?.key ?? 'Bronze';
}

const BeautyFlowContext = createContext<BeautyFlowContextValue | null>(null);

function loadPersisted<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * Generates an accurate, grounded, non-medical instant staff assistant reply
 * based on the actual Aurelia catalog, pricing, hours, and booking rules.
 */
function buildInstantStaffReply(
  text: string,
  services: ServiceItem[],
  settings: BusinessSettings
): { staffName: string; staffId: string; reply: string } {
  const lower = text.toLowerCase();

  // Medical boundary safeguard
  if (/(jerawat parah|infeksi|luka|eksim|dermatitis|obat|resep|diagnosa|diagnosis|dokter|hamil|sakit)/.test(lower)) {
    return {
      staffName: 'Zahra Amalia · Facial Therapist',
      staffId: 'stf-zahra',
      reply:
        'Terima kasih sudah bertanya, Kak. Seluruh layanan di Aurelia House of Beauty bersifat perawatan kosmetik dan relaksasi non-medis, sehingga kami tidak memberikan diagnosis atau pengobatan medis. Untuk kondisi kulit atau kesehatan khusus, kami menyarankan berkonsultasi dengan dokter atau tenaga kesehatan terlebih dahulu sebelum treatment ya.',
    };
  }

  // Match specific service mentioned in message
  const matchedService = services.find((s) =>
    lower.includes(s.name.toLowerCase()) ||
    (s.id === 'svc-hydrating-facial' && lower.includes('facial')) ||
    (s.id === 'svc-full-color' && (lower.includes('color') || lower.includes('warna') || lower.includes('cat rambut'))) ||
    (s.id === 'svc-nail-art' && lower.includes('nail')) ||
    (s.id === 'svc-gel-polish' && lower.includes('gel')) ||
    (s.id === 'svc-lash-lift' && (lower.includes('lash') || lower.includes('bulu mata'))) ||
    (s.id === 'svc-brow-shaping' && (lower.includes('brow') || lower.includes('alis'))) ||
    (s.id === 'svc-body-massage' && (lower.includes('massage') || lower.includes('pijat'))) ||
    (s.id === 'svc-haircut' && (lower.includes('potong') || lower.includes('haircut')))
  );

  if (matchedService) {
    const priceStr = matchedService.isStartingPrice
      ? `mulai ${formatIdr(matchedService.price)}`
      : formatIdr(matchedService.price);
    const staffMap: Record<string, { name: string; id: string }> = {
      Hair: { name: 'Nadia Putri · Senior Hair Stylist', id: 'stf-nadia' },
      'Hair Coloring': { name: 'Aisyah Rahma · Hair Colorist', id: 'stf-aisyah' },
      Nail: { name: 'Keisha Maharani · Nail Artist', id: 'stf-keisha' },
      Facial: { name: 'Zahra Amalia · Facial Therapist', id: 'stf-zahra' },
      'Brow & Lash': { name: 'Citra Lestari · Lash & Brow Artist', id: 'stf-citra' },
      'Body & Wellness': { name: 'Intan Permata · Wellness Therapist', id: 'stf-intan' },
    };
    const assigned = staffMap[matchedService.category] ?? { name: 'Tim Staf Aurelia', id: 'stf-nadia' };
    return {
      staffName: assigned.name,
      staffId: assigned.id,
      reply: `Halo Kak! Untuk layanan ${matchedService.name}, estimasi durasinya ${matchedService.durationMinutes} menit dengan harga ${priceStr}. ${matchedService.preparation} ${
        matchedService.isStartingPrice
          ? 'Estimasi harga final akan selalu kami konfirmasi dengan persetujuan Kakak sebelum treatment dimulai.'
          : ''
      } Kakak bisa langsung memesan slot melalui menu Booking ya.`,
    };
  }

  if (/(lokasi|alamat|jam buka|operasional|buka|parkir|bogor|cimanggu)/.test(lower)) {
    return {
      staffName: 'Admin Aurelia',
      staffId: 'stf-nadia',
      reply: `Halo Kak! Kami berlokasi di ${settings.address}. Jam operasional kami ${settings.operatingHoursWeekday} dan ${settings.operatingHoursSunday}. Area parkir tersedia di depan ruko. Kakak juga bisa melihat peta interaktif di halaman Ruangan & Lokasi.`,
    };
  }

  if (/(booking|pesan|jadwal|pilih staf|stylist|reschedule|batal|deposit)/.test(lower)) {
    return {
      staffName: 'Admin Aurelia',
      staffId: 'stf-nadia',
      reply: `Halo Kak! Pemesanan dilakukan di halaman Booking dengan memilih layanan, tanggal, dan slot waktu yang tersedia (tanpa pemilihan staf — salon menugaskan staf perempuan kompeten sesuai layanan dan jadwal). Pembatalan gratis maks. H-${settings.freeCancelHours} jam dan reschedule maks. H-${settings.maxRescheduleHours} jam.`,
    };
  }

  if (/(harga|pricelist|biaya|tarif|promo|voucher)/.test(lower)) {
    return {
      staffName: 'Admin Aurelia',
      staffId: 'stf-nadia',
      reply:
        'Halo Kak! Daftar harga lengkap tersedia di halaman Katalog Layanan (mulai Rp85.000 untuk Brow Shaping, Rp125.000 Hair Wash & Blow, Rp185.000 Haircut/Gel Polish, hingga Rp325.000 Hydrating Facial). Kakak juga dapat memanfaatkan kode voucher AURELIA10 atau FACIAL50 saat booking.',
    };
  }

  return {
    staffName: 'Zahra Amalia · Tim Staf Aurelia',
    staffId: 'stf-zahra',
    reply:
      'Halo Kak, terima kasih telah menghubungi Aurelia House of Beauty! Pesan Kakak sudah kami terima di inbox staf. Ada layanan tertentu (Hair, Coloring, Nail, Facial, Brow & Lash, atau Wellness) yang ingin Kakak tanyakan estimasi durasi, harga, atau persiapannya?',
  };
}

export function BeautyFlowProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const role: UserRole = user?.role ?? 'customer';
  const isDemoMode = Boolean(user?.isDemo);
  const activeBookingsKey = isDemoMode ? DEMO_BOOKINGS_STORAGE_KEY : BOOKINGS_STORAGE_KEY;

  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [settings, setSettings] = useState<BusinessSettings>(INITIAL_SETTINGS);
  const [services, setServices] = useState<ServiceItem[]>(INITIAL_SERVICES);
  const [staff, setStaff] = useState<StaffProfile[]>(INITIAL_STAFF);
  const [rooms] = useState<RoomFacility[]>(INITIAL_ROOMS);
  const [bookings, setBookings] = useState<BookingRecord[]>(() =>
    loadPersisted(isDemoMode ? DEMO_BOOKINGS_STORAGE_KEY : BOOKINGS_STORAGE_KEY, isDemoMode ? INITIAL_DEMO_BOOKINGS : INITIAL_BOOKINGS)
  );
  const [qaList, setQaList] = useState<QaConversation[]>(() =>
    loadPersisted(QA_STORAGE_KEY, INITIAL_QA)
  );
  const [isStaffTyping, setIsStaffTyping] = useState(false);
  const [inventory, setInventory] = useState<InventoryProduct[]>(INITIAL_INVENTORY);
  const [suppliers] = useState<Supplier[]>(INITIAL_SUPPLIERS);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(INITIAL_POS_ORDERS);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>(INITIAL_STOCK_MOVEMENTS);
  const [transactions, setTransactions] = useState<TransactionRecord[]>(INITIAL_TRANSACTIONS);
  const [membershipConfig, setMembershipConfig] = useState<MembershipProgramConfig>(() =>
    loadPersisted(MEMBERSHIP_CFG_KEY, INITIAL_MEMBERSHIP_CONFIG)
  );
  const [rewards, setRewards] = useState<LoyaltyRewardItem[]>(() =>
    loadPersisted(REWARDS_KEY, INITIAL_LOYALTY_REWARDS)
  );
  const [loyalty, setLoyalty] = useState<LoyaltyAccount>(() =>
    loadPersisted(LOYALTY_ACCT_KEY, INITIAL_LOYALTY)
  );
  const [pointLedger, setPointLedger] = useState<PointLedgerEntry[]>(() =>
    loadPersisted(POINT_LEDGER_KEY, INITIAL_POINT_LEDGER)
  );
  const [redeemedVouchers, setRedeemedVouchers] = useState<RedeemedVoucherRecord[]>(() =>
    loadPersisted(REDEEMED_VOUCHERS_KEY, INITIAL_REDEEMED_VOUCHERS)
  );
  const [baseVouchers] = useState<VoucherItem[]>(INITIAL_VOUCHERS);
  const [googleStatus, setGoogleStatus] = useState<GoogleIntegrationStatusState>(DEFAULT_GOOGLE_STATUS);
  const redeemInFlightRef = useRef<Set<string>>(new Set());

  const vouchers = useMemo<VoucherItem[]>(() => {
    const redeemedMapped: VoucherItem[] = redeemedVouchers
      .filter((rv) => rv.status === 'active')
      .map((rv) => ({
        code: rv.voucherCode,
        title: `Reward: ${rv.rewardTitle}`,
        type: rv.rewardType === 'discount_percent' ? 'percent' : 'nominal',
        value: rv.valueAmount,
        minTransaction: rv.rewardType === 'bonus_service' ? 0 : 100000,
        validUntil: rv.expiresAt,
        applicableCategory: 'Semua Kategori',
        quotaRemaining: 1,
      }));
    return [...redeemedMapped, ...baseVouchers];
  }, [redeemedVouchers, baseVouchers]);

  const memberDirectory = useMemo<LoyaltyAccount[]>(() => {
    return INITIAL_MEMBER_DIRECTORY.map((m) => (m.customerId === loyalty.customerId ? loyalty : m));
  }, [loyalty]);
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(INITIAL_EXPENSES);
  const [approvals, setApprovals] = useState<OwnerApprovalItem[]>(INITIAL_APPROVALS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [goLiveChecks, setGoLiveChecks] = useState<GoLiveCheckItem[]>(() =>
    loadPersisted(GOLIVE_STORAGE_KEY, INITIAL_GOLIVE_CHECKS)
  );
  const [pushEnabled, setPushEnabled] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const chatChannelRef = useRef<BroadcastChannel | null>(null);
  const bookingChannelRef = useRef<BroadcastChannel | null>(null);
  const activeCustomerThreadId = 'qa-main-customer';

  // Switch cleanly between isolated Demo sandbox dataset and operational dataset whenever isDemoMode changes
  useEffect(() => {
    const key = isDemoMode ? DEMO_BOOKINGS_STORAGE_KEY : BOOKINGS_STORAGE_KEY;
    const fallback = isDemoMode ? INITIAL_DEMO_BOOKINGS : INITIAL_BOOKINGS;
    setBookings(loadPersisted(key, fallback));
  }, [isDemoMode]);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Persist bookings, Q&A threads, and Owner Go-Live checklist reliably
  useEffect(() => {
    try {
      localStorage.setItem(GOLIVE_STORAGE_KEY, JSON.stringify(goLiveChecks));
    } catch {
      // ignore quota errors
    }
  }, [goLiveChecks]);

  useEffect(() => {
    try {
      localStorage.setItem(activeBookingsKey, JSON.stringify(bookings));
    } catch {
      // ignore quota errors
    }
  }, [bookings, activeBookingsKey]);

  useEffect(() => {
    try {
      localStorage.setItem(QA_STORAGE_KEY, JSON.stringify(qaList));
    } catch {
      // ignore quota errors
    }
  }, [qaList]);

  useEffect(() => {
    try {
      localStorage.setItem(MEMBERSHIP_CFG_KEY, JSON.stringify(membershipConfig));
      localStorage.setItem(REWARDS_KEY, JSON.stringify(rewards));
      localStorage.setItem(LOYALTY_ACCT_KEY, JSON.stringify(loyalty));
      localStorage.setItem(POINT_LEDGER_KEY, JSON.stringify(pointLedger));
      localStorage.setItem(REDEEMED_VOUCHERS_KEY, JSON.stringify(redeemedVouchers));
    } catch {
      // ignore quota errors
    }
  }, [membershipConfig, rewards, loyalty, pointLedger, redeemedVouchers]);

  const refreshGoogleStatus = async () => {
    try {
      const res = await fetch('/api/v1/integrations/google/status', { credentials: 'include' });
      if (res.ok) {
        const data = (await res.json()) as GoogleIntegrationStatusState;
        setGoogleStatus(data);
      }
    } catch {
      // Keep honest unconfigured state when static frontend runs without API server
    }
  };

  useEffect(() => {
    if (role === 'owner' || role === 'admin' || role === 'staff') {
      void refreshGoogleStatus();
    }
  }, [role]);

  // Cross-tab & Real-Time SSE Booking Check-in + Payment Verification Sync
  useEffect(() => {
    const channelName = isDemoMode ? 'aurelia-booking-sync-demo' : 'aurelia-booking-sync-prod';
    if (typeof BroadcastChannel !== 'undefined') {
      const bch = new BroadcastChannel(channelName);
      bookingChannelRef.current = bch;
      bch.onmessage = (ev) => {
        if (ev.data?.type === 'BOOKINGS_SYNC' && Array.isArray(ev.data.payload)) {
          setBookings(ev.data.payload);
        }
      };
    }

    const onStorage = (ev: StorageEvent) => {
      if (ev.key === activeBookingsKey && ev.newValue) {
        try {
          const parsed = JSON.parse(ev.newValue) as BookingRecord[];
          if (Array.isArray(parsed)) setBookings(parsed);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);

    // Optional live SSE subscription when Express/Fastify backend is running
    let es: EventSource | null = null;
    if (typeof EventSource !== 'undefined') {
      try {
        es = new EventSource('/api/v1/bookings/events');
        es.addEventListener('checkin_confirmed', (ev) => {
          try {
            const payload = JSON.parse((ev as MessageEvent).data) as {
              bookingCode: string;
              checkedInAt?: string;
              checkedInBy?: string;
            };
            setBookings((prev) =>
              prev.map((b) =>
                b.bookingCode.toUpperCase() === payload.bookingCode.toUpperCase()
                  ? {
                      ...b,
                      status: 'Checked-in',
                      checkedInAt: payload.checkedInAt ?? formatTimeNowWib(),
                      checkedInBy: payload.checkedInBy ?? 'Admin',
                    }
                  : b
              )
            );
          } catch {
            // ignore
          }
        });
        es.addEventListener('checkin_reverted', (ev) => {
          try {
            const payload = JSON.parse((ev as MessageEvent).data) as { bookingCode: string };
            setBookings((prev) =>
              prev.map((b) =>
                b.bookingCode.toUpperCase() === payload.bookingCode.toUpperCase()
                  ? { ...b, status: 'Confirmed', checkedInAt: undefined, checkedInBy: undefined }
                  : b
              )
            );
          } catch {
            // ignore
          }
        });
        es.addEventListener('payment_verified', (ev) => {
          try {
            const payload = JSON.parse((ev as MessageEvent).data) as {
              bookingCode: string;
              paymentReferenceNo?: string;
              paymentVerifiedAt?: string;
              paymentVerifiedBy?: string;
            };
            setBookings((prev) =>
              prev.map((b) =>
                b.bookingCode.toUpperCase() === payload.bookingCode.toUpperCase()
                  ? {
                      ...b,
                      paymentStatus: 'Paid',
                      paymentVerified: true,
                      paymentVerificationStatus: 'verified',
                      paymentReferenceNo: payload.paymentReferenceNo,
                      paymentVerifiedAt: payload.paymentVerifiedAt,
                      paymentVerifiedBy: payload.paymentVerifiedBy,
                    }
                  : b
              )
            );
          } catch {
            // ignore
          }
        });
      } catch {
        // Ignore when running purely static
      }
    }

    return () => {
      window.removeEventListener('storage', onStorage);
      bookingChannelRef.current?.close();
      bookingChannelRef.current = null;
      es?.close();
    };
  }, [isDemoMode, activeBookingsKey]);

  const broadcastBookings = (next: BookingRecord[]) => {
    try {
      bookingChannelRef.current?.postMessage({ type: 'BOOKINGS_SYNC', payload: next });
    } catch {
      // ignore
    }
  };

  // Cross-tab real-time chat sync (Customer tab <-> Admin/Staff tab)
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel('aurelia-qa-sync');
    chatChannelRef.current = ch;
    ch.onmessage = (ev) => {
      if (ev.data?.type === 'QA_SYNC' && Array.isArray(ev.data.payload)) {
        setQaList(ev.data.payload);
      }
    };
    return () => {
      ch.close();
      chatChannelRef.current = null;
    };
  }, []);

  const broadcastQa = (next: QaConversation[]) => {
    try {
      chatChannelRef.current?.postMessage({ type: 'QA_SYNC', payload: next });
    } catch {
      // ignore
    }
  };

  const notify = (tone: ToastMessage['tone'], text: string) => {
    const id = createIdempotencyKey('toast');
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const appendAudit = (
    action: string,
    entity: string,
    detail: string,
    outcome: AuditLogEntry['outcome'] = 'Berhasil',
    actorRoleOverride?: UserRole | 'system'
  ) => {
    const activeRole = actorRoleOverride ?? role;
    const actor =
      user?.name ??
      (activeRole === 'owner'
        ? 'Ibu Ratu (Owner)'
        : activeRole === 'admin'
          ? 'Admin Sari'
          : activeRole === 'staff'
            ? 'Staf Aurelia'
            : activeRole === 'system'
              ? 'System'
              : 'Pelanggan');
    const entry: AuditLogEntry = {
      id: createIdempotencyKey('aud'),
      timestamp: formatTimeNowWib().replace(' WIB', ''),
      actor,
      actorRole: activeRole,
      action,
      entity,
      outcome,
      detail,
    };
    setAuditLogs((prev) => [entry, ...prev]);
  };

  const updateSettings = (patch: Partial<BusinessSettings>) => {
    if (isDemoMode) {
      notify('warning', 'Mode Demo dibatasi: perubahan konfigurasi produksi tidak disimpan.');
      return;
    }
    if (!hasPermission(role, 'manage_rbac_and_settings') && !hasPermission(role, 'manage_cms')) {
      notify('error', 'Akses ditolak: Anda tidak memiliki izin mengubah pengaturan.');
      return;
    }
    setSettings((prev) => ({ ...prev, ...patch }));
    appendAudit('SETTINGS_UPDATED', 'BusinessSettings', 'Konfigurasi salon diperbarui');
    notify('success', 'Pengaturan bisnis berhasil disimpan.');
  };

  const toggleServiceActive = (serviceId: string) => {
    if (!hasPermission(role, 'manage_cms')) return;
    setServices((prev) =>
      prev.map((s) => (s.id === serviceId ? { ...s, active: !s.active } : s))
    );
    appendAudit('CATALOG_TOGGLED', serviceId, 'Status publikasi layanan diperbarui');
  };

  const updateServicePrice = (serviceId: string, price: number, durationMinutes: number) => {
    if (!hasPermission(role, 'manage_cms')) return;
    setServices((prev) =>
      prev.map((s) => (s.id === serviceId ? { ...s, price, durationMinutes } : s))
    );
    appendAudit('CATALOG_UPDATED', serviceId, `Harga Rp${price} · Durasi ${durationMinutes} mnt`);
    notify('success', 'Perubahan layanan langsung diperbarui pada katalog publik.');
  };

  const updateCertificationStatus = (
    staffId: string,
    certId: string,
    status: CertificationStatus,
    proofFileName?: string
  ) => {
    if (!hasPermission(role, 'manage_cms')) return;
    setStaff((prev) =>
      prev.map((st) =>
        st.id !== staffId
          ? st
          : {
              ...st,
              certifications: st.certifications.map((c) =>
                c.id === certId ? { ...c, status, proofFileName: proofFileName ?? c.proofFileName } : c
              ),
            }
      )
    );
    appendAudit('CERT_STATUS_CHANGED', `${staffId}/${certId}`, `Status kredensial diubah ke ${status}`);
    notify('success', 'Status kredensial staf berhasil diperbarui.');
  };

  const checkSlotAvailability = (
    date: string,
    startTime: string,
    durationWithBuffer: number,
    roomName: string
  ): boolean => {
    const activeStatuses: BookingStatus[] = ['Pending Payment', 'Pending Confirmation', 'Confirmed', 'Checked-in', 'In Service'];
    const roomCapacity = roomName === 'Hair Studio' ? 3 : roomName === 'Nail Studio' ? 2 : 1;
    const conflicting = bookings.filter(
      (b) =>
        b.date === date &&
        b.roomName === roomName &&
        activeStatuses.includes(b.status) &&
        hasTimeOverlap(startTime, durationWithBuffer, b.startTime, b.totalDurationMinutes + b.bufferMinutes)
    );
    return conflicting.length < roomCapacity;
  };

  const createBooking = (input: CreateBookingInput) => {
    if (isOffline) {
      const msg = 'Koneksi internet terputus — booking tidak dapat diproses saat offline.';
      notify('error', msg);
      return { ok: false, error: msg };
    }
    const selectedServices = services.filter((s) => input.serviceIds.includes(s.id) && s.active);
    if (selectedServices.length === 0) {
      return { ok: false, error: 'Pilih minimal satu layanan aktif.' };
    }
    const totalDuration = selectedServices.reduce((acc, s) => acc + s.durationMinutes, 0);
    const buffer = Math.max(...selectedServices.map((s) => s.bufferMinutes), 15);
    const primaryCat = selectedServices[0].category;
    const roomName =
      primaryCat === 'Facial' || primaryCat === 'Brow & Lash'
        ? 'Facial Room'
        : primaryCat === 'Nail'
          ? 'Nail Studio'
          : primaryCat === 'Body & Wellness'
            ? 'Wellness Room'
            : 'Hair Studio';

    if (!checkSlotAvailability(input.date, input.startTime, totalDuration + buffer, roomName)) {
      const err = 'Maaf, slot waktu tersebut sudah terisi penuh. Silakan pilih slot lain.';
      notify('error', err);
      return { ok: false, error: err };
    }

    const subtotal = selectedServices.reduce((acc, s) => acc + s.price, 0);
    let discount = 0;
    if (input.voucherCode) {
      const v = vouchers.find((item) => item.code.toUpperCase() === input.voucherCode?.trim().toUpperCase());
      if (v && subtotal >= v.minTransaction) {
        discount += v.type === 'percent' ? Math.round((subtotal * v.value) / 100) : v.value;
      }
    }
    const pointsUsed = input.usePoints ? Math.min(200, loyalty.points) : 0;
    const pointsValue = pointsUsed * 100;
    const totalAmount = Math.max(0, subtotal - discount - pointsValue);
    const depositPaid =
      input.paymentMethod === 'Bayar di Lokasi'
        ? 0
        : input.payDepositOnly
          ? Math.round((totalAmount * settings.depositPercent) / 100)
          : totalAmount;

    const codeNum = 846 + bookings.length;
    const prefix = isDemoMode ? 'DM-2026-0' : 'BF-2026-0';
    const bookingCode = `${prefix}${codeNum}`;
    const isFullPaidDigital =
      input.paymentMethod !== 'Bayar di Lokasi' && depositPaid >= totalAmount;
    const booking: BookingRecord = {
      id: createIdempotencyKey('bk'),
      bookingCode,
      qrToken: generateOpaqueQrToken(bookingCode),
      customerId: input.source === 'Online' ? user?.customerId ?? 'cus-rina' : createIdempotencyKey('cus'),
      customerName: sanitizePlainText(input.customerName, 80),
      customerPhone: sanitizePlainText(input.customerPhone, 30),
      serviceIds: selectedServices.map((s) => s.id),
      date: input.date,
      startTime: input.startTime,
      totalDurationMinutes: totalDuration,
      bufferMinutes: buffer,
      status: 'Confirmed',
      source: input.source,
      roomName,
      subtotal,
      discountAmount: discount + pointsValue,
      pointsUsed,
      totalAmount,
      depositPaid,
      paymentMethod: input.paymentMethod,
      paymentStatus:
        depositPaid === 0 ? 'Unpaid' : depositPaid >= totalAmount ? 'Paid' : 'Deposit Paid',
      paymentVerified: isFullPaidDigital,
      paymentVerificationStatus: isFullPaidDigital
        ? 'verified'
        : depositPaid > 0
          ? 'processing'
          : 'pending_payment',
      paymentReferenceNo: isFullPaidDigital ? `DIG-${Date.now().toString().slice(-8)}` : undefined,
      paymentVerifiedAt: isFullPaidDigital ? formatTimeNowWib() : undefined,
      paymentVerifiedBy: isFullPaidDigital ? `Payment Gateway (${input.paymentMethod})` : undefined,
      paymentVerifiedVia: isFullPaidDigital ? 'payment_gateway_webhook' : undefined,
      voucherCode: input.voucherCode?.trim().toUpperCase() || undefined,
      consultation: input.consultation,
      bomDeducted: false,
      pointsCredited: false,
      statusHistory: [
        {
          at: formatTimeNowWib(),
          actor: input.source === 'Walk-in' ? 'Admin Sari' : input.customerName,
          from: 'Draft',
          to: 'Confirmed',
          reason:
            input.source === 'Walk-in'
              ? 'Antrean walk-in dibuat di kalender terpadu'
              : 'Booking tervalidasi server (menunggu penugasan staf internal)',
        },
      ],
    };

    setBookings((prev) => {
      const next = [booking, ...prev];
      broadcastBookings(next);
      return next;
    });
    if (pointsUsed > 0 && input.source === 'Online') {
      setLoyalty((prev) => ({ ...prev, points: Math.max(0, prev.points - pointsUsed) }));
    }
    appendAudit('BOOKING_CREATED', booking.bookingCode, `${booking.source} · ${booking.date} ${booking.startTime}`);
    notify('success', `Booking ${booking.bookingCode} berhasil dikonfirmasi!`);
    return { ok: true, booking };
  };

  const deductBomOnce = (booking: BookingRecord) => {
    if (booking.bomDeducted) return;
    const svcs = services.filter((s) => booking.serviceIds.includes(s.id));
    const bomItems = svcs.flatMap((s) => s.bom);
    if (bomItems.length === 0) return;

    const newMovements: StockMovement[] = [];
    setInventory((prev) =>
      prev.map((prd) => {
        const usage = bomItems.filter((b) => b.productId === prd.id).reduce((sum, b) => sum + b.qty, 0);
        if (usage <= 0) return prd;
        const nextStock = Math.max(0, prd.stock - usage);
        newMovements.push({
          id: createIdempotencyKey('sm'),
          timestamp: formatTimeNowWib().replace(' WIB', ''),
          type: 'Stock-out BOM',
          productName: prd.name,
          delta: -usage,
          unit: prd.unit,
          beforeStock: prd.stock,
          afterStock: nextStock,
          actor: booking.assignedStaffName ?? 'Admin Sari',
          reference: `#${booking.bookingCode}`,
        });
        return { ...prd, stock: nextStock };
      })
    );
    if (newMovements.length > 0) {
      setStockMovements((prev) => [...newMovements, ...prev]);
    }
  };

  const updateBookingStatus = (bookingId: string, newStatus: BookingStatus, reason?: string) => {
    if (isOffline) {
      notify('error', 'Koneksi terputus — perubahan status memerlukan koneksi internet.');
      return;
    }
    const target = bookings.find((b) => b.id === bookingId);
    if (!target) return;

    if (newStatus === 'Completed') {
      deductBomOnce(target);
      const earnKey = `earn-${target.bookingCode}`;
      const alreadyLogged = pointLedger.some((e) => e.idempotencyKey === earnKey);
      if (!target.pointsCredited && !alreadyLogged && target.customerId === loyalty.customerId) {
        const currentTierRule = membershipConfig.tiers.find((t) => t.key === loyalty.tier);
        const bonusMult = 1 + (currentTierRule?.bonusPointPercent ?? 0) / 100;
        const basePts = Math.floor(target.totalAmount / Math.max(1, membershipConfig.pointBaseAmountIdr)) * membershipConfig.pointsPerBase;
        const earned = Math.max(1, Math.round(basePts * bonusMult));
        const nextSpend = loyalty.totalSpendIdr + target.totalAmount;
        const nextTier = computeTierForSpend(nextSpend, membershipConfig);
        const upgraded = nextTier !== loyalty.tier;

        setLoyalty((prev) => ({
          ...prev,
          totalSpendIdr: nextSpend,
          points: prev.points + earned,
          totalPointsEarned: prev.totalPointsEarned + earned,
          tier: nextTier,
        }));
        setPointLedger((prev) => [
          {
            id: createIdempotencyKey('pt'),
            idempotencyKey: earnKey,
            customerId: loyalty.customerId,
            entryType: 'earned',
            pointsDelta: earned,
            referenceCode: target.bookingCode,
            description: `Perolehan point treatment ${target.bookingCode} (${loyalty.tier}${currentTierRule?.bonusPointPercent ? ` +${currentTierRule.bonusPointPercent}%` : ''})`,
            createdAt: formatTimeNowWib(),
          },
          ...prev,
        ]);
        if (upgraded) {
          notify('success', `Selamat! Membership naik ke tingkat ${nextTier} dan +${earned} point ditambahkan!`);
        }
      }
    }

    if ((newStatus === 'Refunded' || newStatus === 'Cancelled') && membershipConfig.reversePointsOnRefund && target.pointsCredited) {
      const revKey = `reverse-${target.bookingCode}`;
      if (!pointLedger.some((e) => e.idempotencyKey === revKey) && target.customerId === loyalty.customerId) {
        const earnedEntry = pointLedger.find((e) => e.idempotencyKey === `earn-${target.bookingCode}`);
        const toReverse = earnedEntry?.pointsDelta ?? 0;
        if (toReverse > 0) {
          setLoyalty((prev) => ({
            ...prev,
            points: Math.max(0, prev.points - toReverse),
          }));
          setPointLedger((prev) => [
            {
              id: createIdempotencyKey('pt'),
              idempotencyKey: revKey,
              customerId: loyalty.customerId,
              entryType: 'reversed',
              pointsDelta: -toReverse,
              referenceCode: target.bookingCode,
              description: `Penyesuaian/pembatalan point untuk ${target.bookingCode}`,
              createdAt: formatTimeNowWib(),
            },
            ...prev,
          ]);
        }
      }
    }

    setBookings((prev) => {
      const next = prev.map((b) =>
        b.id !== bookingId
          ? b
          : {
              ...b,
              status: newStatus,
              checkedInAt: newStatus === 'Checked-in' ? formatTimeNowWib() : b.checkedInAt,
              checkedInBy: newStatus === 'Checked-in' ? user?.name ?? 'Admin' : b.checkedInBy,
              checkedInByRole: newStatus === 'Checked-in' ? role : b.checkedInByRole,
              bomDeducted: newStatus === 'Completed' ? true : b.bomDeducted,
              pointsCredited: newStatus === 'Completed' ? true : b.pointsCredited,
              statusHistory: [
                ...b.statusHistory,
                { at: formatTimeNowWib(), actor: user?.name ?? 'Admin', from: b.status, to: newStatus, reason },
              ],
            }
      );
      broadcastBookings(next);
      return next;
    });
    appendAudit('BOOKING_STATUS_CHANGED', target.bookingCode, `${target.status} -> ${newStatus}`);
    notify('success', `Status ${target.bookingCode} diperbarui menjadi ${newStatus}.`);
  };

  // Verified QR Code lookup (validates token, booking status, blocks cancelled & double check-in)
  const verifyBookingQr = async (rawPayload: string) => {
    const parsed = parseBookingQrPayload(rawPayload);
    if (!parsed) {
      return { ok: false, error: 'Format QR Code tidak dikenali sebagai bukti booking resmi Aurelia House of Beauty.' };
    }

    // Attempt backend validation first when API is active
    try {
      const res = await fetch('/api/v1/checkin/verify-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ bookingCode: parsed.bookingCode, qrToken: parsed.token }),
      });
      if (res.status !== 404 && res.status !== 502 && res.status !== 503 && res.status !== 401) {
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.message ?? 'QR Code tidak valid.' };
        }
      }
    } catch {
      // Standalone client fallback
    }

    const booking = bookings.find((b) => b.bookingCode.toUpperCase() === parsed.bookingCode.toUpperCase());
    if (!booking) {
      return { ok: false, error: `Kode booking ${parsed.bookingCode} tidak ditemukan pada jadwal aktif.` };
    }
    if (!verifyQrTokenMatches(booking, parsed.token)) {
      appendAudit('QR_REJECTED', booking.bookingCode, 'Token QR tidak cocok / tidak valid', 'Diblokir');
      return { ok: false, error: 'Token keamanan QR Code tidak valid atau tidak sesuai dengan kode booking ini.' };
    }
    if (booking.status === 'Cancelled') {
      return { ok: false, error: `Booking ${booking.bookingCode} telah dibatalkan dan tidak dapat check-in.` };
    }
    if (booking.status === 'Checked-in' || booking.status === 'In Service' || booking.status === 'Completed') {
      return {
        ok: false,
        error: `Booking ${booking.bookingCode} sudah melakukan check-in sebelumnya (${booking.checkedInAt ?? 'tercatat'}). Double check-in dicegah.`,
      };
    }

    return { ok: true, booking, token: parsed.token };
  };

  const confirmBookingCheckIn = async (bookingCode: string, qrToken?: string) => {
    if (role !== 'admin' && role !== 'owner') {
      return { ok: false, error: 'Hanya Admin atau Owner berwenang yang dapat mengonfirmasi check-in.' };
    }

    const bk = bookings.find((b) => b.bookingCode.toUpperCase() === bookingCode.trim().toUpperCase());
    if (!bk) return { ok: false, error: 'Booking tidak ditemukan.' };
    if (bk.status === 'Cancelled') return { ok: false, error: 'Booking yang dibatalkan tidak dapat check-in.' };
    if (bk.status === 'Checked-in' || bk.status === 'In Service' || bk.status === 'Completed') {
      return { ok: false, error: 'Double check-in dicegah: booking ini sudah tercatat Checked-in.' };
    }
    if (!verifyQrTokenMatches(bk, qrToken)) {
      return { ok: false, error: 'Token QR tidak valid.' };
    }

    try {
      const res = await fetch('/api/v1/checkin/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ bookingCode: bk.bookingCode, qrToken }),
      });
      if (res.status !== 404 && res.status !== 502 && res.status !== 503 && res.status !== 401) {
        const data = await res.json();
        if (!res.ok) return { ok: false, error: data.message ?? 'Konfirmasi check-in gagal di backend.' };
      }
    } catch {
      // Standalone mode
    }

    const nowWib = formatTimeNowWib();
    const actorName = user?.name ?? 'Admin Operasional';
    let updatedRecord: BookingRecord | undefined;

    setBookings((prev) => {
      const next = prev.map((b) => {
        if (b.id !== bk.id) return b;
        updatedRecord = {
          ...b,
          status: 'Checked-in',
          checkedInAt: nowWib,
          checkedInBy: actorName,
          checkedInByRole: role,
          statusHistory: [
            ...b.statusHistory,
            {
              at: nowWib,
              actor: actorName,
              from: b.status,
              to: 'Checked-in',
              reason: 'Konfirmasi QR Check-in via Scanner Admin',
            },
          ],
        };
        return updatedRecord;
      });
      broadcastBookings(next);
      return next;
    });

    appendAudit('QR_CHECKIN_CONFIRMED', bk.bookingCode, `Check-in diproses oleh ${actorName} pada ${nowWib}`);
    notify('success', `Check-in ${bk.bookingCode} (${bk.customerName}) berhasil! Status pelanggan diperbarui otomatis.`);
    return { ok: true, booking: updatedRecord ?? bk };
  };

  const revertBookingCheckIn = async (bookingCode: string, reason: string) => {
    if (role !== 'admin' && role !== 'owner') {
      return { ok: false, error: 'Hanya Admin atau Owner yang dapat membatalkan status check-in.' };
    }
    const bk = bookings.find((b) => b.bookingCode.toUpperCase() === bookingCode.trim().toUpperCase());
    if (!bk || bk.status !== 'Checked-in') {
      return { ok: false, error: 'Hanya booking berstatus Checked-in yang dapat dibatalkan check-in-nya.' };
    }
    try {
      await fetch('/api/v1/checkin/revert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ bookingCode: bk.bookingCode, reason }),
      });
    } catch {
      // Standalone mode
    }

    const actorName = user?.name ?? 'Admin Operasional';
    setBookings((prev) => {
      const next = prev.map((b) =>
        b.id !== bk.id
          ? b
          : {
              ...b,
              status: 'Confirmed' as BookingStatus,
              checkedInAt: undefined,
              checkedInBy: undefined,
              checkedInByRole: undefined,
              statusHistory: [
                ...b.statusHistory,
                { at: formatTimeNowWib(), actor: actorName, from: 'Checked-in', to: 'Confirmed', reason: `Batal check-in: ${reason}` },
              ],
            }
      );
      broadcastBookings(next);
      return next;
    });
    appendAudit('QR_CHECKIN_REVERTED', bk.bookingCode, `Dibatalkan oleh ${actorName}: ${reason}`);
    notify('info', `Status check-in ${bk.bookingCode} dikembalikan ke Confirmed dan tercatat di audit log.`);
    return { ok: true };
  };

  const verifyBookingPayment = async (bookingId: string, paymentMethod: string, referenceNo?: string) => {
    if (role !== 'admin' && role !== 'owner') {
      return { ok: false, error: 'Verifikasi pembayaran hanya dapat dilakukan oleh Admin atau Owner berwenang.' };
    }
    const bk = bookings.find((b) => b.id === bookingId || b.bookingCode === bookingId);
    if (!bk) return { ok: false, error: 'Booking tidak ditemukan.' };

    const ref = referenceNo?.trim() || `VER-${Date.now().toString().slice(-8)}`;
    const verifiedAt = formatTimeNowWib();
    const verifier = `${user?.name ?? 'Admin'} (${paymentMethod})`;

    try {
      await fetch('/api/v1/payments/verify-manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ bookingCode: bk.bookingCode, paymentMethod, referenceNo: ref }),
      });
    } catch {
      // Standalone fallback
    }

    setBookings((prev) => {
      const next = prev.map((b) =>
        b.id !== bk.id
          ? b
          : {
              ...b,
              paymentMethod: (paymentMethod as BookingRecord['paymentMethod']) || b.paymentMethod,
              paymentStatus: 'Paid' as const,
              depositPaid: b.totalAmount,
              paymentVerified: true,
              paymentVerificationStatus: 'verified' as const,
              paymentReferenceNo: ref,
              paymentVerifiedAt: verifiedAt,
              paymentVerifiedBy: verifier,
              paymentVerifiedVia: 'admin_cash_verification' as const,
            }
      );
      broadcastBookings(next);
      return next;
    });

    appendAudit('PAYMENT_VERIFIED', bk.bookingCode, `Ref ${ref} · Diverifikasi oleh ${verifier}`);
    notify('success', `Pembayaran ${bk.bookingCode} terverifikasi! Stempel PAYMENT VERIFIED kini aktif pada PDF Invoice.`);
    return { ok: true };
  };

  const assignStaffToBooking = (bookingId: string, staffId: string) => {
    if (!hasPermission(role, 'assign_staff')) {
      return { ok: false, error: 'Hanya Admin/Owner yang berwenang menugaskan staf.' };
    }
    const booking = bookings.find((b) => b.id === bookingId);
    const chosen = staff.find((s) => s.id === staffId);
    if (!booking || !chosen) return { ok: false, error: 'Data booking atau staf tidak ditemukan.' };

    const conflict = bookings.find(
      (b) =>
        b.id !== booking.id &&
        b.assignedStaffId === chosen.id &&
        b.date === booking.date &&
        ['Confirmed', 'Checked-in', 'In Service'].includes(b.status) &&
        hasTimeOverlap(
          booking.startTime,
          booking.totalDurationMinutes + booking.bufferMinutes,
          b.startTime,
          b.totalDurationMinutes + b.bufferMinutes
        )
    );
    if (conflict) {
      const err = `Bentrok jadwal: ${chosen.publicName} sudah bertugas pada ${conflict.bookingCode} (${conflict.startTime}).`;
      notify('error', err);
      return { ok: false, error: err };
    }

    const reqSvcs = services.filter((s) => booking.serviceIds.includes(s.id));
    const missingSkill = reqSvcs.find((s) => !chosen.skills.includes(s.requiredSkill));
    const needsVerified = reqSvcs.some((s) => s.requiresVerifiedCert);
    const hasVerified = chosen.certifications.some((c) => c.status === 'verified');
    let warning: string | undefined;
    if (missingSkill) {
      warning = `Peringatan kompetensi: ${chosen.publicName} belum terdaftar untuk keahlian ${missingSkill.requiredSkill}.`;
    } else if (needsVerified && !hasVerified) {
      warning = `Catatan: Kredensial ${chosen.publicName} masih berstatus pelatihan internal / menunggu verifikasi.`;
    }

    setBookings((prev) =>
      prev.map((b) =>
        b.id !== bookingId
          ? b
          : {
              ...b,
              assignedStaffId: chosen.id,
              assignedStaffName: chosen.publicName,
              statusHistory: [
                ...b.statusHistory,
                {
                  at: formatTimeNowWib(),
                  actor: user?.name ?? 'Admin Sari',
                  from: b.status,
                  to: b.status,
                  reason: `Staf ditugaskan: ${chosen.publicName}`,
                },
              ],
            }
      )
    );
    appendAudit('STAFF_ASSIGNED', booking.bookingCode, `Ditugaskan ke ${chosen.publicName}`);
    notify(warning ? 'warning' : 'success', warning ?? `${chosen.publicName} berhasil ditugaskan ke ${booking.bookingCode}.`);
    return { ok: true, warning };
  };

  const updateTreatmentAndConsent = (
    bookingId: string,
    payload: {
      treatmentNotes?: string;
      aftercareSummary?: string;
      internalConsent?: boolean;
      marketingConsent?: boolean;
    }
  ) => {
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id !== bookingId) return b;
        const currentBa = b.beforeAfter ?? {
          beforeLabel: 'Before (Tercatat)',
          afterLabel: 'After (Tercatat)',
          capturedAt: formatTimeNowWib(),
          staffName: b.assignedStaffName ?? 'Staf Bertugas',
          internalConsent: true,
          marketingConsent: false,
        };
        return {
          ...b,
          treatmentNotes: payload.treatmentNotes ?? b.treatmentNotes,
          aftercareSummary: payload.aftercareSummary ?? b.aftercareSummary,
          beforeAfter: {
            ...currentBa,
            internalConsent: payload.internalConsent ?? currentBa.internalConsent,
            marketingConsent: payload.marketingConsent ?? currentBa.marketingConsent,
          },
        };
      })
    );
    appendAudit('TREATMENT_CONSENT_UPDATED', bookingId, 'Catatan treatment / persetujuan foto terpisah diperbarui');
    notify('success', 'Catatan treatment dan preferensi persetujuan tersimpan.');
  };

  const completePosCheckout = (payload: {
    bookingId?: string;
    customerName: string;
    items: PosOrderItem[];
    discountPercent: number;
    depositApplied: number;
    paymentMethod: string;
  }) => {
    if (!hasPermission(role, 'manage_pos')) {
      return { ok: false, error: 'Akses kasir POS hanya untuk Admin/Owner.' };
    }
    if (role === 'admin' && payload.discountPercent > settings.adminMaxDiscountPercent) {
      const err = `Batas diskon mandiri Admin maksimal ${settings.adminMaxDiscountPercent}%. Diskon lebih tinggi memerlukan persetujuan Owner.`;
      notify('error', err);
      return { ok: false, error: err };
    }
    const subtotal = payload.items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
    const discountAmount = Math.round((subtotal * payload.discountPercent) / 100);
    const netPaid = Math.max(0, subtotal - discountAmount - payload.depositApplied);
    const booking = payload.bookingId ? bookings.find((b) => b.id === payload.bookingId) : undefined;

    const tx: TransactionRecord = {
      id: createIdempotencyKey('tx'),
      receiptNo: `TRX-20261226-${1000 + transactions.length}`,
      idempotencyKey: createIdempotencyKey('idem-pos'),
      bookingCode: booking?.bookingCode,
      customerName: payload.customerName,
      items: payload.items,
      subtotal,
      discountAmount,
      depositApplied: payload.depositApplied,
      netPaid,
      paymentMethod: payload.paymentMethod,
      status: 'Paid',
      createdAt: formatTimeNowWib(),
      cashierName: user?.name ?? 'Admin Sari',
    };

    const retailItems = payload.items.filter((i) => i.type === 'retail');
    if (retailItems.length > 0) {
      const moves: StockMovement[] = [];
      setInventory((prev) =>
        prev.map((prd) => {
          const sold = retailItems.filter((r) => r.refId === prd.id).reduce((s, r) => s + r.qty, 0);
          if (sold <= 0) return prd;
          const after = Math.max(0, prd.stock - sold);
          moves.push({
            id: createIdempotencyKey('sm'),
            timestamp: formatTimeNowWib().replace(' WIB', ''),
            type: 'Stock-out POS',
            productName: prd.name,
            delta: -sold,
            unit: prd.unit,
            beforeStock: prd.stock,
            afterStock: after,
            actor: tx.cashierName,
            reference: tx.receiptNo,
          });
          return { ...prd, stock: after };
        })
      );
      if (moves.length > 0) setStockMovements((prev) => [...moves, ...prev]);
    }

    if (booking) {
      void verifyBookingPayment(booking.id, payload.paymentMethod, tx.receiptNo);
      updateBookingStatus(booking.id, 'Completed', `Pelunasan POS ${tx.receiptNo}`);
    }

    setTransactions((prev) => [tx, ...prev]);
    appendAudit('POS_TRANSACTION_PAID', tx.receiptNo, `Total bayar Rp${netPaid} (${payload.paymentMethod})`);
    notify('success', `Transaksi ${tx.receiptNo} LUNAS & Digital Receipt siap diunduh.`);
    return { ok: true, transaction: tx };
  };

  const requestRefundOrVoid = (receiptNo: string, amount: number, reason: string) => {
    const req: OwnerApprovalItem = {
      id: createIdempotencyKey('apr'),
      kind: 'Refund',
      title: `Pengajuan Void/Refund ${receiptNo}`,
      detail: `${sanitizePlainText(reason, 180)} · Transaksi final tidak dihapus, diproses lewat persetujuan Owner`,
      amount,
      requestedBy: user?.name ?? 'Admin Sari',
      status: 'Pending',
      createdAt: formatTimeNowWib(),
      relatedRef: receiptNo,
    };
    setApprovals((prev) => [req, ...prev]);
    appendAudit('REFUND_REQUESTED', receiptNo, `Nominal Rp${amount} · Alasan: ${reason}`);
    notify('warning', `Permintaan refund ${receiptNo} dikirim ke antrean persetujuan Owner.`);
  };

  // REAL-TIME OPTIMIZED "Tanya Staf Aurelia" CHAT ENGINE (Section 9)
  const deliverMessageAndReply = async (threadId: string, clientMessageId: string, cleanMsg: string) => {
    setIsStaffTyping(true);

    // Optional live backend relay with fast timeout + reliable fallback
    let remoteReplyText: string | null = null;
    try {
      const ctrl = new AbortController();
      const timeout = window.setTimeout(() => ctrl.abort(), 1800);
      const res = await fetch('/api/v1/qa/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadId, clientMessageId, text: cleanMsg }),
        signal: ctrl.signal,
      });
      window.clearTimeout(timeout);
      if (res.ok) {
        const data = await res.json();
        if (data?.reply) remoteReplyText = String(data.reply);
      }
    } catch {
      // Static hosting or local without API server — use grounded instant staff response
    }

    // Mark delivered quickly
    setQaList((prev) => {
      const next = prev.map((q) =>
        q.id !== threadId
          ? q
          : {
              ...q,
              messages: q.messages.map((m) =>
                m.clientMessageId === clientMessageId ? { ...m, deliveryStatus: 'delivered' as const } : m
              ),
            }
      );
      broadcastQa(next);
      return next;
    });

    // Natural short processing indicator (450ms) then deliver consistent response without refresh
    await new Promise((r) => window.setTimeout(r, 450));

    const auto = buildInstantStaffReply(cleanMsg, services, settings);
    const replyMsg: QaMessage = {
      id: createIdempotencyKey('msg'),
      senderRole: 'staff',
      senderName: auto.staffName,
      text: remoteReplyText ?? auto.reply,
      timestamp: formatTimeNowWib().split('·')[1]?.trim() ?? 'Baru saja',
      deliveryStatus: 'read',
    };

    setQaList((prev) => {
      const next = prev.map((q) =>
        q.id !== threadId
          ? q
          : {
              ...q,
              status: 'Replied' as const,
              assignedStaffId: auto.staffId,
              assignedStaffName: auto.staffName.split('·')[0].trim(),
              messages: [
                ...q.messages.map((m) =>
                  m.clientMessageId === clientMessageId ? { ...m, deliveryStatus: 'read' as const } : m
                ),
                replyMsg,
              ],
            }
      );
      broadcastQa(next);
      return next;
    });

    setIsStaffTyping(false);
  };

  const sendCustomerChatMessage = async (
    customerName: string,
    contact: string,
    topic: string,
    rawText: string
  ) => {
    const cleanMsg = sanitizePlainText(rawText, 500);
    if (cleanMsg.length < 2) {
      return { ok: false, error: 'Tuliskan pesan terlebih dahulu.' };
    }

    const clientMessageId = createIdempotencyKey('cmsg');
    const timestamp = formatTimeNowWib().split('·')[1]?.trim() ?? 'Baru saja';
    const userMsg: QaMessage = {
      id: createIdempotencyKey('msg'),
      clientMessageId,
      senderRole: 'customer',
      senderName: sanitizePlainText(customerName || user?.name || 'Pelanggan', 60),
      text: cleanMsg,
      timestamp,
      deliveryStatus: isOffline ? 'failed' : 'sending',
    };

    // Append immediately (optimistic UI) to active customer thread — zero missing messages!
    setQaList((prev) => {
      const exists = prev.some((q) => q.id === activeCustomerThreadId);
      const next = exists
        ? prev.map((q) =>
            q.id !== activeCustomerThreadId
              ? q
              : {
                  ...q,
                  customerName: userMsg.senderName,
                  customerContact: sanitizePlainText(contact || q.customerContact, 60),
                  topic: sanitizePlainText(topic || q.topic, 80),
                  status: (isOffline ? q.status : 'Waiting for Staff') as QaStatus,
                  messages: q.messages.some((m) => m.clientMessageId === clientMessageId)
                    ? q.messages
                    : [...q.messages, userMsg],
                }
          )
        : [
            {
              id: activeCustomerThreadId,
              customerName: userMsg.senderName,
              customerContact: sanitizePlainText(contact || 'Sesi Website', 60),
              topic: sanitizePlainText(topic || 'Konsultasi Layanan', 80),
              status: 'Waiting for Staff' as QaStatus,
              createdAt: formatTimeNowWib(),
              messages: [userMsg],
            },
            ...prev,
          ];
      broadcastQa(next);
      return next;
    });

    if (isOffline) {
      return { ok: false, error: 'Koneksi terputus. Pesan gagal terkirim — klik Coba Lagi saat terhubung.' };
    }

    await deliverMessageAndReply(activeCustomerThreadId, clientMessageId, cleanMsg);
    return { ok: true };
  };

  const retryCustomerChatMessage = async (threadId: string, clientMessageId: string) => {
    if (isOffline) {
      notify('error', 'Perangkat masih offline. Periksa koneksi internet lalu coba lagi.');
      return;
    }
    const thread = qaList.find((q) => q.id === threadId);
    const failedMsg = thread?.messages.find((m) => m.clientMessageId === clientMessageId);
    if (!failedMsg) return;

    setQaList((prev) =>
      prev.map((q) =>
        q.id !== threadId
          ? q
          : {
              ...q,
              messages: q.messages.map((m) =>
                m.clientMessageId === clientMessageId ? { ...m, deliveryStatus: 'sending' as const } : m
              ),
            }
      )
    );
    await deliverMessageAndReply(threadId, clientMessageId, failedMsg.text);
  };

  const replyQaConversation = (qaId: string, replyText: string, senderOverride?: string) => {
    const clean = sanitizePlainText(replyText, 500);
    if (!clean) return;
    setQaList((prev) => {
      const next = prev.map((q) =>
        q.id !== qaId
          ? q
          : {
              ...q,
              status: 'Replied' as const,
              messages: [
                ...q.messages,
                {
                  id: createIdempotencyKey('msg'),
                  senderRole: 'staff' as const,
                  senderName: senderOverride ?? q.assignedStaffName ?? user?.name ?? 'Admin Aurelia',
                  text: clean,
                  timestamp: formatTimeNowWib().split('·')[1]?.trim() ?? 'Baru saja',
                  deliveryStatus: 'read' as const,
                },
              ],
            }
      );
      broadcastQa(next);
      return next;
    });
    appendAudit('QA_REPLIED', qaId, 'Balasan staf terkirim ke percakapan pelanggan');
    notify('success', 'Balasan terkirim dan langsung tampil di chat pelanggan.');
  };

  const assignQaStaff = (qaId: string, staffId: string, status?: QaStatus) => {
    const chosen = staff.find((s) => s.id === staffId);
    setQaList((prev) => {
      const next = prev.map((q) =>
        q.id !== qaId
          ? q
          : {
              ...q,
              assignedStaffId: chosen?.id ?? q.assignedStaffId,
              assignedStaffName: chosen?.publicName ?? q.assignedStaffName,
              status: status ?? 'Assigned',
            }
      );
      broadcastQa(next);
      return next;
    });
  };

  const toggleQaSpam = (qaId: string) => {
    setQaList((prev) =>
      prev.map((q) =>
        q.id !== qaId
          ? q
          : { ...q, flaggedSpam: !q.flaggedSpam, blockedSession: !q.flaggedSpam, status: !q.flaggedSpam ? 'Closed' : 'New' }
      )
    );
    appendAudit('QA_MODERATION', qaId, 'Status moderasi spam/blokir sesi diperbarui');
  };

  const createPurchaseOrder = (supplierName: string, productId: string, qty: number) => {
    const prd = inventory.find((p) => p.id === productId);
    if (!prd || qty <= 0) return;
    const po: PurchaseOrder = {
      id: createIdempotencyKey('po'),
      poNumber: `PO-2026-0${115 + purchaseOrders.length}`,
      supplierName,
      itemsSummary: `${prd.name} (${qty} ${prd.unit})`,
      productId: prd.id,
      qtyOrdered: qty,
      totalCost: prd.costPrice * qty,
      status: 'Dipesan',
      createdAt: formatTimeNowWib().split('·')[0].trim(),
    };
    setPurchaseOrders((prev) => [po, ...prev]);
    appendAudit('PO_CREATED', po.poNumber, `${supplierName} · ${po.itemsSummary}`);
    notify('success', `Purchase Order ${po.poNumber} dibuat.`);
  };

  const receivePurchaseOrder = (poId: string) => {
    const po = purchaseOrders.find((p) => p.id === poId);
    if (!po || po.status === 'Diterima') return;
    setPurchaseOrders((prev) => prev.map((p) => (p.id === poId ? { ...p, status: 'Diterima' } : p)));
    setInventory((prev) =>
      prev.map((prd) => {
        if (prd.id !== po.productId) return prd;
        const after = prd.stock + po.qtyOrdered;
        setStockMovements((m) => [
          {
            id: createIdempotencyKey('sm'),
            timestamp: formatTimeNowWib().replace(' WIB', ''),
            type: 'Stock-in PO',
            productName: prd.name,
            delta: po.qtyOrdered,
            unit: prd.unit,
            beforeStock: prd.stock,
            afterStock: after,
            actor: user?.name ?? 'Admin Sari',
            reference: po.poNumber,
          },
          ...m,
        ]);
        return { ...prd, stock: after };
      })
    );
    appendAudit('PO_RECEIVED', po.poNumber, `Barang diterima (+${po.qtyOrdered})`);
    notify('success', `Barang ${po.poNumber} diterima dan stok diperbarui.`);
  };

  const adjustStock = (productId: string, delta: number, reason: string) => {
    const prd = inventory.find((p) => p.id === productId);
    if (!prd) return { ok: false, error: 'Produk tidak ditemukan.' };
    if (prd.stock + delta < 0) {
      return { ok: false, error: 'Stok tidak boleh menjadi negatif sesuai aturan inventory.' };
    }
    const impactValue = Math.abs(delta) * prd.costPrice;
    if (role === 'admin' && impactValue > settings.stockAdjustmentOwnerThreshold) {
      const apr: OwnerApprovalItem = {
        id: createIdempotencyKey('apr'),
        kind: 'Penyesuaian Stok',
        title: `Penyesuaian ${prd.name} (${delta > 0 ? '+' : ''}${delta} ${prd.unit})`,
        detail: `${sanitizePlainText(reason, 140)} · Nilai Rp${impactValue.toLocaleString('id-ID')} di atas batas Admin`,
        amount: impactValue,
        requestedBy: user?.name ?? 'Admin Sari',
        status: 'Pending',
        createdAt: formatTimeNowWib(),
        relatedRef: prd.sku,
      };
      setApprovals((prev) => [apr, ...prev]);
      appendAudit('STOCK_ADJ_PENDING_OWNER', prd.sku, `Delta ${delta} · Menunggu persetujuan Owner`);
      notify('warning', 'Nilai penyesuaian melebihi batas Admin — dikirim ke persetujuan Owner.');
      return { ok: true, pendingOwnerApproval: true };
    }

    const before = prd.stock;
    const after = before + delta;
    setInventory((prev) => prev.map((p) => (p.id === productId ? { ...p, stock: after } : p)));
    setStockMovements((prev) => [
      {
        id: createIdempotencyKey('sm'),
        timestamp: formatTimeNowWib().replace(' WIB', ''),
        type: 'Penyesuaian',
        productName: prd.name,
        delta,
        unit: prd.unit,
        beforeStock: before,
        afterStock: after,
        actor: user?.name ?? 'Admin Sari',
        reference: `ADJ-${Date.now().toString().slice(-4)}`,
        reason: sanitizePlainText(reason, 140),
        ownerApproved: role === 'owner',
      },
      ...prev,
    ]);
    appendAudit('STOCK_ADJUSTED', prd.sku, `${before} -> ${after} (${reason})`);
    notify('success', `Stok ${prd.name} disesuaikan (${before} → ${after} ${prd.unit}).`);
    return { ok: true };
  };

  const submitReview = (bookingId: string, rating: number, tags: string[], comment: string) => {
    const bk = bookings.find((b) => b.id === bookingId);
    if (!bk || bk.status !== 'Completed') {
      return { ok: false, error: 'Ulasan hanya dapat dikirim untuk booking yang telah selesai.' };
    }
    if (bk.reviewed) {
      return { ok: false, error: 'Booking ini sudah memiliki ulasan.' };
    }
    const svcName = services.find((s) => s.id === bk.serviceIds[0])?.name ?? 'Layanan Salon';
    const review: ReviewItem = {
      id: createIdempotencyKey('rev'),
      bookingCode: bk.bookingCode,
      customerName: bk.customerName,
      serviceName: svcName,
      rating,
      tags,
      comment: sanitizePlainText(comment, 300),
      createdAt: formatTimeNowWib().split('·')[0].trim(),
    };
    setReviews((prev) => [review, ...prev]);
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, reviewed: true } : b)));
    notify('success', 'Terima kasih! Ulasan Anda telah tercatat.');
    return { ok: true };
  };

  const addExpense = (category: string, description: string, amount: number, receiptRef: string) => {
    const exp: ExpenseRecord = {
      id: createIdempotencyKey('exp'),
      category,
      description: sanitizePlainText(description, 160),
      date: formatTimeNowWib().split('·')[0].trim(),
      amount,
      receiptRef: sanitizePlainText(receiptRef || 'NOTA-MANUAL', 40),
      recordedBy: user?.name ?? 'Admin Sari',
      status: role === 'owner' ? 'Approved' : 'Pending Approval',
    };
    setExpenses((prev) => [exp, ...prev]);
    appendAudit('EXPENSE_RECORDED', exp.receiptRef, `${category} · Rp${amount}`);
    notify('success', 'Catatan pengeluaran berhasil disimpan.');
  };

  const resolveApproval = (approvalId: string, decision: 'Approved' | 'Rejected') => {
    if (isDemoMode) {
      notify('warning', 'Mode Demo dibatasi: persetujuan keuangan produksi tidak diizinkan dalam sesi demo.');
      return;
    }
    if (!hasPermission(role, 'approve_refund_or_expense')) {
      notify('error', 'Hanya Owner yang dapat menyetujui/menolak permintaan ini.');
      return;
    }
    const item = approvals.find((a) => a.id === approvalId);
    if (!item) return;
    setApprovals((prev) => prev.map((a) => (a.id === approvalId ? { ...a, status: decision } : a)));
    appendAudit(
      decision === 'Approved' ? 'OWNER_APPROVED' : 'OWNER_REJECTED',
      item.relatedRef ?? item.id,
      `${item.kind}: ${item.title} (Rp${item.amount.toLocaleString('id-ID')})`
    );
    notify(
      decision === 'Approved' ? 'success' : 'info',
      `${item.title} telah ${decision === 'Approved' ? 'disetujui' : 'ditolak'}.`
    );
  };

  const setGoLiveItemStatus = (id: string, status: GoLiveStatus) => {
    if (isDemoMode) {
      notify('warning', 'Mode Demo dibatasi: checklist Go-Live produksi hanya dapat diubah oleh Owner produksi.');
      return;
    }
    if (role !== 'owner') {
      notify('error', 'Hanya Owner yang dapat memperbarui status verifikasi Go-Live.');
      return;
    }
    const nowLabel = formatTimeNowWib();
    setGoLiveChecks((prev) =>
      prev.map((g) =>
        g.id !== id
          ? g
          : {
              ...g,
              status,
              verifiedBy: status === 'terverifikasi' ? user?.name ?? 'Ibu Ratu (Owner)' : undefined,
              verifiedAt: status === 'terverifikasi' ? nowLabel : undefined,
            }
      )
    );
    const labelMap: Record<GoLiveStatus, string> = {
      belum_diperiksa: 'Belum Diperiksa',
      perlu_diperbaiki: 'Perlu Diperbaiki',
      terverifikasi: 'Terverifikasi',
    };
    appendAudit('GOLIVE_CHECK_UPDATED', id, `Status diubah menjadi ${labelMap[status]}`);
    notify('success', `Status checklist diperbarui menjadi "${labelMap[status]}" dan tersimpan.`);
  };

  const updateMembershipConfig = (next: MembershipProgramConfig) => {
    if (isDemoMode) {
      notify('warning', 'Mode Demo dibatasi: konfigurasi membership produksi tidak diubah.');
      return;
    }
    if (role !== 'owner') {
      notify('error', 'Hanya Owner yang berwenang mengubah aturan membership & loyalty.');
      return;
    }
    setMembershipConfig(next);
    setLoyalty((prev) => ({ ...prev, tier: computeTierForSpend(prev.totalSpendIdr, next) }));
    appendAudit('MEMBERSHIP_CONFIG_UPDATED', 'MembershipConfig', `Evaluasi: ${next.evaluationPeriod}, Rp${next.pointBaseAmountIdr}/pt`);
    notify('success', 'Konfigurasi membership Bronze, Silver & Gold berhasil disimpan.');
  };

  const saveReward = (reward: LoyaltyRewardItem) => {
    if (isDemoMode) {
      notify('warning', 'Mode Demo dibatasi: perubahan katalog reward produksi dibatasi.');
      return;
    }
    if (role !== 'owner') {
      notify('error', 'Hanya Owner yang berwenang mengelola katalog reward.');
      return;
    }
    setRewards((prev) => {
      const exists = prev.some((r) => r.id === reward.id);
      return exists ? prev.map((r) => (r.id === reward.id ? reward : r)) : [reward, ...prev];
    });
    appendAudit('LOYALTY_REWARD_SAVED', reward.id, `${reward.title} (${reward.pointsRequired} pt)`);
    notify('success', `Reward "${reward.title}" berhasil disimpan.`);
  };

  const toggleRewardActive = (rewardId: string) => {
    if (role !== 'owner') return;
    setRewards((prev) => prev.map((r) => (r.id === rewardId ? { ...r, active: !r.active } : r)));
  };

  const redeemReward = async (rewardId: string) => {
    if (redeemInFlightRef.current.has(rewardId)) {
      return { ok: false, error: 'Penukaran sedang diproses...' };
    }
    const reward = rewards.find((r) => r.id === rewardId && r.active);
    if (!reward) return { ok: false, error: 'Reward tidak tersedia.' };
    if (loyalty.points < reward.pointsRequired) {
      return { ok: false, error: `Saldo point tidak mencukupi (butuh ${reward.pointsRequired} pt, saldo Anda ${loyalty.points} pt).` };
    }
    const usedCount = redeemedVouchers.filter((v) => v.rewardId === reward.id).length;
    if (usedCount >= reward.maxUsagePerMember) {
      return { ok: false, error: `Batas penukaran reward ini (${reward.maxUsagePerMember}x) telah tercapai.` };
    }

    redeemInFlightRef.current.add(rewardId);
    try {
      const idempotencyKey = createIdempotencyKey(`redeem-${rewardId}`);
      let voucherCode = `RWD-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Date.now().toString().slice(-3)}`;

      try {
        const res = await fetch('/api/v1/loyalty/redeem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            idempotencyKey,
            rewardTitle: reward.title,
            pointsRequired: reward.pointsRequired,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.voucherCode) voucherCode = data.voucherCode;
        }
      } catch {
        // Standalone mode fallback
      }

      const expDate = new Date(Date.now() + reward.validityDays * 86_400_000);
      const expiresAt = expDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
      const issued: RedeemedVoucherRecord = {
        id: createIdempotencyKey('rv'),
        voucherCode,
        rewardId: reward.id,
        rewardTitle: reward.title,
        rewardType: reward.rewardType,
        valueAmount: reward.valueAmount,
        pointsSpent: reward.pointsRequired,
        status: 'active',
        issuedAt: formatTimeNowWib(),
        expiresAt,
      };

      setLoyalty((prev) => ({
        ...prev,
        points: Math.max(0, prev.points - reward.pointsRequired),
        totalPointsUsed: prev.totalPointsUsed + reward.pointsRequired,
      }));
      setRedeemedVouchers((prev) => [issued, ...prev]);
      setPointLedger((prev) => [
        {
          id: createIdempotencyKey('pt'),
          idempotencyKey,
          customerId: loyalty.customerId,
          entryType: 'redeemed',
          pointsDelta: -reward.pointsRequired,
          referenceCode: voucherCode,
          description: `Penukaran reward: ${reward.title} (Voucher ${voucherCode})`,
          createdAt: formatTimeNowWib(),
          expiresAt,
        },
        ...prev,
      ]);
      appendAudit('LOYALTY_REDEEMED', voucherCode, `${reward.title} (-${reward.pointsRequired} pt)`);
      notify('success', `Reward berhasil ditukarkan! Kode voucher: ${voucherCode}`);
      return { ok: true, voucher: issued };
    } finally {
      redeemInFlightRef.current.delete(rewardId);
    }
  };

  const buildInvoiceForBooking = (bookingId: string): InvoiceRecord | null => {
    const bk = bookings.find((b) => b.id === bookingId || b.bookingCode === bookingId);
    if (!bk) return null;
    const itemRows = bk.serviceIds.map((id) => {
      const svc = services.find((s) => s.id === id);
      return { name: svc?.name ?? id, duration: svc?.durationMinutes ?? 60, price: svc?.price ?? 0 };
    });
    const compactDate = bk.date.replace(/-/g, '');
    const suffix = bk.bookingCode.split('-').pop() ?? '0001';
    const derivedStatus =
      bk.paymentVerificationStatus ??
      (bk.paymentStatus === 'Paid' && bk.paymentVerified
        ? 'verified'
        : bk.status === 'Cancelled' || bk.paymentStatus === 'Refunded'
          ? 'cancelled'
          : bk.paymentStatus === 'Deposit Paid'
            ? 'processing'
            : 'pending_payment');
    const isVerified = Boolean(bk.paymentVerified && bk.paymentStatus === 'Paid' && derivedStatus === 'verified');
    return {
      invoiceNo: `INV-${compactDate}-${suffix}`,
      bookingCode: bk.bookingCode,
      issuedAt: formatTimeNowWib(),
      customerName: bk.customerName,
      customerPhone: bk.customerPhone,
      customerEmail: user?.email,
      assignedStaffName: bk.assignedStaffName,
      roomName: bk.roomName,
      date: bk.date,
      startTime: bk.startTime,
      totalDurationMinutes: bk.totalDurationMinutes,
      items: itemRows,
      subtotal: bk.subtotal,
      discountAmount: Math.max(0, bk.discountAmount - bk.pointsUsed * 100),
      pointsUsed: bk.pointsUsed,
      pointsValueIdr: bk.pointsUsed * 100,
      totalAmount: bk.totalAmount,
      depositPaid: bk.depositPaid,
      paymentMethod: bk.paymentMethod,
      paymentStatus: bk.paymentStatus,
      paymentVerified: isVerified,
      paymentVerificationStatus: derivedStatus,
      paymentReferenceNo: bk.paymentReferenceNo,
      paymentDate: bk.paymentVerifiedAt?.split('·')[0]?.trim() ?? bk.date,
      paymentVerifiedAt: isVerified ? bk.paymentVerifiedAt : undefined,
      paymentVerifiedBy: isVerified ? bk.paymentVerifiedBy : undefined,
      paymentVerifiedVia: isVerified ? bk.paymentVerifiedVia : undefined,
    };
  };

  const syncBookingCalendar = async (bookingId: string, action: 'upsert' | 'cancel' = 'upsert') => {
    const bk = bookings.find((b) => b.id === bookingId);
    if (!bk) return { ok: false, message: 'Data booking tidak ditemukan.' };
    const svcSummary = bk.serviceIds.map((id) => services.find((s) => s.id === id)?.name ?? id).join(' + ');
    try {
      const res = await fetch('/api/v1/integrations/google/calendar/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          bookingCode: bk.bookingCode,
          serviceSummary: svcSummary,
          date: bk.date,
          startTime: bk.startTime,
          durationMinutes: bk.totalDurationMinutes,
          action,
          assignedStaffName: bk.assignedStaffName,
          roomName: bk.roomName,
        }),
      });
      if (res.status !== 404 && res.status !== 502) {
        const data = await res.json();
        if (res.ok && data.ok) {
          await refreshGoogleStatus();
          notify('success', `Jadwal ${bk.bookingCode} berhasil disinkronkan ke Google Calendar.`);
          return { ok: true, message: 'Sinkronisasi Google Calendar berhasil.' };
        }
        const msg = data.message ?? 'Integrasi Google Calendar belum terhubung di backend.';
        notify('warning', msg);
        return { ok: false, message: msg };
      }
    } catch {
      // Standalone mode
    }
    const msg =
      'Sinkronisasi otomatis Google Calendar API memerlukan backend aktif & kredensial Google OAuth 2.0. Gunakan tombol "Tambah ke Google Calendar" untuk menyimpan ke kalender pribadi Anda.';
    notify('info', msg);
    return { ok: false, message: msg };
  };

  const archiveDocumentToDrive = async (
    folderCategory: 'invoices' | 'pdf_reports' | 'excel_reports' | 'administration' | 'staff_training' | 'operations',
    fileName: string,
    mimeType: string,
    base64Content: string
  ) => {
    try {
      const res = await fetch('/api/v1/integrations/google/drive/archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ folderCategory, fileName, mimeType, base64Content }),
      });
      if (res.status !== 404 && res.status !== 502) {
        const data = await res.json();
        if (res.ok && data.ok) {
          notify('success', `Dokumen ${fileName} berhasil diarsipkan ke folder privat Google Drive.`);
          return { ok: true, message: 'Berhasil diarsipkan ke Google Drive.' };
        }
        const msg = data.message ?? 'Arsip Google Drive gagal: koneksi OAuth belum aktif.';
        notify('warning', msg);
        return { ok: false, message: msg };
      }
    } catch {
      // Standalone mode
    }
    const msg = 'Arsip otomatis ke Google Drive memerlukan koneksi backend & kredensial Google OAuth 2.0 yang terkonfigurasi.';
    notify('warning', msg);
    return { ok: false, message: msg };
  };

  const sendInvoiceByEmail = async (bookingCode: string, toEmail: string, summaryText: string) => {
    try {
      const res = await fetch(`/api/v1/invoices/${encodeURIComponent(bookingCode)}/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ toEmail, summaryText }),
      });
      if (res.status !== 404 && res.status !== 502) {
        const data = await res.json();
        if (res.ok && data.ok) {
          notify('success', `Invoice ${bookingCode} berhasil dikirim ke ${toEmail} melalui Gmail API.`);
          return { ok: true, message: 'Email invoice terkirim.' };
        }
        const msg = data.message ?? 'Pengiriman email memerlukan koneksi Gmail OAuth 2.0 aktif.';
        notify('warning', msg);
        return { ok: false, message: msg };
      }
    } catch {
      // Standalone mode
    }
    const msg = 'Integrasi Gmail OAuth 2.0 belum terhubung di server. Unduh PDF atau bagikan via WhatsApp sementara waktu.';
    notify('warning', msg);
    return { ok: false, message: msg };
  };

  const enablePushNotifications = () => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().finally(() => {
        setPushEnabled(true);
        notify('success', 'Pengingat jadwal H-1 & H-2 jam diaktifkan untuk perangkat ini.');
      });
    } else {
      setPushEnabled(true);
      notify('success', 'Preferensi pengingat jadwal diaktifkan.');
    }
  };

  const value = useMemo<BeautyFlowContextValue>(
    () => ({
      isOffline,
      settings,
      updateSettings,
      services,
      toggleServiceActive,
      updateServicePrice,
      staff,
      updateCertificationStatus,
      rooms,
      bookings,
      checkSlotAvailability,
      createBooking,
      updateBookingStatus,
      verifyBookingQr,
      confirmBookingCheckIn,
      revertBookingCheckIn,
      verifyBookingPayment,
      assignStaffToBooking,
      updateTreatmentAndConsent,
      completePosCheckout,
      requestRefundOrVoid,
      qaList,
      activeCustomerThreadId,
      isStaffTyping,
      sendCustomerChatMessage,
      retryCustomerChatMessage,
      replyQaConversation,
      assignQaStaff,
      toggleQaSpam,
      inventory,
      suppliers,
      purchaseOrders,
      stockMovements,
      createPurchaseOrder,
      receivePurchaseOrder,
      adjustStock,
      transactions,
      loyalty,
      memberDirectory,
      membershipConfig,
      updateMembershipConfig,
      rewards,
      saveReward,
      toggleRewardActive,
      pointLedger,
      redeemedVouchers,
      redeemReward,
      vouchers,
      buildInvoiceForBooking,
      googleStatus,
      refreshGoogleStatus,
      syncBookingCalendar,
      archiveDocumentToDrive,
      sendInvoiceByEmail,
      reviews,
      submitReview,
      expenses,
      addExpense,
      approvals,
      resolveApproval,
      auditLogs,
      goLiveChecks,
      setGoLiveItemStatus,
      pushEnabled,
      enablePushNotifications,
      toasts,
      dismissToast,
      notify,
    }),
    [
      isOffline,
      settings,
      services,
      staff,
      rooms,
      bookings,
      qaList,
      isStaffTyping,
      inventory,
      suppliers,
      purchaseOrders,
      stockMovements,
      transactions,
      loyalty,
      memberDirectory,
      membershipConfig,
      rewards,
      pointLedger,
      redeemedVouchers,
      vouchers,
      googleStatus,
      reviews,
      expenses,
      approvals,
      auditLogs,
      goLiveChecks,
      pushEnabled,
      toasts,
      user,
    ]
  );

  return <BeautyFlowContext.Provider value={value}>{children}</BeautyFlowContext.Provider>;
}

export function useBeautyFlow() {
  const ctx = useContext(BeautyFlowContext);
  if (!ctx) throw new Error('useBeautyFlow must be used inside BeautyFlowProvider');
  return ctx;
}
