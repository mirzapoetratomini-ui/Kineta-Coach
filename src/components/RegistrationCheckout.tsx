import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Mail,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  CheckoutReceipt,
  ExperienceLevel,
  FitnessGoal,
  MembershipPlan,
  MembershipPlanId,
  PaymentMethod,
} from '../types/gym';

interface RegistrationCheckoutProps {
  plans: MembershipPlan[];
  initialPlanId: MembershipPlanId;
  onSuccessGoToLogin: (prefillEmail: string, prefillCode: string) => void;
  onBackHome: () => void;
}

const GOALS: FitnessGoal[] = [
  'Turun Berat Badan',
  'Tambah Massa Otot',
  'Body Recomposition',
  'Kebugaran & Stamina',
];

const LEVELS: ExperienceLevel[] = ['Pemula', 'Menengah', 'Lanjutan'];

const PAYMENT_METHODS: { id: PaymentMethod; desc: string }[] = [
  { id: 'QRIS Instan', desc: 'Scan cepat via aplikasi bank atau e-wallet' },
  { id: 'Virtual Account BCA', desc: 'Verifikasi otomatis nomor VA BCA' },
  { id: 'Virtual Account Mandiri', desc: 'Transfer langsung Livin by Mandiri' },
  { id: 'GoPay / OVO', desc: 'Pembayaran instan dompet digital' },
];

