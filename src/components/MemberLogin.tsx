import React, { useEffect, useState } from 'react';
import { ArrowRight, Dumbbell, KeyRound, Mail, Shield, UserCheck } from 'lucide-react';
import { api } from '../lib/api';
import { PublicMemberProfile } from '../types/gym';

interface MemberLoginProps {
  prefillEmail?: string;
  prefillCode?: string;
  onAuthenticated: (token: string, member: PublicMemberProfile) => void;
  onGoToRegister: () => void;
  onGoToAdmin: () => void;
  onGoToTrainer: () => void;
}

export function MemberLogin({
  prefillEmail = '',
  prefillCode = '',
  onAuthenticated,
  onGoToRegister,
  onGoToAdmin,
  onGoToTrainer,
}: MemberLoginProps) {
  const [email, setEmail] = useState(prefillEmail);
  const [accessCode, setAccessCode] = useState(prefillCode);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prefillEmail) setEmail(prefillEmail);
    if (prefillCode) setAccessCode(prefillCode);
  }, [prefillEmail, prefillCode]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login(email, accessCode);
      onAuthenticated(res.token, res.member);
    } catch (err: any) {
      setError(err?.message || 'Gagal masuk. Periksa kembali email dan kode akses Anda.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    setDemoLoading(true);
    try {
      const res = await api.demoLogin();
      onAuthenticated(res.token, res.member);
    } catch (err: any) {
      setError(err?.message || 'Gagal membuka akun demo.');
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto pt-4 pb-24 md:pb-16">
      <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-orange-600">Portal Member Terverifikasi</p>
          <h1 className="font-display text-2xl font-bold text-slate-900">Login Member</h1>
          <p className="text-sm text-slate-600">
            Masukkan email terdaftar dan kode akses yang dikirimkan setelah pendaftaran gratis.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Email Member</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Kode Akses dari Email
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
                placeholder="KNT-XXXX-ELI"
                className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-orange-500 text-sm font-mono uppercase tracking-wider"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>{loading ? 'Memeriksa Akses...' : 'Masuk ke Ruang Member'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-5 border-t border-slate-100 space-y-3">
          <button
            type="button"
            disabled={demoLoading}
            onClick={handleDemoLogin}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <UserCheck className="w-4 h-4 text-slate-700" />
            <span>
              {demoLoading
                ? 'Membuka Akun Demo...'
                : 'Coba Langsung dengan Akun Member Demo'}
            </span>
          </button>

          <p className="text-center text-xs text-slate-500">
            Belum memiliki kode akses?{' '}
            <button
              type="button"
              onClick={onGoToRegister}
              className="text-orange-600 font-semibold hover:underline cursor-pointer"
            >
              Daftar & Pilih Paket
            </button>
          </p>

          <div className="pt-2 border-t border-slate-100 space-y-2">
            <button
              type="button"
              onClick={onGoToTrainer}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-orange-200 bg-orange-50/70 hover:bg-orange-100/70 text-orange-800 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Dumbbell className="w-4 h-4 text-orange-600" />
              <span>Masuk sebagai Pelatih (Khusus Training)</span>
            </button>
            <button
              type="button"
              onClick={onGoToAdmin}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Shield className="w-4 h-4 text-slate-500" />
              <span>Masuk ke Laman Admin</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
