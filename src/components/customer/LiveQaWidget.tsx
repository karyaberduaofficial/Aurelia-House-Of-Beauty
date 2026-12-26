import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Clock,
  Loader2,
  MessageCircle,
  RefreshCw,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { useAuth } from '../../store/AuthContext';
import { StatusBadge } from '../ui/StatusBadge';

const QUICK_PROMPTS = [
  'Info harga & durasi Hydrating Facial?',
  'Bagaimana cara booking & aturan pilih staf?',
  'Lokasi & jam buka Bukit Cimanggu?',
  'Apakah Full Hair Color perlu konsultasi dulu?',
];

export function LiveQaWidget({ open, onClose }: { open: boolean; onClose: () => void }) {
  const {
    qaList,
    activeCustomerThreadId,
    isStaffTyping,
    settings,
    sendCustomerChatMessage,
    retryCustomerChatMessage,
  } = useBeautyFlow();
  const { user } = useAuth();

  const [name, setName] = useState(user?.name ?? 'Pelanggan Aurelia');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeThread =
    qaList.find((q) => q.id === activeCustomerThreadId) ?? qaList[0];

  useEffect(() => {
    if (user?.name) setName(user.name);
  }, [user?.name]);

  useEffect(() => {
    if (open) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, activeThread?.messages.length, isStaffTyping]);

  if (!open) return null;

  const submitText = async (msgText: string) => {
    setError(null);
    setSending(true);
    const res = await sendCustomerChatMessage(
      name,
      user?.email ?? 'Sesi Website',
      'Tanya Staf Aurelia',
      msgText
    );
    setSending(false);
    if (!res.ok) {
      setError(res.error ?? 'Pesan gagal dikirim.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setText('');
    await submitText(trimmed);
  };

  const renderStatus = (status?: string) => {
    if (status === 'sending') return <span className="inline-flex items-center gap-0.5 text-[10px] text-[#7C6B68]"><Loader2 className="h-2.5 w-2.5 animate-spin" /> Mengirim</span>;
    if (status === 'sent') return <span className="inline-flex items-center gap-0.5 text-[10px] text-[#7C6B68]"><Check className="h-2.5 w-2.5" /> Terkirim</span>;
    if (status === 'delivered') return <span className="inline-flex items-center gap-0.5 text-[10px] text-[#7C6B68]"><CheckCheck className="h-2.5 w-2.5" /> Diterima</span>;
    if (status === 'read') return <span className="inline-flex items-center gap-0.5 text-[10px] text-[#2F7D57]"><CheckCheck className="h-2.5 w-2.5" /> Dibaca</span>;
    return null;
  };

  return (
    <aside
      aria-label="Chat Tanya Staf Aurelia"
      className="fixed right-3 bottom-20 z-40 flex h-[520px] max-h-[calc(100dvh-7rem)] w-[calc(100vw-1.5rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white shadow-2xl sm:right-6 sm:bottom-20"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 bg-[#463735] px-4 py-3.5 text-white">
        <div>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            <MessageCircle className="h-4 w-4 text-[#E8C9C9]" />
            <h2 className="text-sm font-semibold">Tanya Staf Aurelia</h2>
            {activeThread && <StatusBadge tone="rose">{activeThread.status}</StatusBadge>}
          </div>
          <p className="mt-1 flex items-center gap-1 text-[11px] text-[#E8DFD7]">
            <Clock className="h-3 w-3" />
            Jam layanan: {settings.qaServiceHours} · {settings.qaEstimatedResponse}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup chat Tanya Staf Aurelia"
          className="rounded-lg p-1 text-[#E8DFD7] hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Non-Medical Notice */}
      <div className="border-b border-[#EFE6DC] bg-[#FBF5EA] px-4 py-2 text-[11px] text-[#7A5422]">
        <span className="flex items-center gap-1.5">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          Staf memberikan informasi layanan &amp; perawatan non-medis. Keluhan medis diarahkan ke tenaga kesehatan.
        </span>
      </div>

      {/* Live Messages Feed */}
      <div
        role="log"
        aria-live="polite"
        className="flex-1 space-y-3 overflow-y-auto bg-[#FAF7F4] p-4"
      >
        {activeThread?.messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.senderRole === 'customer' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                m.senderRole === 'customer'
                  ? 'rounded-br-sm bg-[#F7ECEE] text-[#463735]'
                  : 'rounded-bl-sm border border-[#E8DFD7] bg-white text-[#463735]'
              }`}
            >
              <p className="mb-1 text-[10px] font-semibold text-[#7C6B68]">
                {m.senderName} · {m.timestamp}
              </p>
              <p>{m.text}</p>

              {m.senderRole === 'customer' && (
                <div className="mt-1.5 flex items-center justify-end gap-2">
                  {m.deliveryStatus === 'failed' && m.clientMessageId ? (
                    <button
                      type="button"
                      onClick={() => retryCustomerChatMessage(activeThread.id, m.clientMessageId!)}
                      className="inline-flex items-center gap-1 rounded-md bg-[#FBEFEF] px-2 py-0.5 text-[10.5px] font-semibold text-[#A83A4A] hover:bg-[#F5DADA]"
                    >
                      <RefreshCw className="h-2.5 w-2.5" /> Gagal · Coba Lagi
                    </button>
                  ) : (
                    renderStatus(m.deliveryStatus)
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {/* Typing / Processing Indicator */}
        {isStaffTyping && (
          <div className="flex items-start">
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-[#E8DFD7] bg-white px-3.5 py-2.5 text-xs text-[#7C6B68]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B97883]" />
              <span>Staf Aurelia sedang menyiapkan jawaban...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts */}
      <div className="flex gap-1.5 overflow-x-auto border-t border-[#EFE6DC] bg-[#FAF7F4] px-3 py-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={sending || isStaffTyping}
            onClick={() => submitText(q)}
            className="shrink-0 rounded-full border border-[#E8C9CE] bg-white px-2.5 py-1 text-[10.5px] font-medium text-[#6B5A57] transition-colors hover:bg-[#F7ECEE] hover:text-[#463735] disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="space-y-2 border-t border-[#EFE6DC] bg-white p-3">
        <div className="flex items-center gap-2">
          <label htmlFor="qa-msg-input" className="sr-only">
            Tulis pertanyaan Anda
          </label>
          <input
            id="qa-msg-input"
            name="qa_message"
            type="text"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.nativeEvent.isComposing) {
                e.preventDefault();
              }
            }}
            placeholder="Ketik pertanyaan layanan, harga, atau jadwal..."
            required
            className="min-h-[42px] flex-1 rounded-xl border border-[#E8DFD7] px-3.5 text-xs text-[#463735]"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            aria-label="Kirim pesan"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B97883] text-white transition-colors hover:bg-[#A46570] disabled:opacity-50"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </div>
        {error && (
          <p role="alert" className="text-[11px] font-medium text-[#A83A4A]">
            {error}
          </p>
        )}
      </form>
    </aside>
  );
}
