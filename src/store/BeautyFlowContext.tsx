import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  INITIAL_APPROVALS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BOOKINGS,
  INITIAL_EXPENSES,
  INITIAL_GOLIVE_CHECKS,
  INITIAL_INVENTORY,
  INITIAL_LOYALTY,
  INITIAL_POS_ORDERS,
  INITIAL_QA,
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
  InventoryProduct,
  LoyaltyAccount,
  OwnerApprovalItem,
  PosOrderItem,
  PurchaseOrder,
  QaConversation,
  QaStatus,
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
import { formatTimeNowWib, hasTimeOverlap } from '../utils/format';
import { createIdempotencyKey, hasPermission, sanitizePlainText } from '../utils/security';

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
  role: UserRole;
  setRole: (role: UserRole) => void;
  isOffline: boolean;
  simulatedOffline: boolean;
  setSimulatedOffline: (v: boolean) => void;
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
  submitCustomerQuestion: (customerName: string, contact: string, topic: string, message: string) => { ok: boolean; error?: string };
  replyQaConversation: (qaId: string, replyText: string) => void;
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
  vouchers: VoucherItem[];
  reviews: ReviewItem[];
  submitReview: (bookingId: string, rating: number, tags: string[], comment: string) => { ok: boolean; error?: string };
  expenses: ExpenseRecord[];
  addExpense: (category: string, description: string, amount: number, receiptRef: string) => void;
  approvals: OwnerApprovalItem[];
  resolveApproval: (approvalId: string, decision: 'Approved' | 'Rejected') => void;
  auditLogs: AuditLogEntry[];
  goLiveChecks: GoLiveCheckItem[];
  cycleGoLiveStatus: (id: string) => void;
  pushEnabled: boolean;
  enablePushNotifications: () => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (tone: ToastMessage['tone'], text: string) => void;
}

const BeautyFlowContext = createContext<BeautyFlowContextValue | null>(null);

