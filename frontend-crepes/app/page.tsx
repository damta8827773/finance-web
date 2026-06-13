'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInWithPopup, signInWithRedirect, getRedirectResult, GoogleAuthProvider } from 'firebase/auth';

// ── Firebase ───────────────────────────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyC80W6y97OPM8m6VeiKs_0vt7oCd5HsTi8",
  authDomain: "projectdamta.firebaseapp.com",
  projectId: "projectdamta",
  storageBucket: "projectdamta.firebasestorage.app",
  messagingSenderId: "118530088464",
  appId: "1:118530088464:web:f193173dcc75d7557b7495"
};
if (!getApps().length) initializeApp(firebaseConfig);
const auth = getAuth();
const googleProvider = new GoogleAuthProvider();

// ── Types ──────────────────────────────────────────────────────
interface User { name: string; email: string; picture: string; role: 'owner' | 'employee' }
interface Transaction { id: number; hari: number; bulan: number; tahun: number; pendapatan: number; pengeluaran: number; kategori: string | null; keterangan: string | null; linkFoto: string | null }
interface DayData { hari: number; pendapatan: number; pengeluaran: number }
interface Summary { totalPemasukan: number; totalPengeluaran: number; labaBersih: number }

const rp = (n: number) => 'Rp ' + Math.abs(n).toLocaleString('id-ID');
const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

const fetchT = (url: string, opts: RequestInit = {}, ms = 8000): Promise<Response> => {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { ...opts, signal: ctrl.signal }).finally(() => clearTimeout(id));
};

// ── Bar Chart ──────────────────────────────────────────────────
function BarChart({ data }: { data: DayData[] }) {
  const W = 800, H = 200, pL = 54, pR = 10, pT = 16, pB = 28;
  const cW = W - pL - pR, cH = H - pT - pB;
  const days = 31, gW = cW / days;
  const bW = Math.max((gW - 4) / 2, 2);
  const maxVal = Math.max(...data.flatMap(d => [d.pendapatan, d.pengeluaran]), 1);
  const sy = (v: number) => pT + cH - (v / maxVal) * cH;
  const fmtY = (v: number) =>
    v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}jt`
    : v >= 1_000 ? `${(v / 1_000).toFixed(0)}rb` : `${v}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" aria-label="Grafik keuangan harian">
      {[0, 0.25, 0.5, 0.75, 1].map(pct => {
        const y = pT + pct * cH;
        return (
          <g key={pct}>
            <line x1={pL} y1={y} x2={W - pR} y2={y} stroke="#F1F5F9" strokeWidth="1" />
            <text x={pL - 5} y={y + 4} textAnchor="end" fontSize="9" fill="#CBD5E1">{fmtY(maxVal * (1 - pct))}</text>
          </g>
        );
      })}
      {Array.from({ length: days }, (_, i) => {
        const day = i + 1;
        const d = data.find(x => x.hari === day);
        const gX = pL + i * gW;
        const pH = d ? (d.pendapatan / maxVal) * cH : 0;
        const eH = d ? (d.pengeluaran / maxVal) * cH : 0;
        return (
          <g key={day}>
            {pH > 0 && <rect x={gX + 1} y={sy(d!.pendapatan)} width={bW} height={pH} fill="#6366F1" rx="2" opacity="0.9"><title>Hari {day} · Pemasukan: {rp(d!.pendapatan)}</title></rect>}
            {eH > 0 && <rect x={gX + 1 + bW + 2} y={sy(d!.pengeluaran)} width={bW} height={eH} fill="#FB7185" rx="2" opacity="0.85"><title>Hari {day} · Pengeluaran: {rp(d!.pengeluaran)}</title></rect>}
            {(day === 1 || day % 5 === 0) && (
              <text x={gX + gW / 2} y={H - 4} textAnchor="middle" fontSize="8" fill="#CBD5E1">{day}</text>
            )}
          </g>
        );
      })}
      <rect x={pL} y={3} width={7} height={7} fill="#6366F1" rx="1.5" />
      <text x={pL + 10} y={10} fontSize="8.5" fill="#94A3B8">Pemasukan</text>
      <rect x={pL + 65} y={3} width={7} height={7} fill="#FB7185" rx="1.5" />
      <text x={pL + 75} y={10} fontSize="8.5" fill="#94A3B8">Pengeluaran</text>
    </svg>
  );
}

