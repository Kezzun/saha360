import React, { useState, useEffect } from 'react';
import { ActiveTab, WorkOrder } from '../types';
import { useAuth } from '../context/AuthContext';
import { 
  checkHasUnpublishedChanges, 
  publishAllToFirestore, 
  discardAllDraftsAndReload,
  useFirestoreSync 
} from '../lib/useFirestoreSync';
import { INITIAL_BILGILER_POZ_LIST, INITIAL_POZ_DATA } from '../data/initialPozData';
import { 
  FileBarChart, 
  FileSpreadsheet,
  CopyX, 
  Layers, 
  UploadCloud, 
  Table,
  TrendingUp, PieChart, LogOut, Users, CheckCircle2, AlertCircle, BadgeTurkishLira, ChevronDown, ChevronUp, RefreshCw, Sparkles, FileSignature
} from 'lucide-react';
import { BrifingModal } from './BrifingModal';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  workOrders: WorkOrder[];
  brifingWorkOrders?: WorkOrder[];
  onOpenBrifingModal?: () => void;
}

// Extract numeric meters from text safely
function extractMetersFromText(text: string): number {
  if (!text || typeof text !== 'string') return 0;
  let total = 0;
  try {
    const unitRegex = /(\d+(?:[\.,]\d+)?)\s*(?:m|mt|m\.|mt\.|metre|metrelik|ml|m2|m3|ad|adet)\b/gi;
    let match;
    let count = 0;
    while ((match = unitRegex.exec(text)) !== null) {
      if (count++ > 50) break;
      const valStr = match[1].replace(',', '.');
      const val = parseFloat(valStr);
      if (!isNaN(val)) total += val;
    }
  } catch (e) {
    console.warn('Meter parse error', e);
  }
  return total;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  workOrders,
  brifingWorkOrders,
  onOpenBrifingModal,
}) => {
  const { user, logout } = useAuth();
  const totalCount = workOrders.length;
  const mukerrerCount = workOrders.filter((wo) => wo.isMukerrer).length;
  const hakedisSet = new Set(
    workOrders
      .map((wo) => String(wo.hakedisNo))
      .filter((h) => h && h !== '0' && h !== 'undefined')
  );

  const [hasDraft, setHasDraft] = useState<boolean>(() => checkHasUnpublishedChanges());
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [publishSuccessMsg, setPublishSuccessMsg] = useState<string | null>(null);
  const [isBrifingModalOpen, setIsBrifingModalOpen] = useState<boolean>(false);

  const [bilgilerData] = useFirestoreSync<any>('app_state/bilgiler_data', {});
  const [bilgilerPozList] = useFirestoreSync<any[]>('app_state/bilgiler_poz_list', INITIAL_BILGILER_POZ_LIST as any);
  const [mutfakPozList] = useFirestoreSync<any[]>('app_state/poz_icmal_data', INITIAL_POZ_DATA);
  const [gorevlendirmePozList] = useFirestoreSync<any[]>('app_state/gorevlendirme_data', INITIAL_POZ_DATA);

  const brifingTotalCount = brifingWorkOrders ? brifingWorkOrders.length : 0;
  const brifingTotalMeters = brifingWorkOrders 
    ? brifingWorkOrders.reduce((sum, wo) => {
        if (wo.metre !== undefined) return sum + wo.metre;
        return sum + extractMetersFromText(`${wo.cagriTuru || ''} ${wo.faaliyetAciklamasi || ''}`);
      }, 0)
    : 0;

  const isHakedisTab = ['main', 'duplicates', 'hakedis'].includes(activeTab);
  const isRaporlamaTab = ['pozSummary', 'gorevlendirme', 'bilgiler', 'subeIlerleme', 'genelIlerleme', 'genelIlerlemeTable', 'brifingMain', 'olurSayfasi'].includes(activeTab);

  const [openGroup, setOpenGroup] = useState<'hakedis' | 'raporlama' | null>(() => {
    if (isRaporlamaTab) return 'raporlama';
    return 'hakedis';
  });

  useEffect(() => {
    const handleDraftChange = () => {
      setHasDraft(checkHasUnpublishedChanges());
    };
    window.addEventListener('app_draft_changed', handleDraftChange);
    return () => window.removeEventListener('app_draft_changed', handleDraftChange);
  }, []);

  const handlePublish = async () => {
    if (user?.role === 'viewer') return;
    if (isPublishing) return;
    setIsPublishing(true);
    setPublishSuccessMsg(null);

    // Safety fallback timer to guarantee isPublishing becomes false within 10 seconds
    const safetyTimer = setTimeout(() => {
      setIsPublishing(false);
    }, 10000);

    try {
      const res = await publishAllToFirestore();
      clearTimeout(safetyTimer);
      setIsPublishing(false);

      if (res.success) {
        setPublishSuccessMsg('Veriler başarıyla yayınlandı! Diğer tüm kullanıcılar güncel verileri görebilir.');
        setTimeout(() => setPublishSuccessMsg(null), 5000);
      } else {
        alert(`Yayınlama Durumu:\n${res.error}`);
      }
    } catch (err: any) {
      clearTimeout(safetyTimer);
      setIsPublishing(false);
      alert(`Yayınlama hatası: ${err?.message || 'Bilinmeyen hata'}`);
    }
  };

  const handleDiscardDraft = () => {
    if (window.confirm('Yerel taslak değişikliklerinizi iptal edip son yayınlanan bulut verilerini yüklemek istediğinize emin misiniz?')) {
      discardAllDraftsAndReload();
    }
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-sm">
      <div className="max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col gap-2.5">
        {/* Success Alert Banner */}
        {publishSuccessMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center justify-between shadow-2xs animate-fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{publishSuccessMsg}</span>
            </div>
            <button 
              onClick={() => setPublishSuccessMsg(null)}
              className="text-emerald-700 hover:text-emerald-950 text-xs underline font-bold"
            >
              Kapat
            </button>
          </div>
        )}

        {/* Top Header Bar: System Title & Right-side Action Controls */}
        <div className="flex items-center justify-between gap-4 pb-2 border-b border-slate-100 flex-wrap sm:flex-nowrap">
          {/* Left: App Title / System Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 border border-emerald-300 flex items-center justify-center text-emerald-700 shadow-2xs shrink-0">
              <BadgeTurkishLira className="w-5 h-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-extrabold text-slate-900 leading-tight">İş Emri & Hakediş Takip Raporu</span>
              {activeTab === 'brifingMain' && (
                <div className="flex items-center gap-3 mt-0.5 text-[11px] font-bold text-slate-600">
                  <span className="bg-teal-50 text-teal-700 px-2 py-0.5 rounded-md border border-teal-200">
                    Toplam Adet: <span className="font-black text-teal-900">{brifingTotalCount}</span>
                  </span>
                  <span className="bg-teal-50 text-teal-700 px-2 py-0.5 rounded-md border border-teal-200">
                    Toplam Metre: <span className="font-black text-teal-900">{brifingTotalMeters.toFixed(2)} m</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Draft Actions & User Info Bar */}
          <div className="flex items-center gap-2.5 shrink-0 ml-auto">
            {/* User Management Button for Master role in Top Bar */}
            {(user?.role === 'master' || user?.allowedPages?.includes('users')) && (
              <button
                onClick={() => setActiveTab('users')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs ${
                  activeTab === 'users'
                    ? 'bg-rose-700 text-white ring-2 ring-rose-400/50'
                    : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                }`}
                title="Sistem kullanıcılarını yönet"
              >
                <Users className="w-4 h-4" />
                <span>Kullanıcı Yönetimi</span>
              </button>
            )}

            {/* Brifing Button */}
            {(user?.role === 'master' || user?.allowedPages?.includes('brifingMain')) && (
              <button
                onClick={() => {
                  if (onOpenBrifingModal) {
                  onOpenBrifingModal();
                } else {
                  setIsBrifingModalOpen(true);
                }
              }}
              className="px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-sm bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white hover:from-amber-600 hover:to-orange-600 border border-amber-600/30 active:scale-95 cursor-pointer"
              title="İş emri tarih aralıklı metraj ve faaliyet brifing raporunu getir (Brifing)"
            >
              <Sparkles className="w-4 h-4 animate-pulse" />
              <span>Brifing Verileri</span>
              </button>
            )}
            {/* Publish Data Button & Draft Controls */}
            <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-xl border border-slate-200 shrink-0">
                {hasDraft && user?.role === 'master' && (
                  <button
                    onClick={handleDiscardDraft}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors flex items-center gap-1"
                    title="Yerel taslağı iptal edip son yayınlanan verileri sunucudan çeker"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Taslağı İptal Et</span>
                  </button>
                )}
                {user?.role !== 'viewer' && (
                <button
                  onClick={handlePublish}
                  disabled={isPublishing}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-all shadow-sm ${
                    hasDraft
                      ? 'bg-blue-600 hover:bg-blue-700 text-white ring-2 ring-blue-400/50 animate-pulse'
                      : 'bg-slate-800 hover:bg-slate-900 text-white'
                  }`}
                  title="Tüm sayfalardaki verilerinizi bulut veritabanına yayınlar, diğer kullanıcılar bu yayınlanan verileri görür."
                >
                  <UploadCloud className={`w-4 h-4 ${isPublishing ? 'animate-bounce' : ''}`} />
                  <span>{isPublishing ? 'Yayınlanıyor...' : 'Verileri Yayınla'}</span>
                  {hasDraft && user?.role === 'master' && (
                    <span className="bg-amber-400 text-slate-950 font-black px-1.5 py-0.5 rounded-full text-[9px] uppercase tracking-wider">
                      Taslak Var
                    </span>
                  )}
                </button>
                )}

              </div>

            {/* User Profile Info & Logout */}
            <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
              <div className="flex flex-col items-end mr-1">
                <span className="text-xs font-bold text-slate-800">{user?.name}</span>
                <span className="text-[10px] text-slate-500 font-semibold capitalize bg-slate-100 px-1.5 py-0.2 rounded border border-slate-200">{user?.role}</span>
              </div>
              <button
                onClick={() => logout()}
                className="p-2 rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                title="Çıkış Yap"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Tab Navigation Row */}
        <div className="flex items-stretch gap-3 overflow-x-auto no-scrollbar pt-0.5">
          {/* Group 1: Hakediş İncelemesi */}
          {user?.role === 'master' && (user?.allowedPages?.includes('main') || user?.allowedPages?.includes('duplicates') || user?.allowedPages?.includes('hakedis')) && (
            <div className={`flex items-center gap-1.5 p-1 rounded-2xl border transition-all shrink-0 ${
              openGroup === 'hakedis'
                ? 'bg-purple-50/90 border-purple-300 ring-2 ring-purple-300/60 shadow-xs'
                : 'bg-slate-100/80 border-slate-200/80'
            }`}>
              <button
                onClick={() => setOpenGroup(openGroup === 'hakedis' ? null : 'hakedis')}
                className={`px-3 py-1.5 text-[11px] font-black tracking-wider uppercase rounded-xl border flex items-center gap-2 transition-all cursor-pointer shrink-0 relative ${
                  openGroup === 'hakedis'
                    ? 'bg-purple-700 text-white border-purple-800 shadow-sm ring-2 ring-purple-400/80'
                    : 'bg-purple-600 text-white border-purple-700 hover:bg-purple-700 animate-pulse ring-2 ring-purple-400/90 shadow-md'
                }`}
                title={openGroup === 'hakedis' ? 'Alt sayfaları kapat' : 'Tıklayarak Hakediş İncelemesi sayfalarını açın'}
              >
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-80"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400"></span>
                </span>
                <Layers className="w-3.5 h-3.5" />
                <span>Hakediş İncelemesi</span>
                
                {openGroup === 'hakedis' ? (
                  <>
                    <span className="bg-purple-900 text-purple-100 font-extrabold px-1.5 py-0.5 rounded-md text-[9px] border border-purple-500/50">
                      AÇIK
                    </span>
                    <ChevronUp className="w-3.5 h-3.5 ml-0.5 opacity-90" />
                  </>
                ) : (
                  <>
                    <span className="bg-amber-400 text-slate-950 font-black px-1.5 py-0.5 rounded-md text-[9px] tracking-tight uppercase shadow-xs animate-bounce">
                      TIKLAYINIZ ▾
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 ml-0.5 opacity-90" />
                  </>
                )}
              </button>

              {openGroup === 'hakedis' && (
                <>
                  {user?.allowedPages?.includes('main') && (
                    <button
                      onClick={() => setActiveTab('main')}
                      className={`group px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                        activeTab === 'main'
                          ? 'bg-emerald-600 text-white shadow-xs font-extrabold ring-2 ring-emerald-400/60'
                          : 'text-purple-900 hover:text-purple-950 hover:bg-purple-100/80 font-bold'
                      }`}
                    >
                      <FileSpreadsheet className={`w-3.5 h-3.5 transition-transform ${activeTab === 'main' ? 'animate-bounce text-amber-300' : 'group-hover:scale-125'}`} />
                      <span>Ana Sayfa</span>
                      {totalCount > 0 && (
                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${activeTab === 'main' ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-700'}`}>
                          {totalCount}
                        </span>
                      )}
                    </button>
                  )}

                  {user?.allowedPages?.includes('duplicates') && (
                    <button
                      onClick={() => setActiveTab('duplicates')}
                      className={`group px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                        activeTab === 'duplicates'
                          ? 'bg-amber-500 text-slate-950 shadow-xs font-extrabold ring-2 ring-amber-400/60'
                          : 'text-purple-900 hover:text-amber-900 hover:bg-amber-50/80 font-bold'
                      }`}
                    >
                      <CopyX className={`w-3.5 h-3.5 transition-transform ${activeTab === 'duplicates' ? 'animate-bounce text-rose-950' : 'group-hover:scale-125'}`} />
                      <span>Mükerrer Taraması</span>
                      {mukerrerCount > 0 && (
                        <span className="bg-amber-900 text-amber-100 font-bold px-1.5 py-0.2 rounded-full text-[10px]">
                          {mukerrerCount}
                        </span>
                      )}
                    </button>
                  )}

                  {user?.allowedPages?.includes('hakedis') && (
                    <button
                      onClick={() => setActiveTab('hakedis')}
                      className={`group px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                        activeTab === 'hakedis'
                          ? 'bg-purple-600 text-white shadow-xs font-extrabold ring-2 ring-purple-400/60'
                          : 'text-purple-900 hover:text-purple-950 hover:bg-purple-100/80 font-bold'
                      }`}
                    >
                      <Layers className={`w-3.5 h-3.5 transition-transform ${activeTab === 'hakedis' ? 'animate-bounce text-amber-300' : 'group-hover:scale-125'}`} />
                      <span>Hakediş Bazlı İnceleme</span>
                      {hakedisSet.size > 0 && (
                        <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${activeTab === 'hakedis' ? 'bg-purple-700 text-white' : 'bg-slate-200 text-slate-700'}`}>
                          {hakedisSet.size}
                        </span>
                      )}
                    </button>
                  )}
                </>
              )}
            </div>
          )}

          {/* Group 2: Raporlama Sayfaları */}
          {(user?.allowedPages?.includes('pozSummary') || 
            user?.allowedPages?.includes('gorevlendirme') || 
            user?.allowedPages?.includes('bilgiler') || 
            user?.allowedPages?.includes('subeIlerleme') || 
            user?.allowedPages?.includes('genelIlerleme') || 
            user?.allowedPages?.includes('genelIlerlemeTable') ||
            user?.allowedPages?.includes('brifingMain') ||
            user?.allowedPages?.includes('olurSayfasi')) && (
            <div className={`flex items-center gap-1.5 p-1 rounded-2xl border transition-all shrink-0 ${
              openGroup === 'raporlama'
                ? 'bg-teal-50/90 border-teal-300 ring-2 ring-teal-300/60 shadow-xs'
                : 'bg-slate-100/80 border-slate-200/80'
            }`}>
              <button
                onClick={() => setOpenGroup(openGroup === 'raporlama' ? null : 'raporlama')}
                className={`px-3 py-1.5 text-[11px] font-black tracking-wider uppercase rounded-xl border flex items-center gap-2 transition-all cursor-pointer shrink-0 relative ${
                  openGroup === 'raporlama'
                    ? 'bg-teal-700 text-white border-teal-800 shadow-sm ring-2 ring-teal-400/80'
                    : 'bg-teal-600 text-white border-teal-700 hover:bg-teal-700 animate-pulse ring-2 ring-teal-400/90 shadow-md'
                }`}
                title={openGroup === 'raporlama' ? 'Alt sayfaları kapat' : 'Tıklayarak Raporlama sayfalarını açın'}
              >
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-80"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span>
                </span>
                <FileBarChart className="w-3.5 h-3.5" />
                <span>Raporlama Sayfaları</span>

                {openGroup === 'raporlama' ? (
                  <>
                    <span className="bg-teal-900 text-teal-100 font-extrabold px-1.5 py-0.5 rounded-md text-[9px] border border-teal-500/50">
                      AÇIK
                    </span>
                    <ChevronUp className="w-3.5 h-3.5 ml-0.5 opacity-90" />
                  </>
                ) : (
                  <>
                    <span className="bg-emerald-400 text-slate-950 font-black px-1.5 py-0.5 rounded-md text-[9px] tracking-tight uppercase shadow-xs animate-bounce">
                      TIKLAYINIZ ▾
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 ml-0.5 opacity-90" />
                  </>
                )}
              </button>

              {openGroup === 'raporlama' && (
                <>
                  {user?.allowedPages?.includes('pozSummary') && (
                    <button
                      onClick={() => setActiveTab('pozSummary')}
                      className={`group px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                        activeTab === 'pozSummary'
                          ? 'bg-sky-700 text-white shadow-xs font-extrabold ring-2 ring-sky-400/60'
                          : 'text-teal-900 hover:text-sky-900 hover:bg-sky-50/80 font-bold'
                      }`}
                    >
                      <Table className={`w-3.5 h-3.5 transition-transform ${activeTab === 'pozSummary' ? 'animate-bounce text-amber-300' : 'group-hover:scale-125'}`} />
                      <span>Mutfak</span>
                    </button>
                  )}

                  {user?.allowedPages?.includes('gorevlendirme') && (
                    <button
                      onClick={() => setActiveTab('gorevlendirme')}
                      className={`group px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                        activeTab === 'gorevlendirme'
                          ? 'bg-amber-600 text-white shadow-xs font-extrabold ring-2 ring-amber-400/60'
                          : 'text-teal-900 hover:text-amber-900 hover:bg-amber-50/80 font-bold'
                      }`}
                    >
                      <Table className={`w-3.5 h-3.5 transition-transform ${activeTab === 'gorevlendirme' ? 'animate-bounce text-emerald-300' : 'group-hover:scale-125'}`} />
                      <span>Görevlendirme</span>
                    </button>
                  )}

                  {user?.allowedPages?.includes('bilgiler') && (
                    <button
                      onClick={() => setActiveTab('bilgiler')}
                      className={`group px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                        activeTab === 'bilgiler'
                          ? 'bg-indigo-600 text-white shadow-xs font-extrabold ring-2 ring-indigo-400/60'
                          : 'text-teal-900 hover:text-indigo-900 hover:bg-indigo-50/80 font-bold'
                      }`}
                    >
                      <FileBarChart className={`w-3.5 h-3.5 transition-transform ${activeTab === 'bilgiler' ? 'animate-bounce text-amber-300' : 'group-hover:scale-125'}`} />
                      <span>Bilgiler</span>
                    </button>
                  )}

                  {user?.allowedPages?.includes('subeIlerleme') && (
                    <button
                      onClick={() => setActiveTab('subeIlerleme')}
                      className={`group px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                        activeTab === 'subeIlerleme'
                          ? 'bg-emerald-600 text-white shadow-xs font-extrabold ring-2 ring-emerald-400/60'
                          : 'text-teal-900 hover:text-emerald-900 hover:bg-emerald-50/80 font-bold'
                      }`}
                    >
                      <TrendingUp className={`w-3.5 h-3.5 transition-transform ${activeTab === 'subeIlerleme' ? 'animate-bounce text-amber-300' : 'group-hover:scale-125'}`} />
                      <span>Şube İlerleme</span>
                    </button>
                  )}

                  {user?.allowedPages?.includes('genelIlerleme') && (
                    <button
                      onClick={() => setActiveTab('genelIlerleme')}
                      className={`group px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                        activeTab === 'genelIlerleme'
                          ? 'bg-teal-600 text-white shadow-xs font-extrabold ring-2 ring-teal-400/60'
                          : 'text-teal-900 hover:text-teal-900 hover:bg-teal-50/80 font-bold'
                      }`}
                    >
                      <PieChart className={`w-3.5 h-3.5 transition-transform ${activeTab === 'genelIlerleme' ? 'animate-bounce text-amber-300' : 'group-hover:scale-125'}`} />
                      <span>Dashboard</span>
                    </button>
                  )}

                  {user?.allowedPages?.includes('genelIlerlemeTable') && (
                    <button
                      onClick={() => setActiveTab('genelIlerlemeTable')}
                      className={`group px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                        activeTab === 'genelIlerlemeTable'
                          ? 'bg-rose-600 text-white shadow-xs font-extrabold ring-2 ring-rose-400/60'
                          : 'text-teal-900 hover:text-rose-900 hover:bg-rose-50/80 font-bold'
                      }`}
                    >
                      <Layers className={`w-3.5 h-3.5 transition-transform ${activeTab === 'genelIlerlemeTable' ? 'animate-bounce text-amber-300' : 'group-hover:scale-125'}`} />
                      <span>Genel İlerleme</span>
                    </button>
                  )}

                  {user?.allowedPages?.includes('brifingMain') && (
                  <button
                    onClick={() => setActiveTab('brifingMain')}
                    className={`group px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                      activeTab === 'brifingMain'
                        ? 'bg-indigo-600 text-white shadow-xs font-extrabold ring-2 ring-indigo-400/60'
                        : 'text-teal-900 hover:text-indigo-900 hover:bg-indigo-50/80 font-bold'
                    }`}
                  >
                    <FileBarChart className={`w-3.5 h-3.5 transition-transform ${activeTab === 'brifingMain' ? 'animate-bounce text-amber-300' : 'group-hover:scale-125'}`} />
                    <span>Brifing Verileri</span>
                  </button>
                  )}

                  {user?.allowedPages?.includes('olurSayfasi') && (
                  <button
                    onClick={() => setActiveTab('olurSayfasi')}
                    className={`group px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                      activeTab === 'olurSayfasi'
                        ? 'bg-blue-700 text-white shadow-xs font-extrabold ring-2 ring-blue-400/60'
                        : 'text-teal-900 hover:text-blue-900 hover:bg-blue-50/80 font-bold'
                    }`}
                  >
                    <FileSignature className={`w-3.5 h-3.5 transition-transform ${activeTab === 'olurSayfasi' ? 'animate-bounce text-amber-300' : 'group-hover:scale-125'}`} />
                    <span>Olur Sayfası</span>
                  </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Brifing Modal Popup */}
      <BrifingModal
        isOpen={isBrifingModalOpen}
        onClose={() => setIsBrifingModalOpen(false)}
        workOrders={workOrders}
      />
    </header>
  );
};