export function BeautyFlowProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<UserRole>('customer');
  const [browserOffline, setBrowserOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [settings, setSettings] = useState<BusinessSettings>(INITIAL_SETTINGS);
  const [services, setServices] = useState<ServiceItem[]>(INITIAL_SERVICES);
  const [staff, setStaff] = useState<StaffProfile[]>(INITIAL_STAFF);
  const [rooms] = useState<RoomFacility[]>(INITIAL_ROOMS);
  const [bookings, setBookings] = useState<BookingRecord[]>(INITIAL_BOOKINGS);
  const [qaList, setQaList] = useState<QaConversation[]>(INITIAL_QA);
  const [inventory, setInventory] = useState<InventoryProduct[]>(INITIAL_INVENTORY);
  const [suppliers] = useState<Supplier[]>(INITIAL_SUPPLIERS);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(INITIAL_POS_ORDERS);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>(INITIAL_STOCK_MOVEMENTS);
  const [transactions, setTransactions] = useState<TransactionRecord[]>(INITIAL_TRANSACTIONS);
  const [loyalty, setLoyalty] = useState<LoyaltyAccount>(INITIAL_LOYALTY);
  const [vouchers] = useState<VoucherItem[]>(INITIAL_VOUCHERS);
  const [reviews, setReviews] = useState<ReviewItem[]>(INITIAL_REVIEWS);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(INITIAL_EXPENSES);
  const [approvals, setApprovals] = useState<OwnerApprovalItem[]>(INITIAL_APPROVALS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [goLiveChecks, setGoLiveChecks] = useState<GoLiveCheckItem[]>(INITIAL_GOLIVE_CHECKS);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastQaTimestamp, setLastQaTimestamp] = useState<number>(0);

  const isOffline = browserOffline || simulatedOffline;

  useEffect(() => {
    const onOnline = () => setBrowserOffline(false);
    const onOffline = () => setBrowserOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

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
      activeRole === 'owner'
        ? 'Ibu Ratu (Owner)'
        : activeRole === 'admin'
          ? 'Admin Sari'
          : activeRole === 'system'
            ? 'System'
            : 'Rina Kartika (Customer)';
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

  const setRole = (nextRole: UserRole) => {
    setRoleState(nextRole);
    notify(
      'info',
      nextRole === 'owner'
        ? 'Beralih ke mode Owner (MFA Aktif · Akses Penuh)'
        : nextRole === 'admin'
          ? 'Beralih ke mode Admin Operasional'
          : 'Beralih ke mode Customer PWA'
    );
  };

  const updateSettings = (patch: Partial<BusinessSettings>) => {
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
      const msg = 'Mode offline aktif — booking tidak dapat diproses tanpa koneksi server.';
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
    const booking: BookingRecord = {
      id: createIdempotencyKey('bk'),
      bookingCode: `BF-2026-0${codeNum}`,
      customerId: input.source === 'Online' ? 'cus-rina' : createIdempotencyKey('cus'),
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
      voucherCode: input.voucherCode?.trim().toUpperCase() || undefined,
      consultation: input.consultation,
      bomDeducted: false,
      pointsCredited: false,
      statusHistory: [
        {
          at: formatTimeNowWib(),
          actor: input.source === 'Walk-in' ? 'Admin Sari' : 'Customer',
          from: 'Draft',
          to: 'Confirmed',
          reason:
            input.source === 'Walk-in'
              ? 'Antrean walk-in dibuat di kalender terpadu'
              : 'Booking tervalidasi server tanpa pemilihan staf (menunggu penugasan internal)',
        },
      ],
    };

    setBookings((prev) => [booking, ...prev]);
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
      notify('error', 'Mode offline aktif — perubahan status memerlukan koneksi.');
      return;
    }
    const target = bookings.find((b) => b.id === bookingId);
    if (!target) return;

    if (newStatus === 'Completed') {
      deductBomOnce(target);
      if (!target.pointsCredited && target.customerId === 'cus-rina') {
        const earned = Math.floor(target.totalAmount / 10000) * 5;
        setLoyalty((prev) => ({ ...prev, points: prev.points + earned }));
      }
    }

    setBookings((prev) =>
      prev.map((b) =>
        b.id !== bookingId
          ? b
          : {
              ...b,
              status: newStatus,
              bomDeducted: newStatus === 'Completed' ? true : b.bomDeducted,
              pointsCredited: newStatus === 'Completed' ? true : b.pointsCredited,
              statusHistory: [
                ...b.statusHistory,
                { at: formatTimeNowWib(), actor: role === 'admin' ? 'Admin Sari' : 'Customer', from: b.status, to: newStatus, reason },
              ],
            }
      )
    );
    appendAudit('BOOKING_STATUS_CHANGED', target.bookingCode, `${target.status} -> ${newStatus}`);
    notify('success', `Status ${target.bookingCode} diperbarui menjadi ${newStatus}.`);
  };

  const assignStaffToBooking = (bookingId: string, staffId: string) => {
    if (!hasPermission(role, 'assign_staff')) {
      return { ok: false, error: 'Hanya Admin/Owner yang berwenang menugaskan staf.' };
    }
    const booking = bookings.find((b) => b.id === bookingId);
    const chosen = staff.find((s) => s.id === staffId);
    if (!booking || !chosen) return { ok: false, error: 'Data booking atau staf tidak ditemukan.' };

    // Prevent staff double booking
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
      warning = `Catatan: Sertifikasi ${chosen.publicName} masih berstatus pelatihan internal / belum diverifikasi.`;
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
                  actor: 'Admin Sari',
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
      cashierName: role === 'owner' ? 'Ibu Ratu (Owner)' : 'Admin Sari',
    };

    // Deduct retail product stock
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
      updateBookingStatus(booking.id, 'Completed', `Pelunasan POS ${tx.receiptNo}`);
    }

    setTransactions((prev) => [tx, ...prev]);
    appendAudit('POS_TRANSACTION_PAID', tx.receiptNo, `Total bayar Rp${netPaid} (${payload.paymentMethod})`);
    notify('success', `Transaksi ${tx.receiptNo} LUNAS & Digital Receipt siap dibagikan.`);
    return { ok: true, transaction: tx };
  };

  const requestRefundOrVoid = (receiptNo: string, amount: number, reason: string) => {
    const req: OwnerApprovalItem = {
      id: createIdempotencyKey('apr'),
      kind: 'Refund',
      title: `Pengajuan Void/Refund ${receiptNo}`,
      detail: `${sanitizePlainText(reason, 180)} · Transaksi final tidak dihapus, diproses lewat persetujuan Owner`,
      amount,
      requestedBy: role === 'owner' ? 'Ibu Ratu (Owner)' : 'Admin Sari',
      status: 'Pending',
      createdAt: formatTimeNowWib(),
      relatedRef: receiptNo,
    };
    setApprovals((prev) => [req, ...prev]);
    appendAudit('REFUND_REQUESTED', receiptNo, `Nominal Rp${amount} · Alasan: ${reason}`);
    notify('warning', `Permintaan refund ${receiptNo} dikirim ke antrean persetujuan Owner.`);
  };

  const submitCustomerQuestion = (customerName: string, contact: string, topic: string, message: string) => {
    if (isOffline) {
      return { ok: false, error: 'Mode offline aktif — pertanyaan memerlukan koneksi internet.' };
    }
    const now = Date.now();
    if (now - lastQaTimestamp < 4000) {
      return { ok: false, error: 'Mohon tunggu beberapa detik sebelum mengirim pertanyaan berikutnya (rate limit).' };
    }
    setLastQaTimestamp(now);
    const cleanMsg = sanitizePlainText(message, 400);
    if (cleanMsg.length < 5) {
      return { ok: false, error: 'Tuliskan pertanyaan minimal 5 karakter.' };
    }
    const conv: QaConversation = {
      id: createIdempotencyKey('qa'),
      customerName: sanitizePlainText(customerName || 'Tamu Website', 60),
      customerContact: sanitizePlainText(contact || 'Sesi Website', 60),
      topic: sanitizePlainText(topic || 'Pertanyaan Layanan', 80),
      status: 'New',
      createdAt: formatTimeNowWib(),
      messages: [
        {
          id: createIdempotencyKey('msg'),
          senderRole: 'customer',
          senderName: sanitizePlainText(customerName || 'Tamu Website', 60),
          text: cleanMsg,
          timestamp: formatTimeNowWib().split('·')[1]?.trim() ?? 'Baru saja',
        },
      ],
    };
    setQaList((prev) => [conv, ...prev]);
    notify('success', 'Pertanyaan terkirim ke Inbox Staf. Kami akan membalas pada jam operasional.');
    return { ok: true };
  };

  const replyQaConversation = (qaId: string, replyText: string) => {
    const clean = sanitizePlainText(replyText, 500);
    if (!clean) return;
    setQaList((prev) =>
      prev.map((q) =>
        q.id !== qaId
          ? q
          : {
              ...q,
              status: 'Replied',
              messages: [
                ...q.messages,
                {
                  id: createIdempotencyKey('msg'),
                  senderRole: 'staff',
                  senderName: q.assignedStaffName ? `${q.assignedStaffName}` : 'Admin Aurelia',
                  text: clean,
                  timestamp: formatTimeNowWib().split('·')[1]?.trim() ?? 'Baru saja',
                },
              ],
            }
      )
    );
    appendAudit('QA_REPLIED', qaId, 'Balasan staf terkirim ke percakapan pelanggan');
    notify('success', 'Balasan terkirim ke pelanggan.');
  };

  const assignQaStaff = (qaId: string, staffId: string, status?: QaStatus) => {
    const chosen = staff.find((s) => s.id === staffId);
    setQaList((prev) =>
      prev.map((q) =>
        q.id !== qaId
          ? q
          : {
              ...q,
              assignedStaffId: chosen?.id ?? q.assignedStaffId,
              assignedStaffName: chosen?.publicName ?? q.assignedStaffName,
              status: status ?? 'Assigned',
            }
      )
    );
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
            actor: 'Admin Sari',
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
        requestedBy: 'Admin Sari',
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
        actor: role === 'owner' ? 'Ibu Ratu (Owner)' : 'Admin Sari',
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
      recordedBy: role === 'owner' ? 'Ibu Ratu (Owner)' : 'Admin Sari',
      status: role === 'owner' ? 'Approved' : 'Pending Approval',
    };
    setExpenses((prev) => [exp, ...prev]);
    appendAudit('EXPENSE_RECORDED', exp.receiptRef, `${category} · Rp${amount}`);
    notify('success', 'Catatan pengeluaran berhasil disimpan.');
  };

  const resolveApproval = (approvalId: string, decision: 'Approved' | 'Rejected') => {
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
    notify(decision === 'Approved' ? 'success' : 'info', `${item.title} telah ${decision === 'Approved' ? 'disetujui' : 'ditolak'}.`);
  };

  const cycleGoLiveStatus = (id: string) => {
    if (role !== 'owner') {
      notify('error', 'Hanya Owner yang dapat memverifikasi kesiapan Go-Live.');
      return;
    }
    setGoLiveChecks((prev) =>
      prev.map((g) => {
        if (g.id !== id) return g;
        const next: GoLiveCheckItem['status'] =
          g.status === 'Terverifikasi' ? 'Wajib Verifikasi' : 'Terverifikasi';
        return { ...g, status: next };
      })
    );
    appendAudit('GOLIVE_CHECK_UPDATED', id, 'Status verifikasi data produksi diperbarui Owner');
  };

  const enablePushNotifications = () => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().finally(() => {
        setPushEnabled(true);
        notify('success', 'Pengingat jadwal H-1 & H-2 jam diaktifkan untuk perangkat ini.');
      });
    } else {
      setPushEnabled(true);
      notify('success', 'Preferensi pengingat jadwal (in-app & Web Push fallback) diaktifkan.');
    }
  };

  const value = useMemo<BeautyFlowContextValue>(
    () => ({
      role,
      setRole,
      isOffline,
      simulatedOffline,
      setSimulatedOffline,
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
      assignStaffToBooking,
      updateTreatmentAndConsent,
      completePosCheckout,
      requestRefundOrVoid,
      qaList,
      submitCustomerQuestion,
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
      vouchers,
      reviews,
      submitReview,
      expenses,
      addExpense,
      approvals,
      resolveApproval,
      auditLogs,
      goLiveChecks,
      cycleGoLiveStatus,
      pushEnabled,
      enablePushNotifications,
      toasts,
      dismissToast,
      notify,
    }),
    [
      role,
      isOffline,
      simulatedOffline,
      settings,
      services,
      staff,
      rooms,
      bookings,
      qaList,
      inventory,
      suppliers,
      purchaseOrders,
      stockMovements,
      transactions,
      loyalty,
      vouchers,
      reviews,
      expenses,
      approvals,
      auditLogs,
      goLiveChecks,
      pushEnabled,
      toasts,
    ]
  );

  return <BeautyFlowContext.Provider value={value}>{children}</BeautyFlowContext.Provider>;
}

export function useBeautyFlow() {
  const ctx = useContext(BeautyFlowContext);
  if (!ctx) throw new Error('useBeautyFlow must be used inside BeautyFlowProvider');
  return ctx;
}