// ── Toast ──────────────────────────────────────────────────────
function Toast({ msg, type }: { msg: string; type: 'success' | 'error' }) {
  return (
    <div role="alert" className={`fixed top-5 right-5 z-[60] flex items-center gap-2 px-4 py-3 rounded-2xl shadow-lg text-sm font-semibold text-white ${type === 'success' ? 'bg-emerald-500 shadow-emerald-200' : 'bg-rose-500 shadow-rose-200'}`}>
      <span className="text-base">{type === 'success' ? '✓' : '✕'}</span>
      {msg}
    </div>
  );
}

// ── Skeleton ───────────────────────────────────────────────────
function Sk({ className = '' }: { className?: string }) {
  return <div className={`bg-slate-100 rounded-xl animate-pulse ${className}`} />;
}

// ── Spinner ────────────────────────────────────────────────────
function Spinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-11 h-11">
          <div className="absolute inset-0 border-[3px] border-slate-200 rounded-full" />
          <div className="absolute inset-0 border-[3px] border-indigo-500 border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="text-sm text-slate-400 font-medium">Memuat...</p>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────
export default function Home() {
  const [ready, setReady]     = useState(false);
  const [user, setUser]       = useState<User | null>(null);
  const [summary, setSummary] = useState<Summary>({ totalPemasukan: 0, totalPengeluaran: 0, labaBersih: 0 });
  const [grafik, setGrafik]   = useState<DayData[]>([]);
  const [riwayat, setRiwayat] = useState<Transaction[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [form, setForm]       = useState({ tipe: 'masuk', kategori: 'Penghasilan', nominal: '', keterangan: '' });
  const [saving, setSaving]   = useState(false);
  const [fotoModal, setFotoModal] = useState(false);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [fotoFile, setFotoFile] = useState<File | null>(null);
  const [fotoNominal, setFotoNominal] = useState('');
  const [fotoTipe, setFotoTipe] = useState('masuk');
  const [toast, setToast]     = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Check existing session + handle redirect result (for mobile fallback)
  useEffect(() => {
    const init = async () => {
      let pendingError: string | null = null;
      try {
        const result = await getRedirectResult(auth);
        if (result) {
          const token = await result.user.getIdToken();
          const r = await fetchT('/api/v1/auth/login', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            credentials: 'include', body: JSON.stringify({ token }),
          });
          if (r.ok) {
            const s = await fetchT('/api/v1/auth/cek-status', { credentials: 'include' });
            const d = await s.json();
            if (d?.user) setUser({ name: d.user, email: d.email, picture: d.picture, role: d.role });
            setReady(true);
            return;
          } else {
            const e = await r.json().catch(() => ({}));
            pendingError = e.error || 'Login gagal.';
          }
        }
      } catch {}
      await fetchT('/api/v1/auth/cek-status', { credentials: 'include' })
        .then(r => r.ok ? r.json() : null)
        .then(d => { if (d?.user) setUser({ name: d.user, email: d.email, picture: d.picture, role: d.role }); })
        .catch(() => {});
      setReady(true);
      if (pendingError) showToast(pendingError, 'error');
    };
    init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Google login via Firebase - popup first, redirect fallback jika diblokir
  const handleLogin = async () => {
    setLoginLoading(true);
    try {
      let result;
      try {
        result = await signInWithPopup(auth, googleProvider);
      } catch (popupErr: unknown) {
        const code = (popupErr as { code?: string })?.code ?? '';
        if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
          // Popup diblokir browser (umum di HP) → pakai redirect
          await signInWithRedirect(auth, googleProvider);
          return; // halaman akan pindah ke Google
        }
        if (code === 'auth/popup-closed-by-user') return; // user tutup sendiri
        throw popupErr;
      }
      const token = await result.user.getIdToken();
      const r = await fetchT('/api/v1/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        credentials: 'include', body: JSON.stringify({ token }),
      });
      if (!r.ok) {
        const e = await r.json().catch(() => ({}));
        showToast(e.error || 'Login gagal.', 'error');
        return;
      }
      const s = await fetchT('/api/v1/auth/cek-status', { credentials: 'include' });
      const d = await s.json();
      setUser({ name: d.user, email: d.email, picture: d.picture, role: d.role });
    } catch {
      showToast('Login gagal. Coba lagi.', 'error');
    } finally {
      setLoginLoading(false);
    }
  };

  // Load data
  const loadData = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    try {
      const [sRes, rwRes] = await Promise.all([
        fetchT('/api/v1/finance/summary', { credentials: 'include' }),
        fetchT('/api/v1/finance/riwayat', { credentials: 'include' }),
      ]);
      if (sRes.ok) setSummary(await sRes.json());
      if (rwRes.ok) setRiwayat(await rwRes.json());
      if (user.role === 'owner') {
        const gRes = await fetchT('/api/v1/finance/grafik', { credentials: 'include' });
        if (gRes.ok) setGrafik(await gRes.json());
      }
    } finally { setDataLoading(false); }
  }, [user]);

  useEffect(() => { if (user) loadData(); }, [user, loadData]);

  // Camera
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    e.target.value = '';
    setFotoFile(file); setFotoNominal(''); setFotoTipe('masuk');
    setFotoPreview(URL.createObjectURL(file));
    setFotoModal(true);
  };

  const closeFoto = () => {
    if (fotoPreview) URL.revokeObjectURL(fotoPreview);
    setFotoModal(false); setFotoPreview(null); setFotoFile(null);
  };

  const saveFoto = async () => {
    if (!fotoFile || !fotoNominal) { showToast('Isi nominal dulu!', 'error'); return; }
    setSaving(true);
    const fd = new FormData();
    fd.append('file', fotoFile);
    fd.append('tipe', fotoTipe);
    fd.append('nominal', fotoNominal);
    fd.append('keterangan', 'Input via foto nota');
    const r = await fetchT('/api/v1/finance/catat', { method: 'POST', credentials: 'include', body: fd });
    if (r.ok) { showToast('Berhasil disimpan!'); closeFoto(); loadData(); }
    else showToast('Gagal menyimpan.', 'error');
    setSaving(false);
  };

  const saveManual = async () => {
    if (!form.nominal) { showToast('Isi nominal dulu!', 'error'); return; }
    setSaving(true);
    const r = await fetchT('/api/v1/finance/manual', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      credentials: 'include', body: JSON.stringify(form),
    });
    if (r.ok) { showToast('Transaksi tersimpan!'); setForm({ tipe: 'masuk', kategori: 'Penghasilan', nominal: '', keterangan: '' }); loadData(); }
    else showToast('Gagal menyimpan.', 'error');
    setSaving(false);
  };

  const logout = async () => {
    await fetchT('/api/v1/auth/logout', { method: 'POST', credentials: 'include' });
    setUser(null); setSummary({ totalPemasukan: 0, totalPengeluaran: 0, labaBersih: 0 });
    setGrafik([]); setRiwayat([]);
  };

  if (!ready) return <Spinner />;

  // ── Login ──────────────────────────────────────────────────────
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-indigo-50 via-white to-violet-50">
        {toast && <Toast msg={toast.msg} type={toast.type} />}
        <div className="w-full max-w-sm">
          <div className="bg-white rounded-[28px] shadow-2xl shadow-indigo-100/60 border border-slate-100 overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-600" />
            <div className="px-8 pt-10 pb-9 flex flex-col items-center">
              <div className="w-16 h-16 rounded-[20px] flex items-center justify-center text-[30px] mb-6 shadow-md shadow-indigo-100" style={{ background: 'linear-gradient(135deg,#EEF2FF,#E0E7FF)' }}>
                🧾
              </div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Crepes Finance</h1>
              <p className="text-sm text-slate-400 mt-2 text-center leading-relaxed">
                Dasbor keuangan harian<br />untuk toko crepes kamu
              </p>
              <div className="w-full mt-8 flex flex-col items-center gap-3">
                <button
                  onClick={handleLogin}
                  disabled={loginLoading}
                  className="w-full flex items-center justify-center gap-3 bg-white hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60 border border-slate-200 text-slate-700 text-sm font-semibold py-3 px-5 rounded-xl transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  {loginLoading ? (
                    <div className="w-5 h-5 border-2 border-slate-300 border-t-indigo-500 rounded-full animate-spin" />
                  ) : (
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                  )}
                  {loginLoading ? 'Menghubungkan...' : 'Masuk dengan Google'}
                </button>
                <p className="text-[11px] text-slate-300 text-center">Hanya akun yang terdaftar dapat masuk</p>
              </div>
            </div>
          </div>
          <p className="text-center text-[11px] text-slate-300 mt-5">© {new Date().getFullYear()} Crepes Finance</p>
        </div>
      </div>
    );
  }

  const isOwner  = user.role === 'owner';
  const now      = new Date();
  const bulanNow = `${BULAN[now.getMonth()]} ${now.getFullYear()}`;
  const firstName = user.name.split(' ')[0];

  const statItems = [
    { label: 'Pemasukan', val: summary.totalPemasukan, sign: '+',
      color: { border: 'border-l-emerald-400', num: 'text-emerald-600', badge: 'bg-emerald-50 text-emerald-500' }, icon: '↑' },
    { label: 'Pengeluaran', val: summary.totalPengeluaran, sign: '-',
      color: { border: 'border-l-rose-400', num: 'text-rose-500', badge: 'bg-rose-50 text-rose-500' }, icon: '↓' },
    { label: 'Laba Bersih', val: summary.labaBersih, sign: summary.labaBersih >= 0 ? '+' : '-',
      color: summary.labaBersih >= 0
        ? { border: 'border-l-indigo-400', num: 'text-indigo-600', badge: 'bg-indigo-50 text-indigo-600' }
        : { border: 'border-l-rose-300', num: 'text-rose-500', badge: 'bg-rose-50 text-rose-400' },
      icon: '=' },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {toast && <Toast msg={toast.msg} type={toast.type} />}
      <input ref={fileRef} type="file" accept="image/*" capture="environment" onChange={handleFile} className="sr-only" />

      {/* Nav */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-xl border-b border-slate-100/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[52px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-lg">🧾</span>
            <span className="font-bold text-slate-800 text-sm tracking-tight">Crepes Finance</span>
            <span className="hidden sm:inline-flex text-[10px] bg-slate-100 text-slate-400 px-2 py-0.5 rounded-full font-bold tracking-wide">{bulanNow}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex flex-col items-end gap-0.5">
              <span className="text-xs font-bold text-slate-700 leading-none">{firstName}</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none ${isOwner ? 'bg-indigo-50 text-indigo-600' : 'bg-amber-50 text-amber-600'}`}>
                {isOwner ? 'Owner' : 'Karyawan'}
              </span>
            </div>
            {user.picture && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.picture} alt={user.name} width={30} height={30} className="w-[30px] h-[30px] rounded-full ring-2 ring-slate-200" referrerPolicy="no-referrer" />
            )}
            <button onClick={logout} className="text-[11px] font-semibold text-slate-400 hover:text-rose-500 transition-colors px-2 py-1.5 rounded-lg hover:bg-rose-50">
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">

        {/* Welcome Banner */}
        <div className={`rounded-2xl p-5 text-white relative overflow-hidden shadow-md ${isOwner ? 'bg-gradient-to-r from-indigo-600 to-violet-600 shadow-indigo-100' : 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-orange-100'}`}>
          <div className="absolute -right-6 -top-6 w-32 h-32 rounded-full opacity-10 bg-white" />
          <div className="absolute right-8 top-1/2 -translate-y-1/2 text-6xl opacity-10 select-none">{isOwner ? '👑' : '👋'}</div>
          <p className="text-xs font-semibold opacity-75 uppercase tracking-widest mb-1">Selamat datang</p>
          <h2 className="text-xl font-bold">{firstName}</h2>
          <p className="text-xs opacity-60 mt-1">{isOwner ? 'Akses penuh · Owner' : 'Mode baca · Karyawan'} · {bulanNow}</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {statItems.map(c => (
            <div key={c.label} className={`bg-white rounded-2xl border border-slate-100 border-l-4 ${c.color.border} shadow-sm p-5`}>
              <div className="flex items-start justify-between mb-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{c.label}</span>
                <span className={`w-7 h-7 flex items-center justify-center rounded-xl text-sm font-bold ${c.color.badge}`}>{c.icon}</span>
              </div>
              {dataLoading ? <Sk className="h-7 w-32 mb-1.5" /> : (
                <p className={`text-[22px] font-bold tracking-tight leading-tight ${c.color.num}`}>{c.sign}{rp(c.val)}</p>
              )}
              <p className="text-[11px] text-slate-300 mt-1.5 font-medium">{bulanNow}</p>
            </div>
          ))}
        </div>

        {/* Chart - owner only */}
        {isOwner && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-50">
              <div>
                <h2 className="text-sm font-bold text-slate-800">Grafik Keuangan Harian</h2>
                <p className="text-xs text-slate-400 mt-0.5">{bulanNow}</p>
              </div>
              <button onClick={loadData} className="text-[11px] font-semibold text-slate-400 hover:text-indigo-500 transition-colors px-2.5 py-1.5 rounded-lg hover:bg-indigo-50">
                ↻ Refresh
              </button>
            </div>
            <div className="px-2 py-4 h-52">
              {dataLoading ? <Sk className="h-full w-full" /> : grafik.length === 0
                ? <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-2"><span className="text-4xl">📊</span><span className="text-sm font-medium">Belum ada data bulan ini</span></div>
                : <BarChart data={grafik} />}
            </div>
          </div>
        )}

        {/* Bottom grid */}
        <div className={`grid grid-cols-1 ${isOwner ? 'lg:grid-cols-5' : ''} gap-5`}>

          {/* Riwayat */}
          <div className={`bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden ${isOwner ? 'lg:col-span-3' : ''}`}>
            <div className="px-5 py-4 border-b border-slate-50 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">Riwayat Transaksi</h2>
              <span className="text-[11px] text-slate-300 font-semibold bg-slate-50 px-2 py-0.5 rounded-full">{riwayat.length} entri</span>
            </div>
            <div className="overflow-x-auto">
              {dataLoading ? (
                <div className="p-5 space-y-2.5">{[1,2,3,4].map(i => <Sk key={i} className="h-11 w-full" />)}</div>
              ) : riwayat.length === 0 ? (
                <div className="py-16 flex flex-col items-center gap-2 text-slate-300">
                  <span className="text-4xl">🗒️</span>
                  <span className="text-sm font-medium">Belum ada transaksi</span>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-slate-50/70">
                    <tr>
                      <th className="text-left px-5 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tgl</th>
                      <th className="text-left px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Kategori</th>
                      <th className="text-left px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:table-cell">Keterangan</th>
                      <th className="text-right px-5 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nominal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {riwayat.map(t => {
                      const isIn = t.pendapatan > 0;
                      return (
                        <tr key={t.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-5 py-3.5 text-xs text-slate-400 whitespace-nowrap font-mono">
                            {String(t.hari).padStart(2,'0')}/{String(t.bulan).padStart(2,'0')}/{t.tahun}
                          </td>
                          <td className="px-3 py-3.5">
                            <span className="text-[11px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded-md font-semibold whitespace-nowrap">
                              {t.kategori || '-'}
                            </span>
                          </td>
                          <td className="px-3 py-3.5 text-xs text-slate-400 hidden md:table-cell max-w-[180px]">
                            <span className="block truncate">{t.keterangan || '-'}</span>
                          </td>
                          <td className={`px-5 py-3.5 text-right text-sm font-bold whitespace-nowrap ${isIn ? 'text-emerald-600' : 'text-rose-500'}`}>
                            {isIn ? '+' : '−'}{rp(isIn ? t.pendapatan : t.pengeluaran)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Input - owner only */}
          {isOwner && (
            <div className="lg:col-span-2 space-y-4">
              <div className="rounded-2xl p-5 text-white relative overflow-hidden shadow-md shadow-indigo-100 bg-gradient-to-br from-indigo-600 to-violet-600">
                <div className="absolute -right-4 -bottom-4 w-24 h-24 rounded-full bg-white opacity-[0.07]" />
                <p className="text-[10px] font-bold opacity-70 uppercase tracking-widest mb-1">Foto Nota</p>
                <p className="text-sm font-medium opacity-80 mb-4 leading-snug">Ambil foto struk untuk langsung dicatat</p>
                <button
                  onClick={() => fileRef.current?.click()}
                  className="w-full flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 active:scale-[0.98] text-white text-sm font-bold py-2.5 rounded-xl transition-all"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Buka Kamera / Galeri
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <h2 className="text-sm font-bold text-slate-800 mb-4">Catat Manual</h2>
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Tipe</label>
                    <div className="grid grid-cols-2 gap-2">
                      {['masuk','keluar'].map(t => (
                        <button key={t} onClick={() => setForm(f => ({ ...f, tipe: t }))}
                          className={`py-2 text-xs font-bold rounded-xl border-2 transition-all ${form.tipe === t
                            ? t === 'masuk' ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-rose-50 border-rose-300 text-rose-600'
                            : 'border-slate-100 text-slate-400 hover:border-slate-200 bg-white'}`}>
                          {t === 'masuk' ? '↑ Pemasukan' : '↓ Pengeluaran'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Kategori</label>
                    <select value={form.kategori} onChange={e => setForm(f => ({ ...f, kategori: e.target.value }))}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 bg-white outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition">
                      <option value="Penghasilan">Penghasilan</option>
                      <option value="Bahan Baku">Bahan Baku</option>
                      <option value="Operasional">Operasional</option>
                      <option value="Tak Terduga">Tak Terduga</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Nominal</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-medium pointer-events-none">Rp</span>
                      <input type="number" placeholder="50000" value={form.nominal} onChange={e => setForm(f => ({ ...f, nominal: e.target.value }))}
                        className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Keterangan</label>
                    <input type="text" placeholder="Beli milo, gaji, dll." value={form.keterangan} onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition" />
                  </div>
                  <button onClick={saveManual} disabled={saving}
                    className="w-full bg-slate-900 hover:bg-slate-800 active:scale-[0.98] disabled:opacity-50 text-white text-sm font-bold py-3 rounded-xl transition-all">
                    {saving ? 'Menyimpan...' : 'Simpan Transaksi'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Foto Modal */}
      {fotoModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => { if (!saving) closeFoto(); }} />
          <div className="relative bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-600" />
            <div className="p-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-slate-800">Catat via Foto Nota</h3>
                {!saving && <button onClick={closeFoto} className="w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 transition text-lg">✕</button>}
              </div>
              {fotoPreview && (
                <div className="rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 h-40 mb-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={fotoPreview} alt="Preview nota" className="w-full h-full object-contain" />
                </div>
              )}
              <div className="space-y-3.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Tipe</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['masuk','keluar'].map(t => (
                      <button key={t} onClick={() => setFotoTipe(t)}
                        className={`py-2 text-xs font-bold rounded-xl border-2 transition-all ${fotoTipe === t
                          ? t === 'masuk' ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-rose-50 border-rose-300 text-rose-600'
                          : 'border-slate-100 text-slate-400 hover:border-slate-200'}`}>
                        {t === 'masuk' ? '↑ Pemasukan' : '↓ Pengeluaran'}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Nominal</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-medium pointer-events-none">Rp</span>
                    <input type="number" placeholder="50000" value={fotoNominal} onChange={e => setFotoNominal(e.target.value)} autoFocus
                      className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button onClick={closeFoto} disabled={saving} className="py-3 rounded-xl border-2 border-slate-200 text-xs font-bold text-slate-500 hover:bg-slate-50 disabled:opacity-50 transition">Batal</button>
                  <button onClick={saveFoto} disabled={saving} className="py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white disabled:opacity-50 active:scale-[0.97] transition-all">
                    {saving ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
