import React, { useState, useMemo } from 'react';
import { WorkOrder } from '../types';
import { useFirestoreSync } from '../lib/useFirestoreSync';
import { INITIAL_BILGILER_POZ_LIST, INITIAL_POZ_DATA, PozRow, DEFAULT_HAKEDIS_DATES } from '../data/initialPozData';
import { parseTurkishFloat } from '../utils/numberUtils';
import { 
  X, 
  Calendar, 
  Sparkles, 
  Building2, 
  Search, 
  Ruler, 
  Wrench, 
  CheckCircle2, 
  TrendingUp,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  RotateCcw
} from 'lucide-react';
import { exportBrifingModalToExcel, exportBrifingModalToPDF } from '../lib/brifingExport';

interface BrifingModalProps {
  isOpen: boolean;
  onClose: () => void;
  workOrders: WorkOrder[];
}

// Helper to parse dates safely in various formats
function parseDate(dateStr: string | undefined | null): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const str = dateStr.trim();
  if (!str || str === '-') return null;

  try {
    if (str.includes('.')) {
      const parts = str.split(' ')[0].split('.');
      if (parts.length === 3) {
        const d = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const y = parseInt(parts[2], 10);
        if (!isNaN(d) && !isNaN(m) && !isNaN(y)) return new Date(y, m, d);
      }
    }
    if (str.includes('-')) {
      const parts = str.split(' ')[0].split('-');
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        } else {
          return new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
        }
      }
    }
    if (str.includes('/')) {
      const parts = str.split(' ')[0].split('/');
      if (parts.length === 3) {
        return new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10));
      }
    }
    const dt = new Date(str);
    return isNaN(dt.getTime()) ? null : dt;
  } catch {
    return null;
  }
}

function formatDateForInput(d: Date): string {
  try {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  } catch {
    return '';
  }
}

const GOP_NEIGHBORHOODS = [
  'BARBAROS HAYRETTİN PAŞA',
  'BARBAROS HAYRETTIN PASA',
  'FEVZİ ÇAKMAK',
  'FEVZI CAKMAK',
  'HÜRRİYET',
  'HURRIYET',
  'KARADENİZ',
  'KARADENIZ',
  'KARAYOLLARI',
  'KAZIM KARABEKİR',
  'KAZIM KARABEKIR',
  'MEVLANA',
  'PAZARİÇİ',
  'PAZARICI',
  'SARIGÖL',
  'SARIGOL',
  'SARI GÖL',
  'ŞEMSİPAŞA',
  'SEMSIPASA',
  'YENİ MAHALLE',
  'YENI MAHALLE',
  'YENİDOĞAN',
  'YENIDOGAN',
  'YILDIZTABİYA',
  'YILDIZTABIYA',
  'CENTRAL',
  'GAZİOSMANPAŞA',
  'GAZIOSMANPASA',
  'GOP'
];

function matchesDistrict(wo: any, districtTarget: string): boolean {
  if (!wo) return false;
  if (districtTarget === 'all') return true;

  const ilce = (wo.ilce || '').toString().trim().toUpperCase();
  const mahalle = (wo.mahalle || '').toString().toUpperCase();
  const sokak = (wo.sokak || '').toString().toUpperCase();
  const aciklama = (wo.faaliyetAciklamasi || '').toString().toUpperCase();
  const cagri = (wo.cagriTuru || '').toString().toUpperCase();

  // Primary check: If ilce is explicitly set on work order, rely strictly on ilce!
  if (ilce) {
    if (districtTarget === 'arnavutkoy') {
      return ilce.includes('ARNAVUT');
    }
    if (districtTarget === 'gaziosmanpasa') {
      return ilce.includes('GAZİOSMAN') || ilce.includes('GAZIOSMAN') || ilce === 'GOP';
    }
    if (districtTarget === 'sultangazi') {
      return ilce.includes('SULTAN');
    }
    return true;
  }

  // Fallback for legacy work orders missing explicit ilce field:
  if (districtTarget === 'arnavutkoy') {
    return mahalle.includes('ARNAVUT') || aciklama.includes('ARNAVUT') || sokak.includes('ARNAVUT');
  }

  if (districtTarget === 'sultangazi') {
    return mahalle.includes('SULTAN') || aciklama.includes('SULTAN') || sokak.includes('SULTAN');
  }

  if (districtTarget === 'gaziosmanpasa') {
    if (mahalle.includes('GAZİOSMAN') || mahalle.includes('GAZIOSMAN') || mahalle.includes('GOP')) return true;
    if (aciklama.includes('GAZİOSMAN') || aciklama.includes('GAZIOSMAN')) return true;
    if (cagri.includes('GAZİOSMAN') || cagri.includes('GAZIOSMAN')) return true;

    for (const gopMah of GOP_NEIGHBORHOODS) {
      if (mahalle.includes(gopMah) || sokak.includes(gopMah)) {
        return true;
      }
    }
    return false;
  }

  return true;
}