export function RegistrationCheckout({
  plans,
  initialPlanId,
  onSuccessGoToLogin,
  onBackHome,
}: RegistrationCheckoutProps) {
  const [step, setStep] = useState<'register' | 'payment' | 'email-sent'>('register');
  const [planId, setPlanId] = useState<MembershipPlanId>(initialPlanId);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('28');
  const [heightCm, setHeightCm] = useState('170');
  const [weightKg, setWeightKg] = useState('68');
  const [targetWeightKg, setTargetWeightKg] = useState('74');
  const [goal, setGoal] = useState<FitnessGoal>('Tambah Massa Otot');
  const [level, setLevel] = useState<ExperienceLevel>('Menengah');

  const selectedPlan = plans.find((p) => p.id === planId) || plans[0];
  const minPayment = Math.max(0, selectedPlan?.priceIdr ?? 0);
  const isFreePlan = minPayment === 0;

  const [method, setMethod] = useState<PaymentMethod>(
    isFreePlan ? 'Akses Gratis Instan' : 'QRIS Instan',
  );
  const [amountInput, setAmountInput] = useState(String(minPayment));

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<CheckoutReceipt | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  function handleFillSample() {
    setName('Rizky Mahendra');
    setEmail('rizky.mahendra@gmail.com');
    setPhone('081288991122');
    setAge('28');
    setHeightCm('172');
    setWeightKg('68');
    setTargetWeightKg('74');
    setGoal('Tambah Massa Otot');
    setLevel('Menengah');
    setError(null);
  }

  function handleContinueToPayment(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Mohon isi nama lengkap Anda.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Alamat email tidak valid. Kode akses akan dikirim ke email ini.');
      return;
    }
    if (phone.trim().length < 8) {
      setError('Mohon masukkan nomor WhatsApp aktif.');
      return;
    }
    if (isFreePlan) {
      setAmountInput('0');
      setMethod('Akses Gratis Instan');
    }
    setStep('payment');
  }

  async function handleConfirmPayment() {
    setError(null);
    const parsedAmount = isFreePlan ? 0 : Number(amountInput);
    if (!Number.isFinite(parsedAmount) || parsedAmount < minPayment) {
      setError(`Minimal nominal pendaftaran adalah Rp ${minPayment.toLocaleString('id-ID')}.`);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.checkout({
        name,
        email,
        phone,
        age: Number(age),
        heightCm: Number(heightCm),
        weightKg: Number(weightKg),
        targetWeightKg: Number(targetWeightKg),
        goal,
        level,
        planId,
        method: isFreePlan ? 'Akses Gratis Instan' : method,
        amountIdr: parsedAmount,
      });
      setReceipt(res.receipt);
      setStep('email-sent');
    } catch (err: any) {
      setError(err?.message || 'Aktivasi akun gagal diproses. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  }

  return (
    <div className="max-w-3xl mx-auto pb-24 md:pb-16 pt-2">
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={() => (step === 'payment' ? setStep('register') : onBackHome())}
          className="min-h-[44px] px-3 py-2 rounded-xl hover:bg-slate-200/60 text-slate-700 text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{step === 'payment' ? 'Ubah Data Diri' : 'Kembali ke Beranda'}</span>
        </button>

        <div className="text-xs text-slate-500 font-medium tabular-nums">
          {step === 'register' && 'Langkah 1 dari 3 · Pendaftaran'}
          {step === 'payment' && (isFreePlan ? 'Langkah 2 dari 3 · Aktivasi Gratis' : 'Langkah 2 dari 3 · Pembayaran')}
          {step === 'email-sent' && 'Langkah 3 dari 3 · Akses Terkirim'}
        </div>
      </div>

      {/* STEP 1: REGISTRATION */}
      {step === 'register' && (
        <form
          onSubmit={handleContinueToPayment}
          className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                Pendaftaran Member Gratis
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Data tubuh digunakan untuk menghitung target kalori, protein, dan program latihan beban Anda.
              </p>
            </div>
            <button
              type="button"
              onClick={handleFillSample}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Isi Contoh Data
            </button>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Single Active Service Summary */}
          {selectedPlan && (
            <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-emerald-700">Akses Member Penuh</p>
                <p className="font-display font-bold text-base text-slate-900">
                  {selectedPlan.name}
                </p>
                <p className="text-xs text-slate-600">{selectedPlan.tagline}</p>
              </div>
              <div className="sm:text-right shrink-0">
                <p className="font-display font-bold text-lg text-emerald-700 tabular-nums">
                  {isFreePlan ? 'GRATIS · Rp 0' : `Rp ${selectedPlan.priceIdr.toLocaleString('id-ID')}`}
                  {!isFreePlan && <span className="text-xs font-normal text-slate-600"> / bulan</span>}
                </p>
                <p className="text-[11px] text-emerald-700 font-medium">
                  {isFreePlan ? 'Tanpa biaya · Langsung aktif via email' : `Minimal Rp ${minPayment.toLocaleString('id-ID')}`}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Nama Lengkap</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Rizky Mahendra"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Email Aktif (Penerima Kode Akses)
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Nomor WhatsApp</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Usia (Tahun)</label>
              <input
                type="number"
                min={14}
                max={85}
                required
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Tinggi Badan (cm)
              </label>
              <input
                type="number"
                min={120}
                max={230}
                required
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Berat (kg)</label>
                <input
                  type="number"
                  step="0.5"
                  min={35}
                  max={250}
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">Target (kg)</label>
                <input
                  type="number"
                  step="0.5"
                  min={35}
                  max={250}
                  required
                  value={targetWeightKg}
                  onChange={(e) => setTargetWeightKg(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Tujuan Utama</label>
            <div className="grid grid-cols-2 gap-2">
              {GOALS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGoal(g)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium text-left transition-colors cursor-pointer ${
                    goal === g
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Pengalaman Latihan</label>
            <div className="grid grid-cols-3 gap-2">
              {LEVELS.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setLevel(lv)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    level === lv
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {lv}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>{isFreePlan ? 'Lanjut ke Aktivasi Gratis' : 'Lanjut ke Pembayaran'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      )}

      {/* STEP 2: FREE ACTIVATION OR PAYMENT */}
      {step === 'payment' && selectedPlan && (
        <div className="bg-white border border-slate-200 rounded-3xl p-5 sm:p-8 space-y-6">
          <div className="pb-4 border-b border-slate-100">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {isFreePlan ? 'Konfirmasi Aktivasi Member Gratis' : 'Checkout & Pembayaran'}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {isFreePlan
                ? 'Aplikasi Kineta Coach gratis 100%. Kode akses login akan langsung diterbitkan ke '
                : 'Selesaikan pembayaran untuk langsung menerbitkan hak akses ke '}
              <span className="font-semibold text-slate-900">{email}</span>.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Paket Dipilih</span>
              <span className="font-semibold text-slate-900">{selectedPlan.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Member</span>
              <span className="text-slate-900">
                {name} · {goal}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Biaya Aplikasi</span>
              <span className="font-mono tabular-nums text-emerald-700 font-semibold">
                Rp 0 (Gratis)
              </span>
            </div>

            {!isFreePlan && (
              <div className="pt-2.5 border-t border-slate-200 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Nominal (Minimal Rp {minPayment.toLocaleString('id-ID')})
                  </label>
                </div>
                <input
                  type="number"
                  min={minPayment}
                  step={5000}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white font-mono text-base font-bold text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            )}

            <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-900">Total Biaya</span>
              <span className="font-display text-xl font-bold text-emerald-700 tabular-nums">
                {isFreePlan
                  ? 'GRATIS · Rp 0'
                  : `Rp ${Math.max(0, Number(amountInput) || 0).toLocaleString('id-ID')}`}
              </span>
            </div>
          </div>

          {isFreePlan ? (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                Akses Penuh Tanpa Biaya Langganan
              </p>
              <p className="text-sm leading-relaxed">
                Seluruh fitur Virtual Personal Trainer, Upload Foto Bagian Tubuh Tertentu &amp; Lainnya,
                Program Latihan Beban, Pelacak Kalori, dan Pendampingan Coach 1-on-1 terbuka penuh
                secara gratis.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-slate-700">Pilih Metode Pembayaran</p>
                <div className="space-y-2">
                  {PAYMENT_METHODS.map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setMethod(pm.id)}
                      className={`w-full min-h-[56px] p-4 rounded-2xl border flex items-center justify-between text-left transition-colors cursor-pointer ${
                        method === pm.id
                          ? 'border-orange-600 bg-orange-50/60'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <CreditCard className="w-5 h-5 text-slate-700 shrink-0" />
                        <div>
                          <p className="font-semibold text-sm text-slate-900">{pm.id}</p>
                          <p className="text-xs text-slate-500">{pm.desc}</p>
                        </div>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                          method === pm.id ? 'border-orange-600 bg-orange-600 text-white' : 'border-slate-300'
                        }`}
                      >
                        {method === pm.id && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-orange-400 font-medium">{method}</p>
                  <p className="font-mono text-sm tabular-nums">
                    {method === 'QRIS Instan'
                      ? 'NMID: ID1020268849102 · KINETA COACH'
                      : 'VA: 8809-0812-8899-1122'}
                  </p>
                  <p className="text-xs text-slate-400">
                    Tekan tombol konfirmasi di bawah setelah menyelesaikan pembayaran.
                  </p>
                </div>
                <QrCode className="w-10 h-10 text-slate-200 shrink-0" />
              </div>
            </>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirmPayment}
            className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {submitting
                ? 'Mengaktifkan Akun Member...'
                : isFreePlan
                  ? 'Aktifkan Akun Gratis & Kirim Kode Akses'
                  : 'Konfirmasi & Kirim Kode Akses'}
            </span>
          </button>
        </div>
      )}

      {/* STEP 3: EMAIL ACCESS DISPATCHED */}
      {step === 'email-sent' && receipt && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs text-emerald-700 font-semibold">
                  {receipt.amountIdr === 0 ? 'Akun Gratis Aktif' : 'Akses Terverifikasi'} · {receipt.invoiceNumber}
                </p>
                <h1 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
                  Hak Akses Member Terkirim ke Email
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Kami telah mengirimkan detail aktivasi akun dan kode akses ke{' '}
                  <span className="font-semibold text-slate-900">
                    {receipt.emailDispatch.recipientEmail}
                  </span>
                  .
                </p>
              </div>
            </div>

            {/* Digital Email Inbox Preview Card */}
            <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
              <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium truncate">
                  <Mail className="w-4 h-4 text-orange-400 shrink-0" />
                  <span className="truncate">{receipt.emailDispatch.subject}</span>
                </div>
                <span className="text-[11px] text-slate-300 shrink-0">Baru saja</span>
              </div>

              <div className="p-5 space-y-4 text-sm text-slate-700">
                <div className="text-xs text-slate-500">
                  Kepada: {receipt.emailDispatch.recipientName} &lt;
                  {receipt.emailDispatch.recipientEmail}&gt;
                </div>
                <div className="space-y-2 leading-relaxed">
                  {receipt.emailDispatch.bodyLines.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500">Kode Akses Login Member</p>
                    <p className="font-mono text-lg font-bold text-slate-900 tracking-wider mt-0.5">
                      {receipt.emailDispatch.accessCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(receipt.emailDispatch.accessCode)}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedCode ? 'Kode Tersalin' : 'Salin Kode'}</span>
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onSuccessGoToLogin(
                  receipt.emailDispatch.recipientEmail,
                  receipt.emailDispatch.accessCode,
                )
              }
              className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>Lanjut ke Halaman Login Member</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
