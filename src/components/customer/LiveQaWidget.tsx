import React, { useState } from 'react';
import { MessageCircle, Send, X, Clock, ShieldAlert } from 'lucide-react';
import { useBeautyFlow } from '../../store/BeautyFlowContext';
import { StatusBadge } from '../ui/StatusBadge';

export function LiveQaWidget({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { qaList, settings, submitCustomerQuestion } = useBeautyFlow();
  const [name, setName] = useState('Rina Kartika');
  const contact = 'rina.kartika@example.com';
  const [topic, setTopic] = useState('Konsultasi Layanan');
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const latestThread = qaList.find((q) => q.customerName === 'Rina Kartika') ?? qaList[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = submitCustomerQuestion(name, contact, topic, text);
    if (!res.ok) {
      setError(res.error ?? 'Gagal mengirim pertanyaan.');
      return;
    }
    setText('');
  };

  return (
    <aside
      aria-label="Widget Tanya Staf Live Q&A"
      className="fixed right-4 bottom-20 z-40 flex w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-[#E8DFD7] bg-white shadow-2xl sm:right-6 sm:bottom-20"
    >
      <div className="flex items-start justify-between gap-3 bg-[#463735] px-4 py-3.5 text-white">
        <div>
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-[#E8C9C9]" />
            <h2 className="text-sm font-semibold">Tanya Staf {settings.brandName.split(' ')[0]}</h2>
            {latestThread && <StatusBadge tone="rose">{latestThread.status}</StatusBadge>}
          </div>
          <p className="mt-1 flex items-center gap-1 text-[11px] text-[#E8DFD7]">
            <Clock className="h-3 w-3" />
            Jam layanan: {settings.qaServiceHours} · Est. {settings.qaEstimatedResponse}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup widget tanya staf"
          className="rounded-lg p-1 text-[#E8DFD7] hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-[#EFE6DC] bg-[#FBF5EA] px-4 py-2 text-[11px] text-[#7A5422]">
        <span className="flex items-center gap-1.5">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          Staf hanya memberikan informasi layanan &amp; perawatan non-medis. Keluhan medis diarahkan ke tenaga kesehatan.
        </span>
      </div>

      <div className="max-h-60 space-y-2.5 overflow-y-auto bg-[#FAF7F4] p-4">
        {latestThread?.messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.senderRole === 'customer' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                m.senderRole === 'customer'
                  ? 'bg-[#F7ECEE] text-[#463735]'
                  : 'border border-[#E8DFD7] bg-white text-[#463735]'
              }`}
            >
              <p className="mb-1 text-[10px] font-semibold text-[#7C6B68]">
                {m.senderName} · {m.timestamp}
              </p>
              <p>{m.text}</p>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5 border-t border-[#EFE6DC] bg-white p-3.5">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="qa-name" className="sr-only">
              Nama Anda
            </label>
            <input
              id="qa-name"
              name="qa_name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama Anda"
              required
              className="w-full rounded-lg border border-[#E8DFD7] px-2.5 py-1.5 text-xs text-[#463735]"
            />
          </div>
          <div>
            <label htmlFor="qa-topic" className="sr-only">
              Topik Pertanyaan
            </label>
            <input
              id="qa-topic"
              name="qa_topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Topik layanan"
              required
              className="w-full rounded-lg border border-[#E8DFD7] px-2.5 py-1.5 text-xs text-[#463735]"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="qa-msg" className="sr-only">
            Tulis pertanyaan Anda
          </label>
          <input
            id="qa-msg"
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
            placeholder="Tulis pertanyaan layanan Anda..."
            required
            className="min-h-[40px] flex-1 rounded-xl border border-[#E8DFD7] px-3 py-2 text-xs text-[#463735]"
          />
          <button
            type="submit"
            aria-label="Kirim pertanyaan"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#B97883] text-white transition-colors hover:bg-[#A46570]"
          >
            <Send className="h-4 w-4" />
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
