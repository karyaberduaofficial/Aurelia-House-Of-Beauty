import React, { useState } from 'react';
import { AlertTriangle, PackagePlus, SlidersHorizontal } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { formatIdr } from '../../utils/format';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ModalDialog } from '../../components/ui/ModalDialog';

export function AdminInventoryPage() {
  const {
    inventory,
    suppliers,
    purchaseOrders,
    stockMovements,
    services,
    createPurchaseOrder,
    receivePurchaseOrder,
    adjustStock,
  } = useBeautyFlow();

  const [tab, setTab] = useState<'all' | 'treatment' | 'retail' | 'low'>('all');
  const [poOpen, setPoOpen] = useState(false);
  const [adjOpen, setAdjOpen] = useState(false);

  const [poSupplier, setPoSupplier] = useState(suppliers[0].name);
  const [poProductId, setPoProductId] = useState(inventory[0].id);
  const [poQty, setPoQty] = useState(15);

  const [adjProductId, setAdjProductId] = useState(inventory[1].id);
  const [adjDelta, setAdjDelta] = useState(-2);
  const [adjReason, setAdjReason] = useState('Kemasan rusak saat pengecekan gudang');
  const [adjError, setAdjError] = useState<string | null>(null);

  const lowStockItems = inventory.filter((p) => p.stock <= p.minStock);
  const nearExpiryItems = inventory.filter((p) => p.expiryDate <= '2027-02-01');

  const filtered = inventory.filter((p) => {
    if (tab === 'treatment') return p.category === 'Bahan Treatment';
    if (tab === 'retail') return p.category === 'Produk Retail';
    if (tab === 'low') return p.stock <= p.minStock;
    return true;
  });

  const facialBom = services.find((s) => s.id === 'svc-hydrating-facial')?.bom ?? [];

  const handleCreatePo = (e: React.FormEvent) => {
    e.preventDefault();
    createPurchaseOrder(poSupplier, poProductId, poQty);
    setPoOpen(false);
  };

  const handleAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    setAdjError(null);
    const res = adjustStock(adjProductId, adjDelta, adjReason);
    if (!res.ok) {
      setAdjError(res.error ?? 'Penyesuaian ditolak.');
      return;
    }
    setAdjOpen(false);
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8DFD7] bg-white px-6 py-4">
        <div>
          <h1 className="text-lg font-bold text-[#463735]">
            Inventory, Supplier, Purchase Order &amp; Resep Bahan (BOM)
          </h1>
          <p className="text-xs text-[#7C6B68]">
            Pengendalian stok bahan treatment &amp; retail · Pengurangan BOM idempotent 1x per treatment
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAdjOpen(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E8DFD7] bg-white px-3.5 text-xs font-semibold text-[#463735] hover:bg-[#FAF7F4]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Penyesuaian Stok
          </button>
          <button
            type="button"
            onClick={() => setPoOpen(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#B97883] px-3.5 text-xs font-semibold text-white hover:bg-[#A46570]"
          >
            <PackagePlus className="h-3.5 w-3.5" /> Buat Purchase Order
          </button>
        </div>
      </header>

      <div className="space-y-5 p-6">
        {/* Alert Strip (Matches Screen 10) */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#F0CFD4] bg-[#FBEFEF] px-4 py-3 text-xs text-[#A83A4A]">
            <span className="font-semibold">
              ● {lowStockItems.length} Produk Mencapai Batas Stok Minimum — Segera buat Purchase Order
            </span>
            <button
              type="button"
              onClick={() => setTab('low')}
              className="rounded-lg border border-[#A83A4A] bg-white px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap"
            >
              Filter Menipis
            </button>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#F1D9B3] bg-[#FDF5E8] px-4 py-3 text-xs text-[#A66B24]">
            <span className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {nearExpiryItems.length} Batch Mendekati Kedaluwarsa (&lt;30 hari) — Produk expired terkunci otomatis
            </span>
          </div>
        </div>

        {/* Main Inventory Table */}
        <section className="overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0E9E2] px-5 py-3.5">
            <div>
              <h2 className="text-sm font-bold text-[#463735]">Daftar Produk Retail &amp; Bahan Treatment</h2>
              <p className="text-[11px] text-[#7C6B68]">Stok tidak boleh negatif · Seluruh pergerakan masuk ke ledger</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'all', label: `Semua (${inventory.length})` },
                { key: 'treatment', label: 'Bahan Treatment' },
                { key: 'retail', label: 'Produk Retail' },
                { key: 'low', label: `Stok Menipis (${lowStockItems.length})` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key as typeof tab)}
                  className={`rounded-lg border px-3 py-1 text-[11px] font-semibold ${
                    tab === t.key
                      ? 'border-[#E8C9CE] bg-[#F7ECEE] text-[#9A5562]'
                      : 'border-[#E8DFD7] bg-white text-[#7C6B68]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="table-scroll-region" tabIndex={0} role="region" aria-label="Tabel stok inventory">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E8DFD7] bg-[#FBF9F7] text-[10.5px] text-[#7C6B68] uppercase">
                  <th className="px-4 py-2.5">SKU</th>
                  <th className="px-4 py-2.5">Nama Item</th>
                  <th className="px-4 py-2.5">Kategori</th>
                  <th className="px-4 py-2.5 text-right">Harga Modal</th>
                  <th className="px-4 py-2.5 text-right">Harga Jual</th>
                  <th className="px-4 py-2.5 text-right">Stok</th>
                  <th className="px-4 py-2.5 text-right">Batas Min</th>
                  <th className="px-4 py-2.5">Kedaluwarsa</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E9E2]">
                {filtered.map((p) => {
                  const isLow = p.stock <= p.minStock;
                  const isNearExp = p.expiryDate <= '2027-02-01';
                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[#7C6B68]">{p.sku}</td>
                      <td className="px-4 py-2.5 font-bold text-[#463735]">{p.name}</td>
                      <td className="px-4 py-2.5 text-[#6B5A57]">{p.category}</td>
                      <td className="px-4 py-2.5 text-right">{formatIdr(p.costPrice)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">
                        {p.sellPrice ? formatIdr(p.sellPrice) : '—'}
                      </td>
                      <td className={`px-4 py-2.5 text-right font-bold ${isLow ? 'text-[#A83A4A]' : ''}`}>
                        {p.stock} {p.unit}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[#7C6B68]">
                        {p.minStock} {p.unit}
                      </td>
                      <td className={`px-4 py-2.5 ${isNearExp ? 'font-semibold text-[#A66B24]' : ''}`}>
                        {p.expiryDate}
                      </td>
                      <td className="px-4 py-2.5">
                        {isLow ? (
                          <StatusBadge tone="red">Stok Menipis</StatusBadge>
                        ) : isNearExp ? (
                          <StatusBadge tone="amber">Dekat Expired</StatusBadge>
                        ) : (
                          <StatusBadge tone="green">Aman</StatusBadge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bottom 2-Column Split: Supplier/PO + BOM & Stock Ledger */}
        <div className="grid gap-5 xl:grid-cols-12">
          <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 xl:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#463735]">Supplier &amp; Purchase Order (PO)</h2>
              <span className="text-xs font-semibold text-[#B97883]">{suppliers.length} Supplier Aktif</span>
            </div>
            <div className="mt-3 space-y-2.5">
              {purchaseOrders.map((po) => (
                <div
                  key={po.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F0E9E2] bg-[#FBF9F7] p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#463735]">
                      {po.poNumber} · {po.supplierName}
                    </p>
                    <p className="text-[11px] text-[#7C6B68]">
                      {po.itemsSummary} · Total {formatIdr(po.totalCost)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone={po.status === 'Diterima' ? 'green' : 'blue'}>{po.status}</StatusBadge>
                    {po.status !== 'Diterima' && (
                      <button
                        type="button"
                        onClick={() => receivePurchaseOrder(po.id)}
                        className="rounded-lg bg-[#B97883] px-3 py-1.5 text-[11px] font-semibold text-white whitespace-nowrap hover:bg-[#A46570]"
                      >
                        Terima Barang
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 rounded-xl border border-[#E9D9BD] bg-[#FBF5EA] px-3 py-2 text-[11px] text-[#7A5422]">
              <strong>Aturan Tata Kelola:</strong> Penyesuaian stok bernilai di atas Rp500.000 otomatis memerlukan persetujuan Owner.
            </p>
          </section>

          <section className="rounded-2xl border border-[#E8DFD7] bg-white p-5 xl:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#463735]">Resep Bahan (BOM) &amp; Log Pergerakan Stok</h2>
              <StatusBadge tone="green">Idempotent · 1x/Treatment</StatusBadge>
            </div>
            <div className="mt-3 rounded-xl border border-[#E8C9CE] bg-[#FFFDFD] p-3 text-xs">
              <p className="font-bold text-[#463735]">Resep Layanan: Hydrating Facial (75 mnt)</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {facialBom.map((b) => (
                  <span
                    key={b.productId}
                    className="rounded-lg border border-[#E8DFD7] bg-[#FBF9F7] px-2.5 py-1 text-[11px]"
                  >
                    {b.productName} · <strong>{b.qty} {b.unit}</strong>
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-3 max-h-48 space-y-1.5 overflow-y-auto">
              {stockMovements.slice(0, 6).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#F0E9E2] bg-[#FBF9F7] px-3 py-2 text-[11.5px]"
                >
                  <span className="w-24 shrink-0 text-[10.5px] text-[#7C6B68]">{m.timestamp}</span>
                  <span className="flex-1 truncate text-[#463735]">
                    <strong>{m.type}</strong> · {m.productName} ({m.reference})
                  </span>
                  <span className={`font-bold ${m.delta < 0 ? 'text-[#A83A4A]' : 'text-[#2F7D57]'}`}>
                    {m.delta > 0 ? `+${m.delta}` : m.delta} {m.unit}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Create PO Modal */}
      <ModalDialog open={poOpen} onClose={() => setPoOpen(false)} title="Buat Purchase Order (PO)" maxWidthClass="max-w-md">
        <form onSubmit={handleCreatePo} className="space-y-3 text-xs">
          <div>
            <label htmlFor="po-sup" className="block font-semibold">Supplier</label>
            <select
              id="po-sup"
              value={poSupplier}
              onChange={(e) => setPoSupplier(e.target.value)}
              className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.name}>{s.name} ({s.city})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="po-prd" className="block font-semibold">Produk / Bahan</label>
            <select
              id="po-prd"
              value={poProductId}
              onChange={(e) => setPoProductId(e.target.value)}
              className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
            >
              {inventory.map((p) => (
                <option key={p.id} value={p.id}>{p.name} (Stok: {p.stock} {p.unit})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="po-qty" className="block font-semibold">Jumlah Pesanan</label>
            <input
              id="po-qty"
              type="number"
              min={1}
              value={poQty}
              onChange={(e) => setPoQty(Number(e.target.value))}
              className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
            />
          </div>
          <button type="submit" className="min-h-[42px] w-full rounded-xl bg-[#B97883] font-semibold text-white">
            Terbitkan Purchase Order
          </button>
        </form>
      </ModalDialog>

      {/* Stock Adjustment Modal */}
      <ModalDialog open={adjOpen} onClose={() => setAdjOpen(false)} title="Penyesuaian Stok Berjejak Audit" maxWidthClass="max-w-md">
        <form onSubmit={handleAdjust} className="space-y-3 text-xs">
          <div>
            <label htmlFor="adj-prd" className="block font-semibold">Item</label>
            <select
              id="adj-prd"
              value={adjProductId}
              onChange={(e) => setAdjProductId(e.target.value)}
              className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
            >
              {inventory.map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.stock} {p.unit})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="adj-delta" className="block font-semibold">Perubahan (+/-)</label>
            <input
              id="adj-delta"
              type="number"
              value={adjDelta}
              onChange={(e) => setAdjDelta(Number(e.target.value))}
              className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="adj-reason" className="block font-semibold">Alasan Wajib</label>
            <input
              id="adj-reason"
              type="text"
              required
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              className="mt-1 min-h-[40px] w-full rounded-xl border border-[#E8DFD7] px-3 text-sm"
            />
          </div>
          {adjError && <p role="alert" className="text-[#A83A4A]">{adjError}</p>}
          <button type="submit" className="min-h-[42px] w-full rounded-xl bg-[#B97883] font-semibold text-white">
            Simpan Penyesuaian Stok
          </button>
        </form>
      </ModalDialog>
    </>
  );
}