// Extract numeric meters from text safely
function extractMetersFromText(text: string): number {
  if (!text || typeof text !== 'string') return 0;
  let total = 0;
  try {
    // 1. Primary regex with units
    const unitRegex = /(\d+(?:[\.,]\d+)?)\s*(?:m|mt|m\.|mt\.|metre|metrelik|ml|m2|m3|ad|adet)\b/gi;
    let match;
    let count = 0;
    while ((match = unitRegex.exec(text)) !== null) {
      count++;
      if (count > 50) break;
      const valStr = match[1].replace(',', '.');
      const val = parseFloat(valStr);
      if (!isNaN(val) && val > 0 && val < 5000) {
        total += val;
      }
    }

    if (total > 0) return total;

    // 2. Check for isolated numbers if no explicit unit found
    const numRegex = /\b(\d+(?:[\.,]\d+)?)\b/g;
    while ((match = numRegex.exec(text)) !== null) {
      count++;
      if (count > 50) break;
      const valStr = match[1].replace(',', '.');
      const val = parseFloat(valStr);
      if (!isNaN(val) && val > 0 && val < 500 && val !== 2024 && val !== 2025 && val !== 2026) {
        total += val;
      }
    }
  } catch {
    return 0;
  }
  return total;
}

type CategoryKey = 'rabit_yapim' | 'rabit_acma' | 'ana_kanal_yapim' | 'kanal_acma' | 'diger';

function classifyActivity(textRaw: string): CategoryKey {
  const text = (textRaw || '').toLowerCase();
  
  const isAcmaTemiz = text.includes('aç') || text.includes('ac') || text.includes('temiz') || 
                      text.includes('tıkan') || text.includes('tikan') || text.includes('kombine') || 
                      text.includes('vidanjör') || text.includes('vidanjor') || text.includes('çekim');

  const isRabitOrSube = text.includes('rabıt') || text.includes('rabit') || text.includes('parsel') || 
                        text.includes('abone') || text.includes('şube') || text.includes('sube') || 
                        text.includes('priz');

  const isKanalOrBoru = text.includes('kanal') || text.includes('mbb') || text.includes('hdpe') || 
                        text.includes('koruge') || text.includes('döş') || text.includes('dos') || 
                        text.includes('hat') || text.includes('kollektör') || text.includes('baca');

  if (isRabitOrSube) {
    if (isAcmaTemiz) {
      return 'rabit_acma';
    } else {
      return 'rabit_yapim';
    }
  }

  if (isKanalOrBoru) {
    if (isAcmaTemiz) {
      return 'kanal_acma';
    } else {
      return 'ana_kanal_yapim';
    }
  }

  if (isAcmaTemiz) {
    return 'kanal_acma';
  }

  return 'diger';
}

interface CategoryDetail {
  id: CategoryKey;
  title: string;
  badgeBg: string;
  badgeText: string;
  borderTheme: string;
  headerBg: string;
  iconBg: string;
  icon: React.ReactNode;
  count: number;
  meters: number;
  pozMap: Map<string, { name: string; count: number; meters: number }>;
}

export const BrifingModal: React.FC<BrifingModalProps> = ({
  isOpen,
  onClose,
  workOrders,
}) => {
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [startMonth, setStartMonth] = useState<string>('');
  const [endMonth, setEndMonth] = useState<string>('');
  const [bilgilerPozList] = useFirestoreSync<any[]>('app_state/bilgiler_poz_list', INITIAL_BILGILER_POZ_LIST);
  const [hakedisDates] = useFirestoreSync<Record<number, string>>('app_state/hakedis_dates', DEFAULT_HAKEDIS_DATES);
  const [pozList] = useFirestoreSync<any[]>('app_state/poz_icmal_data', INITIAL_POZ_DATA);
  const [mutfakAdetList] = useFirestoreSync<any[]>('app_state/mutfak_adet_data', INITIAL_POZ_DATA);
  const [districtFilter, setDistrictFilter] = useState('gaziosmanpasa');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Group filtered work orders into Categories & Pozs
  const pozStats = useMemo(() => {
    // 1. Determine which Hakediş numbers have data or dates (guarantee at least 1..7: Mart - Eylül 2026)
    let maxHNo = 7;
    for (let i = 1; i <= 24; i++) {
      const hasDate = Boolean(hakedisDates?.[i] || hakedisDates?.[String(i)]);
      const hasDataInPoz = (pozList || []).some((p: any) => {
        const h = p?.hakedisData?.[i] || p?.hakedisData?.[String(i)];
        if (!h) return false;
        return (
          (h.gaziosman && parseFloat(h.gaziosman) > 0) ||
          (h.arnavutkoy && parseFloat(h.arnavutkoy) > 0) ||
          (h.sultangazi && parseFloat(h.sultangazi) > 0)
        );
      });
      const hasDataInAdet = (mutfakAdetList || []).some((p: any) => {
        const h = p?.hakedisData?.[i] || p?.hakedisData?.[String(i)];
        if (!h) return false;
        return (
          (h.gaziosman && parseFloat(h.gaziosman) > 0) ||
          (h.arnavutkoy && parseFloat(h.arnavutkoy) > 0) ||
          (h.sultangazi && parseFloat(h.sultangazi) > 0)
        );
      });

      if ((hasDate || hasDataInPoz || hasDataInAdet) && i > maxHNo) {
        maxHNo = i;
      }
    }

    const getCleanHakedisDate = (i: number): string => {
      let dateStr = (hakedisDates?.[i] || hakedisDates?.[String(i)] || DEFAULT_HAKEDIS_DATES[i] || `${i}. Hakediş`).trim();
      if (i === 6 && dateStr.startsWith('Eylül')) dateStr = 'Ağustos 2026';
      if (i === 7 && dateStr.startsWith('Ağustos')) dateStr = 'Eylül 2026';
      return dateStr;
    };

    const orderedMonths: string[] = [];
    for (let i = 1; i <= maxHNo; i++) {
      const dateStr = getCleanHakedisDate(i);
      if (dateStr && !orderedMonths.includes(dateStr)) {
        orderedMonths.push(dateStr);
      }
    }

    let coveredMonths: string[] = [];
    if (startMonth || endMonth) {
      const sIdx = startMonth ? orderedMonths.indexOf(startMonth) : 0;
      const eIdx = endMonth ? orderedMonths.indexOf(endMonth) : orderedMonths.length - 1;
      const validS = sIdx >= 0 ? sIdx : 0;
      const validE = eIdx >= 0 ? eIdx : orderedMonths.length - 1;
      const fromIdx = Math.min(validS, validE);
      const toIdx = Math.max(validS, validE);
      coveredMonths = orderedMonths.slice(fromIdx, toIdx + 1);
    } else if (!startDate && !endDate) {
      coveredMonths = [...orderedMonths];
    } else {
      const sDt = startDate ? new Date(startDate) : new Date(2026, 0, 1);
      const eDt = endDate ? new Date(endDate) : new Date(2026, 11, 31);
      
      const monthsTr = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
      let curr = new Date(sDt.getFullYear(), sDt.getMonth(), 1);
      const end = new Date(eDt.getFullYear(), eDt.getMonth(), 1);
      
      while (curr <= end) {
        coveredMonths.push(`${monthsTr[curr.getMonth()]} ${curr.getFullYear()}`);
        curr.setMonth(curr.getMonth() + 1);
      }
    }

    const totalCountMax = Math.max((bilgilerPozList || []).length, (pozList || []).length, (mutfakAdetList || []).length);
    const stats = [];

    // Helper to get district value
    const getDistrictVal = (hData: any) => {
      if (!hData) return 0;
      if (districtFilter === 'all') {
        let sum = 0;
        ['arnavutkoy', 'sultangazi', 'gaziosman'].forEach((d) => {
          const val = hData[d];
          if (val && !isNaN(parseFloat(val))) sum += parseFloat(val);
        });
        return sum;
      } else {
        const districtKey = districtFilter === 'gaziosmanpasa' ? 'gaziosman' : districtFilter;
        const val = hData[districtKey];
        return val && !isNaN(parseFloat(val)) ? parseFloat(val) : 0;
      }
    };

    for (let idx = 0; idx < totalCountMax; idx++) {
      const b = (bilgilerPozList || [])[idx] || {};
      const mutfakMatch = (pozList || [])[idx] || (pozList || []).find((p: any) => 
        p.description && b.pozAciklama && p.description.trim().toLowerCase() === b.pozAciklama.trim().toLowerCase()
      );
      const mutfakAdetMatch = (mutfakAdetList || [])[idx] || (mutfakAdetList || []).find((p: any) => 
        p.description && b.pozAciklama && p.description.trim().toLowerCase() === b.pozAciklama.trim().toLowerCase()
      );
      
      let totalMeters = 0;
      let totalAdet = 0;

      // 1. Calculate Metraj
      if (mutfakMatch && mutfakMatch.hakedisData) {
         const rawCumulatives: Record<string, number> = {};
         
         orderedMonths.forEach(month => {
             let monthMax = 0;
             for (let i = 1; i <= maxHNo; i++) {
                 const dStr = getCleanHakedisDate(i);
                 if (dStr === month) {
                     const hData = mutfakMatch.hakedisData[i] || mutfakMatch.hakedisData[String(i)];
                     const val = getDistrictVal(hData);
                     if (val > monthMax) {
                       monthMax = val;
                     }
                 }
             }
             rawCumulatives[month] = monthMax;
         });

         let maxPrev = 0;
         orderedMonths.forEach((month, index) => {
             const currentCumulative = rawCumulatives[month] || 0;
             let netValue = currentCumulative;
             
             if (index > 0) {
                 if (currentCumulative >= maxPrev && maxPrev > 0) {
                     netValue = currentCumulative - maxPrev;
                 } else if (currentCumulative > 0 && currentCumulative < maxPrev) {
                     netValue = currentCumulative;
                 } else if (currentCumulative === 0) {
                     netValue = 0;
                 }
             }
             
             if (currentCumulative > maxPrev) {
                 maxPrev = currentCumulative;
             }
             
             if (coveredMonths.includes(month)) {
                 totalMeters += netValue;
             }
         });
      }

      // 2. Calculate Adet
      if (mutfakAdetMatch && mutfakAdetMatch.hakedisData) {
         const rawAdetCumulatives: Record<string, number> = {};
         
         orderedMonths.forEach(month => {
             let monthMax = 0;
             for (let i = 1; i <= maxHNo; i++) {
                 const dStr = getCleanHakedisDate(i);
                 if (dStr === month) {
                     const hData = mutfakAdetMatch.hakedisData[i] || mutfakAdetMatch.hakedisData[String(i)];
                     const val = getDistrictVal(hData);
                     if (val > monthMax) {
                       monthMax = val;
                     }
                 }
             }
             rawAdetCumulatives[month] = monthMax;
         });

         let maxPrevAdet = 0;
         orderedMonths.forEach((month, index) => {
             const currentCumulative = rawAdetCumulatives[month] || 0;
             let netValue = currentCumulative;
             
             if (index > 0) {
                 if (currentCumulative >= maxPrevAdet && maxPrevAdet > 0) {
                     netValue = currentCumulative - maxPrevAdet;
                 } else if (currentCumulative > 0 && currentCumulative < maxPrevAdet) {
                     netValue = currentCumulative;
                 } else if (currentCumulative === 0) {
                     netValue = 0;
                 }
             }
             
             if (currentCumulative > maxPrevAdet) {
                 maxPrevAdet = currentCumulative;
             }
             
             if (coveredMonths.includes(month)) {
                 totalAdet += netValue;
             }
         });
      }

      stats.push({
        pozNo: b.pozNo || (mutfakMatch?.code) || (mutfakAdetMatch?.code) || (idx < 58 ? `A.${(idx + 1).toString().padStart(2, '0')}` : ''),
        pozAciklama: b.pozAciklama || mutfakMatch?.description || mutfakAdetMatch?.description || 'İsimsiz Poz',
        count: Math.round(totalAdet * 100) / 100,
        meters: Math.round(totalMeters * 100) / 100
      });
    }

    return { stats, orderedMonths, coveredMonths, unmatchedCount: 0, unmatchedMeters: 0, unmatchedDetails: {} };
  }, [startDate, endDate, startMonth, endMonth, hakedisDates, bilgilerPozList, pozList, mutfakAdetList, districtFilter]);

  if (!isOpen) return null;

  // Preset Handlers
  const handlePreset = (preset: 'all' | 'this_month' | 'last_6_months' | 'first_6_months' | 'full_year') => {
    const today = new Date();
    const currentYear = today.getFullYear();

    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
      setStartMonth('');
      setEndMonth('');
    } else if (preset === 'this_month') {
      const firstDay = new Date(currentYear, today.getMonth(), 1);
      setStartDate(formatDateForInput(firstDay));
      setEndDate(formatDateForInput(today));
    } else if (preset === 'first_6_months') {
      const start = new Date(currentYear, 0, 1);
      const end = new Date(currentYear, 5, 30);
      setStartDate(formatDateForInput(start));
      setEndDate(formatDateForInput(end));
    } else if (preset === 'last_6_months') {
      const start = new Date(currentYear, 6, 1);
      const end = new Date(currentYear, 11, 31);
      setStartDate(formatDateForInput(start));
      setEndDate(formatDateForInput(end));
    } else if (preset === 'full_year') {
      const start = new Date(currentYear, 0, 1);
      const end = new Date(currentYear, 11, 31);
      setStartDate(formatDateForInput(start));
      setEndDate(formatDateForInput(end));
    }
  };

  const filteredModalStats = useMemo(() => {
    if (!searchTerm.trim()) return pozStats.stats;
    const q = searchTerm.toLowerCase().trim();
    return pozStats.stats.filter((poz: any) =>
      (poz.pozNo && poz.pozNo.toLowerCase().includes(q)) ||
      (poz.pozAciklama && poz.pozAciklama.toLowerCase().includes(q))
    );
  }, [pozStats.stats, searchTerm]);

  const modalTotals = useMemo(() => {
    const totalCount = filteredModalStats.reduce((acc, curr) => acc + (curr.count || 0), 0);
    const totalMeters = filteredModalStats.reduce((acc, curr) => acc + (curr.meters || 0), 0);
    return {
      totalCount: Math.round(totalCount * 100) / 100,
      totalMeters: Math.round(totalMeters * 100) / 100,
    };
  }, [filteredModalStats]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/75 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-5xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        
        {/* Modal Top Header Bar */}
        <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white px-6 py-4 flex items-center justify-between shrink-0 shadow-md">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-white/20 backdrop-blur-md rounded-2xl border border-white/30 text-amber-100 shadow-inner">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black tracking-wide">İş Emri & Metraj Brifing Raporu</h3>
                <span className="px-2.5 py-0.5 bg-amber-400 text-slate-950 font-black rounded-full text-[10px] uppercase tracking-wider shadow-2xs">
                  {districtFilter === 'gaziosmanpasa' ? 'Gaziosmanpaşa' : districtFilter === 'arnavutkoy' ? 'Arnavutköy' : districtFilter === 'sultangazi' ? 'Sultangazi' : 'Tüm Bölgeler'}
                </span>
              </div>
              <p className="text-xs text-amber-100/90 font-medium mt-0.5">
                Faaliyet türlerine ve pozlara göre adet ve metraj brifingi.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 bg-white/10 hover:bg-white/20 rounded-xl text-white transition-colors cursor-pointer"
            title="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* District Selector & Filter Toolbar */}
        <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 shrink-0 space-y-3">
          
          {/* Row 1: District Tabs & Date Range */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            
            {/* District Selector Tabs */}
            <div className="flex items-center gap-1 bg-slate-200/90 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => setDistrictFilter('gaziosmanpasa')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  districtFilter === 'gaziosmanpasa'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-white/50'
                }`}
              >
                Gaziosmanpaşa
              </button>
              <button
                type="button"
                onClick={() => setDistrictFilter('arnavutkoy')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  districtFilter === 'arnavutkoy'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-white/50'
                }`}
              >
                Arnavutköy
              </button>
              <button
                type="button"
                onClick={() => setDistrictFilter('sultangazi')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  districtFilter === 'sultangazi'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-white/50'
                }`}
              >
                Sultangazi
              </button>
              <button
                type="button"
                onClick={() => setDistrictFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  districtFilter === 'all'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-white/50'
                }`}
              >
                Tümü
              </button>
            </div>

            {/* Dates & Presets */}
            {/* Month Selectors & Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
                <Calendar className="w-4 h-4 text-amber-600 shrink-0" />
                <span className="text-xs font-bold text-slate-700">Başlangıç:</span>
                <select
                  value={startMonth}
                  onChange={(e) => {
                    setStartMonth(e.target.value);
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="text-xs font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="">İlk Ay ({pozStats.orderedMonths[0] || 'Tümü'})</option>
                  {pozStats.orderedMonths.map((m: string) => (
                    <option key={`sm-${m}`} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 shadow-2xs">
                <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-xs font-bold text-slate-700">Bitiş:</span>
                <select
                  value={endMonth}
                  onChange={(e) => {
                    setEndMonth(e.target.value);
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="text-xs font-bold text-slate-900 bg-transparent focus:outline-none cursor-pointer"
                >
                  <option value="">Son Ay ({pozStats.orderedMonths[pozStats.orderedMonths.length - 1] || 'Tümü'})</option>
                  {pozStats.orderedMonths.map((m: string) => (
                    <option key={`em-${m}`} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              {/* Reset Filter Button */}
              {(startMonth || endMonth || startDate || endDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                    setStartMonth('');
                    setEndMonth('');
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-900 border border-amber-500/40 text-xs font-black flex items-center gap-1 transition-all cursor-pointer shadow-2xs active:scale-95"
                  title="Filtreyi kaldırıp tüm ayları göster"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Tüm Ayları Göster</span>
                </button>
              )}
            </div>
          </div>
          {/* Row 2: Search Bar & Export Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/80">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Faaliyet veya poz açıklaması ara..."
                className="w-full pl-9 pr-7 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Export Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  exportBrifingModalToExcel({
                    districtLabel:
                      districtFilter === 'gaziosmanpasa' ? 'Gaziosmanpaşa' :
                      districtFilter === 'arnavutkoy' ? 'Arnavutköy' :
                      districtFilter === 'sultangazi' ? 'Sultangazi' : 'Tüm Bölgeler',
                    coveredMonths: pozStats.coveredMonths,
                    stats: filteredModalStats,
                    totalCount: modalTotals.totalCount,
                    totalMeters: modalTotals.totalMeters,
                  })
                }
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer border border-emerald-500/40"
                title="Seçili döneme ait brifing özetini Excel (.xlsx) olarak indir"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
                <span>Excel İndir</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  exportBrifingModalToPDF({
                    districtLabel:
                      districtFilter === 'gaziosmanpasa' ? 'Gaziosmanpaşa' :
                      districtFilter === 'arnavutkoy' ? 'Arnavutköy' :
                      districtFilter === 'sultangazi' ? 'Sultangazi' : 'Tüm Bölgeler',
                    coveredMonths: pozStats.coveredMonths,
                    stats: filteredModalStats,
                    totalCount: modalTotals.totalCount,
                    totalMeters: modalTotals.totalMeters,
                  })
                }
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer border border-rose-500/40"
                title="Seçili döneme ait brifing özetini PDF (.pdf) olarak indir"
              >
                <FileText className="w-4 h-4 text-rose-200" />
                <span>PDF İndir</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Main Content: Show all POZs */}
        <div className="p-5 overflow-y-auto space-y-6 flex-1 custom-scrollbar">
          
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm transition-all">
            <div className="bg-gradient-to-r from-slate-700 via-slate-800 to-slate-900 px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 backdrop-blur-md rounded-xl text-white shadow-2xs">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-black text-sm tracking-wide text-white">Tüm Pozlar, Metraj ve Adetleri</h4>
                  <p className="text-[11px] text-white/80 font-medium">
                    Mutfak verilerinden seçilen tarih/hakediş aralığına göre hesaplanan metraj ve adet dağılımı.
                  </p>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 text-slate-600 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 w-16 text-center">Poz No</th>
                    <th className="py-2.5 px-4">Faaliyet / Poz Açıklaması</th>
                    <th className="py-2.5 px-4 text-right w-36">Metraj</th>
                    <th className="py-2.5 px-4 text-right w-32">Adet (Ad.)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                  {filteredModalStats.map((poz: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4 text-center font-mono text-slate-500 font-bold">{poz.pozNo || '-'}</td>
                      <td className="py-2.5 px-4 font-bold text-slate-900">{poz.pozAciklama}</td>
                      <td className="py-2.5 px-4 text-right font-mono font-black text-teal-700">
                        {poz.meters > 0 ? poz.meters.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-black text-purple-700">
                        {poz.count > 0 ? `${poz.count.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} Ad.` : '-'}
                      </td>
                    </tr>
                  ))}
                  
                  {pozStats.unmatchedCount > 0 && (
                    <tr className="bg-orange-50/50 hover:bg-orange-50 transition-colors">
                      <td className="py-2.5 px-4 text-center font-mono text-orange-600 font-bold">DİĞER</td>
                      <td className="py-2.5 px-4 font-bold text-orange-900">
                        Eşleşmeyen / Diğer Faaliyetler
                        <div className="text-[10px] text-orange-600/70 font-normal mt-0.5">Listede tanımlı olmayan poz açıklamaları</div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-black text-orange-700">
                        {pozStats.unmatchedMeters > 0 ? pozStats.unmatchedMeters.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-black text-orange-700">-</td>
                    </tr>
                  )}
                </tbody>
                <tfoot className="bg-slate-100/90 font-black text-slate-900 border-t-2 border-slate-300">
                  <tr>
                    <td colSpan={2} className="py-3 px-4 text-right font-black uppercase text-xs tracking-wider text-slate-800">
                      GENEL TOPLAM:
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-black text-teal-800 text-sm">
                      {modalTotals.totalMeters.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-black text-purple-800 text-sm">
                      {modalTotals.totalCount.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} Ad.
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div className="text-xs text-slate-600 font-medium">
            Belirtilen tarih aralığına uygun hakedişlerdeki Mutfak (metraj) verileri derlenmiştir.
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
          >
            Kapat
          </button>
        </div>

      </div>
    </div>
  );
};
