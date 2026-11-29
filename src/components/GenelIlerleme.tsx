import React, { useMemo, useState } from 'react';
import { useFirestoreSync } from '../lib/useFirestoreSync';
import { PozRow, INITIAL_POZ_DATA, INITIAL_BILGILER_POZ_LIST } from '../data/initialPozData';
import { parseTurkishFloat, round2 } from '../utils/numberUtils';
import { WorkOrder } from '../types';
import { 
  PieChart, 
  Maximize2, 
  X, 
  FileText, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp, 
  ShieldAlert, 
  Sparkles, 
  RefreshCw,
  BarChart3,
  Coins,
  Percent,
  Building2,
  Landmark,
  Layers,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

interface BilgilerData {
  isBaslangicTarihi: string;
  hakedisTarihi: string;
  isinBitisTarihi: string;
  sozlesmeBedeli: string;
  fiyatFarkiEndeksi: string;
  gunlukKullanilanBedel: string;
  isKesfi?: string;
  ihaleSuresiGun: string;
  gerceklesenKirim: string;
  teklifKirim: string;
  calisilanGun: string;
  fiyatFarkiKatsayisi: string;
  hakedisNo: string;
  ilce1?: string;
  ilce2?: string;
  ilce3?: string;
  herHakedisteGirilecekBaslik?: string;
  sadece1KereGirilecekBaslik?: string;
  veriGirilmeyecekBaslik?: string;
  labelHakedisTarihi?: string;
  labelFiyatFarkiEndeksi?: string;
  labelCalisilacakIlceler?: string;
  labelIsBaslangicTarihi?: string;
  labelIhaleSuresiGun?: string;
  labelTeklifKirim?: string;
  labelFiyatFarkiKatsayisi?: string;
  labelHakedisNo?: string;
  labelIsinBitisTarihi?: string;
  labelSozlesmeBedeli?: string;
  labelGunlukKullanilanBedel?: string;
  labelGerceklesenKirim?: string;
  labelCalisilanGun?: string;
}

interface BilgilerPozInfo {
  id: string;
  pozNo: string;
  pozAciklama: string;
  toplamKesif: string;
  arnavutkoy: string;
  sultangazi: string;
  gaziosmanpasa: string;
  yukleniciFiyati: string;
  iskiFiyati: string;
}

const formatDateTurkish = (dateStr: string | undefined): string => {
  if (!dateStr || !dateStr.trim()) return '';
  const str = dateStr.trim();
  if (str.includes('-')) {
    const parts = str.split('-');
    if (parts.length === 3) {
      const [y, m, d] = parts;
      if (y.length === 4) {
        return `${d.padStart(2, '0')}.${m.padStart(2, '0')}.${y}`;
      }
    }
  } else if (str.includes('.')) {
    const parts = str.split('.');
    if (parts.length === 3) {
      const [d, m, y] = parts;
      return `${d.padStart(2, '0')}.${m.padStart(2, '0')}.${y}`;
    }
  }
  return str;
};

const parseDateStr = (dateStr: string | undefined): Date | null => {
  if (!dateStr || !dateStr.trim()) return null;
  const str = dateStr.trim();
  const sep = str.includes('-') ? '-' : str.includes('.') ? '.' : null;
  if (!sep) return null;
  const parts = str.split(sep).map(p => parseInt(p, 10));
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  
  const [p1, p2, p3] = parts;
  if (p1 > 31) {
    return new Date(p1, p2 - 1, p3);
  } else if (p3 > 0) {
    return new Date(p3, p2 - 1, p1);
  }
  return null;
};

const calcToplamBitmeSuresiAy = (bitisStr: string | undefined, baslangicStr: string | undefined): string => {
  const bitis = parseDateStr(bitisStr);
  const baslangic = parseDateStr(baslangicStr);
  if (!bitis || !baslangic) return '';
  const diffTime = bitis.getTime() - baslangic.getTime();
  if (diffTime <= 0) return '0';
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  const months = Math.round(diffDays / 30);
  return String(months);
};// Circular DonutGauge Component for "İHALE % DURUMU"
const DonutGauge: React.FC<{
  percent: number;
  label: string;
  subLabel?: string;
  gradientFrom: string;
  gradientTo: string;
  strokeColor: string;
  badgeBg: string;
  textColor: string;
  centerText?: string;
}> = ({
  percent,
  label,
  subLabel,
  gradientFrom,
  gradientTo,
  strokeColor,
  badgeBg,
  textColor,
  centerText
}) => {
  const p = Math.min(Math.max(percent, 0), 100);
  const size = 150;
  const strokeWidth = 12;
  const center = size / 2;
  const radius = center - strokeWidth - 4;
  const circumference = 2 * Math.PI * radius;
  const activeOffset = circumference - (p / 100) * circumference;

  const angleDeg = -90 + (p / 100) * 360;
  const angleRad = (angleDeg * Math.PI) / 180;
  const tipX = center + radius * Math.cos(angleRad);
  const tipY = center + radius * Math.sin(angleRad);

  const displayVal = centerText || `%${p.toFixed(2).replace('.', ',')}`;
  const cleanId = label.replace(/[^a-zA-Z0-9]/g, '');
  const gradientId = `gaugeGrad-${cleanId}`;

  return (
    <div className="flex flex-col items-center justify-between h-full w-full p-2 bg-white">
      <div className="relative w-32 h-32 sm:w-36 sm:h-36 md:w-40 md:h-40 flex items-center justify-center my-auto">
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full overflow-visible">
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={gradientFrom} />
              <stop offset="100%" stopColor={gradientTo} />
            </linearGradient>
          </defs>

          {/* Track Background */}
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
          />

          {/* Inner Accent Ring */}
          <circle
            cx={center}
            cy={center}
            r={radius - strokeWidth / 2 - 3}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="0.8"
            className="opacity-70"
          />

          {/* Active Progress Arc */}
          {p > 0 && (
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={`url(#${gradientId})`}
              strokeWidth={strokeWidth}
              strokeDasharray={`${circumference} ${circumference}`}
              style={{
                strokeDashoffset: activeOffset,
                transformOrigin: `${center}px ${center}px`,
                transform: 'rotate(-90deg)',
              }}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
          )}

          {/* Tip Glowing Dot Indicator */}
          {p > 0 && p < 100 && (
            <g className="transition-all duration-1000 ease-out">
              <circle
                cx={tipX}
                cy={tipY}
                r={strokeWidth / 2 + 1}
                fill="#ffffff"
                stroke={strokeColor}
                strokeWidth="2"
              />
              <circle
                cx={tipX}
                cy={tipY}
                r="2.5"
                fill={gradientFrom}
              />
            </g>
          )}
        </svg>

        {/* Center Display Card */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2">
          <div className="bg-slate-50/95 backdrop-blur-xs border border-slate-200/90 rounded-xl px-2 py-0.5 shadow-2xs flex flex-col items-center">
            <span className={`text-sm sm:text-base md:text-lg font-black tracking-tight ${textColor}`}>
              {displayVal}
            </span>
            <span className="text-[8px] sm:text-[9px] font-black text-slate-500 uppercase tracking-wider">
              GERÇEKLEŞME
            </span>
          </div>
        </div>
      </div>

      <div className={`w-full text-[10px] sm:text-[11px] font-black text-center uppercase tracking-wide px-2 py-1 rounded-lg border shadow-2xs mt-2 ${badgeBg}`}>
        <div>{label}</div>
        {subLabel && <div className="text-[9px] font-bold opacity-85 mt-0.2">{subLabel}</div>}
      </div>
    </div>
  );
};

// Progress Breakdown Horizontal Bar Card with Colorful Styling
const ProgressBreakdown: React.FC<{
  title: string;
  expectedMoney: number;
  doneMoney: number;
  diffMoney: number;
  expectedPct: number;
  donePct: number;
  diffPct: number;
  theme?: 'indigo' | 'sky' | 'emerald' | 'amber';
  icon?: React.ReactNode;
}> = ({ 
  title, 
  expectedMoney, 
  doneMoney, 
  diffMoney, 
  expectedPct, 
  donePct, 
  diffPct,
  theme = 'indigo',
  icon
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const maxPctScale = Math.max(100, expectedPct, donePct, Math.abs(diffPct));

  const expectedWidth = Math.min(Math.max((expectedPct / maxPctScale) * 100, 0), 100);
  const doneWidth = Math.min(Math.max((donePct / maxPctScale) * 100, 0), 100);
  const diffWidth = Math.min(Math.max((Math.abs(diffPct) / maxPctScale) * 100, 0), 100);

  const formatMoneyTL = (num: number) => {
    const abs = Math.abs(num).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return num < 0 ? `-₺${abs}` : `₺${abs}`;
  }

  const formatPctStr = (num: number) => {
    return `%${num.toFixed(2).replace('.', ',')}`;
  }

  // Theme configuration
  const themeStyles = {
    indigo: {
      headerBg: 'bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white',
      accentText: 'text-indigo-400',
      doneGradient: 'from-indigo-500 via-purple-600 to-indigo-700',
      doneDot: 'bg-indigo-600',
      cardBorder: 'border-indigo-200 hover:border-indigo-400',
      pillBg: 'bg-indigo-50 text-indigo-900 border-indigo-200'
    },
    sky: {
      headerBg: 'bg-gradient-to-r from-sky-900 via-blue-950 to-slate-900 text-white',
      accentText: 'text-sky-400',
      doneGradient: 'from-sky-500 via-blue-600 to-cyan-600',
      doneDot: 'bg-sky-600',
      cardBorder: 'border-sky-200 hover:border-sky-400',
      pillBg: 'bg-sky-50 text-sky-900 border-sky-200'
    },
    emerald: {
      headerBg: 'bg-gradient-to-r from-emerald-900 via-teal-950 to-slate-900 text-white',
      accentText: 'text-emerald-400',
      doneGradient: 'from-emerald-500 via-teal-600 to-green-600',
      doneDot: 'bg-emerald-600',
      cardBorder: 'border-emerald-200 hover:border-emerald-400',
      pillBg: 'bg-emerald-50 text-emerald-900 border-emerald-200'
    },
    amber: {
      headerBg: 'bg-gradient-to-r from-amber-900 via-orange-950 to-slate-900 text-white',
      accentText: 'text-amber-400',
      doneGradient: 'from-amber-500 via-orange-600 to-amber-600',
      doneDot: 'bg-amber-600',
      cardBorder: 'border-amber-200 hover:border-amber-400',
      pillBg: 'bg-amber-50 text-amber-900 border-amber-200'
    }
  }[theme];

  return (
    <>
      <div className={`flex flex-col p-3.5 sm:p-4 bg-white rounded-xl border ${themeStyles.cardBorder} shadow-xs hover:shadow-md transition-all`}>
        {/* Header Title - Clickable to expand */}
        <div 
          onClick={() => setIsExpanded(true)}
          className={`${themeStyles.headerBg} -mx-3.5 -mt-3.5 sm:-mx-4 sm:-mt-4 px-3.5 py-2.5 rounded-t-xl flex items-center justify-between cursor-pointer group shadow-2xs`}
          title="Raporu ekranda büyütmek için tıklayın"
        >
          <h4 className="text-xs sm:text-sm font-black uppercase tracking-wide truncate flex items-center gap-2 text-white">
            {icon || <BarChart3 className={`w-4 h-4 ${themeStyles.accentText}`} />}
            <span>{title}</span>
          </h4>
          <div className="flex items-center gap-1 text-[11px] font-bold text-white/80 bg-white/10 hover:bg-white/20 px-2 py-0.5 rounded-md transition-all shrink-0">
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Büyüt</span>
          </div>
        </div>

        <div className="flex flex-col gap-3 mt-3 cursor-pointer" onClick={() => setIsExpanded(true)}>
          {/* Row 1: Olması Gereken */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center text-xs font-bold text-slate-700">
              <span className="flex items-center gap-1.5 text-slate-800 font-extrabold">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-700 inline-block shrink-0"></span>
                Olması Gereken
              </span>
              <div className="flex items-center gap-2 font-mono">
                <span className="text-slate-900 font-black text-xs sm:text-sm">{formatMoneyTL(expectedMoney)}</span>
                <span className="bg-slate-100 text-slate-800 font-extrabold px-2 py-0.5 rounded-md text-xs border border-slate-300 min-w-[58px] text-center shadow-2xs">
                  {formatPctStr(expectedPct)}
                </span>
              </div>
            </div>
            <div className="w-full bg-slate-100 h-3.5 rounded-full overflow-hidden border border-slate-200/80 shadow-inner">
              <div
                className="bg-slate-700 h-full rounded-full transition-all duration-500 shadow-xs"
                style={{ width: `${expectedWidth}%` }}
                title={`Olması Gereken: ${formatPctStr(expectedPct)}`}
              />
            </div>
          </div>

          {/* Row 2: Yapılan */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center text-xs font-bold text-slate-700">
              <span className="flex items-center gap-1.5 font-extrabold text-slate-900">
                <span className={`w-2.5 h-2.5 rounded-full ${themeStyles.doneDot} inline-block shrink-0`}></span>
                Yapılan
              </span>
              <div className="flex items-center gap-2 font-mono">
                <span className="text-slate-950 font-black text-xs sm:text-sm">{formatMoneyTL(doneMoney)}</span>
                <span className={`${themeStyles.pillBg} font-extrabold px-2 py-0.5 rounded-md text-xs border min-w-[58px] text-center shadow-2xs`}>
                  {formatPctStr(donePct)}
                </span>
              </div>
            </div>
            <div className="w-full bg-slate-100 h-3.5 rounded-full overflow-hidden border border-slate-200/80 shadow-inner">
              <div
                className={`bg-gradient-to-r ${themeStyles.doneGradient} h-full rounded-full transition-all duration-500 shadow-xs`}
                style={{ width: `${doneWidth}%` }}
                title={`Yapılan: ${formatPctStr(donePct)}`}
              />
            </div>
          </div>

          {/* Row 3: Fark */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center text-xs font-bold text-slate-700">
              <span className={`flex items-center gap-1.5 font-extrabold ${diffMoney >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                <span className={`w-2.5 h-2.5 rounded-full inline-block shrink-0 ${diffMoney >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                Fark
              </span>
              <div className="flex items-center gap-2 font-mono">
                <span className={`font-black text-xs sm:text-sm ${diffMoney >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {formatMoneyTL(diffMoney)}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md text-xs font-extrabold border min-w-[58px] text-center shadow-2xs ${
                    diffPct >= 0
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-rose-50 text-rose-700 border-rose-300'
                  }`}
                >
                  {formatPctStr(diffPct)}
                </span>
              </div>
            </div>
            <div className="w-full bg-slate-100 h-3.5 rounded-full overflow-hidden border border-slate-200/80 shadow-inner">
              <div
                className={`h-full rounded-full transition-all duration-500 shadow-xs ${
                  diffPct >= 0
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600'
                    : 'bg-gradient-to-r from-rose-500 to-red-600'
                }`}
                style={{ width: `${diffWidth}%` }}
                title={`Fark: ${formatPctStr(diffPct)}`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Enlarged Center Modal View */}
      {isExpanded && (
        <div
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-md z-50 flex items-center justify-center p-4 sm:p-6 animate-fadeIn"
          onClick={() => setIsExpanded(false)}
        >
          <div
            className="bg-white border-2 border-slate-300 rounded-3xl shadow-2xl p-6 sm:p-8 max-w-2xl w-full flex flex-col gap-6 relative transform transition-all cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={`${themeStyles.headerBg} -mx-6 -mt-6 sm:-mx-8 sm:-mt-8 p-5 sm:p-6 rounded-t-3xl flex items-center justify-between`}>
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white/20 text-white rounded-2xl shadow-xs">
                  <Maximize2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-white uppercase tracking-wide flex items-center gap-2">
                    {icon}
                    <span>{title}</span>
                  </h3>
                  <p className="text-xs font-bold text-white/80 mt-0.5">YAKINLAŞTIRILMIŞ DETAYLI RAPOR GÖRÜNÜMÜ</p>
                </div>
              </div>
              <button
                onClick={() => setIsExpanded(false)}
                className="p-2.5 text-white/70 hover:text-white hover:bg-white/20 rounded-2xl transition-colors cursor-pointer"
                title="Kapat"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Enlarged Details Body */}
            <div className="flex flex-col gap-6 my-2">
              {/* Row 1: Olması Gereken */}
              <div className="flex flex-col gap-2.5 bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-300 shadow-2xs">
                <div className="flex justify-between items-center text-sm sm:text-base font-bold text-slate-700">
                  <span className="flex items-center gap-2 text-slate-800 font-black text-base sm:text-lg">
                    <span className="w-4 h-4 rounded-full bg-slate-700 inline-block shrink-0"></span>
                    Olması Gereken
                  </span>
                  <div className="flex items-center gap-3 font-mono">
                    <span className="text-slate-900 font-black text-lg sm:text-2xl">{formatMoneyTL(expectedMoney)}</span>
                    <span className="bg-slate-200 text-slate-900 font-extrabold px-3 py-1 rounded-xl text-sm sm:text-base border border-slate-300 min-w-[75px] text-center shadow-xs">
                      {formatPctStr(expectedPct)}
                    </span>
                  </div>
                </div>
                <div className="w-full bg-slate-200 h-5 rounded-full overflow-hidden border border-slate-300 shadow-inner mt-1">
                  <div
                    className="bg-slate-700 h-full rounded-full transition-all duration-500 shadow-xs"
                    style={{ width: `${expectedWidth}%` }}
                  />
                </div>
              </div>

              {/* Row 2: Yapılan */}
              <div className="flex flex-col gap-2.5 bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-300 shadow-2xs">
                <div className="flex justify-between items-center text-sm sm:text-base font-bold text-slate-700">
                  <span className="flex items-center gap-2 text-slate-900 font-black text-base sm:text-lg">
                    <span className={`w-4 h-4 rounded-full ${themeStyles.doneDot} inline-block shrink-0`}></span>
                    Yapılan
                  </span>
                  <div className="flex items-center gap-3 font-mono">
                    <span className="text-slate-950 font-black text-lg sm:text-2xl">{formatMoneyTL(doneMoney)}</span>
                    <span className={`${themeStyles.pillBg} font-extrabold px-3 py-1 rounded-xl text-sm sm:text-base border min-w-[75px] text-center shadow-xs`}>
                      {formatPctStr(donePct)}
                    </span>
                  </div>
                </div>
                <div className="w-full bg-slate-200 h-5 rounded-full overflow-hidden border border-slate-300 shadow-inner mt-1">
                  <div
                    className={`bg-gradient-to-r ${themeStyles.doneGradient} h-full rounded-full transition-all duration-500 shadow-xs`}
                    style={{ width: `${doneWidth}%` }}
                  />
                </div>
              </div>

              {/* Row 3: Fark */}
              <div className={`flex flex-col gap-2.5 p-4 sm:p-5 rounded-2xl border shadow-2xs ${diffMoney >= 0 ? 'bg-emerald-50/70 border-emerald-200' : 'bg-rose-50/70 border-rose-200'}`}>
                <div className="flex justify-between items-center text-sm sm:text-base font-bold text-slate-700">
                  <span className={`flex items-center gap-2 font-black text-base sm:text-lg ${diffMoney >= 0 ? 'text-emerald-900' : 'text-rose-900'}`}>
                    <span className={`w-4 h-4 rounded-full inline-block shrink-0 ${diffMoney >= 0 ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                    Fark
                  </span>
                  <div className="flex items-center gap-3 font-mono">
                    <span className={`font-black text-lg sm:text-2xl ${diffMoney >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
                      {formatMoneyTL(diffMoney)}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-xl text-sm sm:text-base font-extrabold border min-w-[75px] text-center shadow-xs ${
                        diffPct >= 0
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                          : 'bg-rose-100 text-rose-900 border-rose-300'
                      }`}
                    >
                      {formatPctStr(diffPct)}
                    </span>
                  </div>
                </div>
                <div className="w-full bg-slate-200 h-5 rounded-full overflow-hidden border border-slate-300 shadow-inner mt-1">
                  <div
                    className={`h-full rounded-full transition-all duration-500 shadow-xs ${
                      diffPct >= 0
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-600'
                        : 'bg-gradient-to-r from-rose-500 to-red-600'
                    }`}
                    style={{ width: `${diffWidth}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <span className="text-xs text-slate-500 font-bold">Kapatmak için herhangi bir yere veya butona tıklayın</span>
              <button
                onClick={() => setIsExpanded(false)}
                className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-md transition-all cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const GenelIlerleme: React.FC = () => {
  const [bilgilerData] = useFirestoreSync<BilgilerData>('app_state/bilgiler_data', {
    isBaslangicTarihi: '',
    hakedisTarihi: '',
    isinBitisTarihi: '',
    sozlesmeBedeli: '',
    fiyatFarkiEndeksi: '',
    gunlukKullanilanBedel: '',
    hakedisNo: '1',
    ihaleSuresiGun: '',
    gerceklesenKirim: '',
    teklifKirim: '',
    calisilanGun: '',
    fiyatFarkiKatsayisi: ''
  });

  const [bilgilerPozList] = useFirestoreSync<BilgilerPozInfo[]>('app_state/bilgiler_poz_list', INITIAL_BILGILER_POZ_LIST as any);
  const [mutfakPozList] = useFirestoreSync<PozRow[]>('app_state/poz_icmal_data', INITIAL_POZ_DATA);
  const [gorevlendirmePozList] = useFirestoreSync<PozRow[]>('app_state/gorevlendirme_data', INITIAL_POZ_DATA);

  const [workOrders] = useFirestoreSync<WorkOrder[]>('app_state/workOrders', []);

  // Determine latest hakediş (Son Hakediş) automatically from Mutfak & Bilgiler
  const hakedisNo = useMemo(() => {
    let lastHNo = 1;
    if (mutfakPozList && Array.isArray(mutfakPozList)) {
      for (let h = 1; h <= 24; h++) {
        let totalForH = 0;
        mutfakPozList.forEach(row => {
          if (row && row.hakedisData) {
            const hd = row.hakedisData[h] || row.hakedisData[String(h)];
            if (hd) {
              totalForH += (parseTurkishFloat(hd.arnavutkoy) || 0) + (parseTurkishFloat(hd.sultangazi) || 0) + (parseTurkishFloat(hd.gaziosman) || 0);
            }
          }
        });
        if (totalForH > 0) {
          lastHNo = h;
        }
      }
    }
    const bilgilerH = parseInt(bilgilerData?.hakedisNo || '1', 10);
    if (!isNaN(bilgilerH) && bilgilerH > lastHNo && bilgilerH <= 24) {
      lastHNo = bilgilerH;
    }
    return lastHNo;
  }, [mutfakPozList, bilgilerData?.hakedisNo]);

  // Calculate dynamic total months for progress division
  const totalMonths = useMemo(() => {
    const sozlesme = parseTurkishFloat(bilgilerData?.sozlesmeBedeli);
    const gunluk = parseTurkishFloat(bilgilerData?.gunlukKullanilanBedel);
    const startDate = parseDateStr(bilgilerData?.isBaslangicTarihi);
    if (sozlesme > 0 && gunluk > 0 && startDate) {
      const durationDays = Math.round(sozlesme / gunluk);
      const bDate = new Date(startDate.getTime());
      bDate.setDate(bDate.getDate() + durationDays);
      const y = bDate.getFullYear();
      const m = String(bDate.getMonth() + 1).padStart(2, '0');
      const d = String(bDate.getDate()).padStart(2, '0');
      const bitisStr = `${y}-${m}-${d}`;
      const monthsStr = calcToplamBitmeSuresiAy(bitisStr, bilgilerData?.isBaslangicTarihi);
      const mNum = parseInt(monthsStr, 10);
      if (!isNaN(mNum) && mNum > 0) return mNum;
    }
    const monthsStr = calcToplamBitmeSuresiAy(bilgilerData?.isinBitisTarihi, bilgilerData?.isBaslangicTarihi);
    const mNum = parseInt(monthsStr, 10);
    return !isNaN(mNum) && mNum > 0 ? mNum : 24;
  }, [bilgilerData?.sozlesmeBedeli, bilgilerData?.gunlukKullanilanBedel, bilgilerData?.isBaslangicTarihi, bilgilerData?.isinBitisTarihi]);

  // Dashboard calculations based on Bilgiler hakedisNo
  const tableData = useMemo(() => {
    return bilgilerPozList.map((bilgi, index) => {
      const mutfak = mutfakPozList[index] || mutfakPozList.find(m => 
        (m.pozNo && m.pozNo === bilgi.pozNo) || 
        (m.description && m.description === bilgi.pozAciklama)
      );
      const gorevlendirme = gorevlendirmePozList[index] || gorevlendirmePozList.find(g => 
        (g.pozNo && g.pozNo === bilgi.pozNo) || 
        (g.description && g.description === bilgi.pozAciklama)
      );

      const arnExpected = (parseTurkishFloat(bilgi.arnavutkoy) || 0) / 24 * hakedisNo;
      const sulExpected = (parseTurkishFloat(bilgi.sultangazi) || 0) / 24 * hakedisNo;
      const gazExpected = (parseTurkishFloat(bilgi.gaziosmanpasa) || 0) / 24 * hakedisNo;

      let arnDone = 0;
      let sulDone = 0;
      let gazDone = 0;
      let gorDone = 0;

      if (mutfak && mutfak.hakedisData) {
        const hd = mutfak.hakedisData[hakedisNo] || mutfak.hakedisData[String(hakedisNo)];
        if (hd) {
          arnDone = parseTurkishFloat(hd.arnavutkoy) || 0;
          sulDone = parseTurkishFloat(hd.sultangazi) || 0;
          gazDone = parseTurkishFloat(hd.gaziosman) || 0;
        }
      }
      
      if (gorevlendirme && gorevlendirme.hakedisData) {
        const hd = gorevlendirme.hakedisData[1] || gorevlendirme.hakedisData['1'];
        if (hd) {
          gorDone = parseTurkishFloat(hd.gorevlendirme) || 0;
        }
      }

      return {
        id: bilgi.id,
        pozNo: bilgi.pozNo,
        pozAciklama: bilgi.pozAciklama,
        birim: bilgi.birim,
        fiyat: parseTurkishFloat(bilgi.yukleniciFiyati) || 0,
        arn: { expected: arnExpected, done: arnDone, totalKesif: parseTurkishFloat(bilgi.arnavutkoy) || 0 },
        sul: { expected: sulExpected, done: sulDone, totalKesif: parseTurkishFloat(bilgi.sultangazi) || 0 },
        gaz: { expected: gazExpected, done: gazDone, totalKesif: parseTurkishFloat(bilgi.gaziosmanpasa) || 0 },
        gor: { done: gorDone }
      }
    });
  }, [bilgilerPozList, mutfakPozList, gorevlendirmePozList, hakedisNo, totalMonths]);

  const dashboard = useMemo(() => {
    let arnExpectedMoney = 0;
    let arnDoneMoney = 0;
    let arnTotalMoney = 0;

    let sulExpectedMoney = 0;
    let sulDoneMoney = 0;
    let sulTotalMoney = 0;

    let gazExpectedMoney = 0;
    let gazDoneMoney = 0;
    let gazTotalMoney = 0;
    let gorDoneMoney = 0;

    tableData.forEach(row => {
      arnExpectedMoney += round2(row.arn.expected * row.fiyat);
      arnDoneMoney += round2(row.arn.done * row.fiyat);
      arnTotalMoney += round2(row.arn.totalKesif * row.fiyat);

      sulExpectedMoney += round2(row.sul.expected * row.fiyat);
      sulDoneMoney += round2(row.sul.done * row.fiyat);
      sulTotalMoney += round2(row.sul.totalKesif * row.fiyat);

      gazExpectedMoney += round2(row.gaz.expected * row.fiyat);
      gazDoneMoney += round2(row.gaz.done * row.fiyat);
      gazTotalMoney += round2(row.gaz.totalKesif * row.fiyat);
      gorDoneMoney += round2(row.gor.done * row.fiyat);
    });

    const calcPercents = (expectedMoney: number, doneMoney: number, totalMoney: number) => {
      const expectedPct = (100 / 24) * hakedisNo;
      const donePct = totalMoney ? (doneMoney / totalMoney * 100) : 0;
      return {
        expectedMoney,
        doneMoney,
        diffMoney: doneMoney - expectedMoney,
        expectedPct,
        donePct,
        diffPct: donePct - expectedPct
      }
    }

    const arn = calcPercents(arnExpectedMoney, arnDoneMoney, arnTotalMoney);
    const sul = calcPercents(sulExpectedMoney, sulDoneMoney, sulTotalMoney);
    const gaz = calcPercents(gazExpectedMoney, gazDoneMoney, gazTotalMoney);

    const totalExpectedMoney = arnExpectedMoney + sulExpectedMoney + gazExpectedMoney;
    const totalDoneMoney = arnDoneMoney + sulDoneMoney + gazDoneMoney + gorDoneMoney;
    const totalTotalMoney = arnTotalMoney + sulTotalMoney + gazTotalMoney;
    const genel = calcPercents(totalExpectedMoney, totalDoneMoney, totalTotalMoney);

    return { arn, sul, gaz, genel };
  }, [tableData, hakedisNo, totalMonths]);

  const cleanVal = (valStr: string | undefined) => {
    if (!valStr || !valStr.trim()) return '';
    const cleaned = valStr.replace(/[₺%]/g, '').trim();
    return cleaned.split(',')[0]; // Strip decimal cents / kuruş
  }

  // Calculations for Bottom Grid (Ayrıntılar ve Hedefler)
  const ihaleSuresi = parseTurkishFloat(bilgilerData.ihaleSuresiGun);
  const calisilanGun = parseTurkishFloat(bilgilerData.calisilanGun);

  const sozlesmeBedeliNum = parseTurkishFloat(bilgilerData.sozlesmeBedeli);
  
  // Günlük kullanılan bedel = Genel İlerleme Yapılan İş (dashboard.genel.doneMoney) / Çalışılan Gün Sayısı
  const gunlukBedelNum = (calisilanGun && calisilanGun > 0 && dashboard.genel.doneMoney > 0)
    ? (dashboard.genel.doneMoney / calisilanGun)
    : (parseTurkishFloat(bilgilerData.gunlukKullanilanBedel) || 0);

  // Format currency values with decimals / kuruş
  const sozlesmeBedeliFormatted = sozlesmeBedeliNum > 0
    ? sozlesmeBedeliNum.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : (bilgilerData.sozlesmeBedeli || '');

  const gunlukBedelFormatted = gunlukBedelNum > 0
    ? gunlukBedelNum.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : (bilgilerData.gunlukKullanilanBedel || '');
  
  const kalanBedel = sozlesmeBedeliNum - dashboard.genel.doneMoney;
  
  // İşin Tahmini Bitiş Tarihi = (Sözleşme Bedeli / Günlük Kullanılan Bedel) gün sayısı + İş Başlangıç Tarihi
  const startDate = parseDateStr(bilgilerData.isBaslangicTarihi);
  let bitisDate: Date | null = null;
  let dynamicBitisStr = bilgilerData.isinBitisTarihi;
  if (sozlesmeBedeliNum > 0 && gunlukBedelNum > 0 && startDate) {
    const durationDays = Math.round(sozlesmeBedeliNum / gunlukBedelNum);
    bitisDate = new Date(startDate.getTime());
    bitisDate.setDate(bitisDate.getDate() + durationDays);
    const y = bitisDate.getFullYear();
    const m = String(bitisDate.getMonth() + 1).padStart(2, '0');
    const d = String(bitisDate.getDate()).padStart(2, '0');
    dynamicBitisStr = `${y}-${m}-${d}`;
  } else if (gunlukBedelNum <= 0) {
    dynamicBitisStr = '-';
    bitisDate = null;
  } else {
    bitisDate = parseDateStr(bilgilerData.isinBitisTarihi);
  }

  let buHizlaKalanGun: number | string = '';
  if (gunlukBedelNum <= 0) {
    buHizlaKalanGun = '-';
  } else if (bitisDate) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const targetDate = new Date(bitisDate.getFullYear(), bitisDate.getMonth(), bitisDate.getDate());
    const diffMs = targetDate.getTime() - today.getTime();
    buHizlaKalanGun = Math.round(diffMs / (1000 * 60 * 60 * 24));
  }

  // İşin toplam bitme süresi ay = (İşin Tahmini Bitiş Tarihi - İş Başlangıç Tarihi) / 30
  const toplamBitmeSuresiAyStr = calcToplamBitmeSuresiAy(dynamicBitisStr, bilgilerData.isBaslangicTarihi);
  const toplamBitmeSuresiAyNum = parseInt(toplamBitmeSuresiAyStr, 10);
  
  // Beklenen gerçekleşme oranı = (100 / 24) * hakedisNo
  const beklenenOran = (100 / 24) * hakedisNo;

  const currentHakedisNo = parseInt(bilgilerData.hakedisNo || '0', 10) || 0;
  const isinBitmesineKalanAy = (!isNaN(toplamBitmeSuresiAyNum) && toplamBitmeSuresiAyStr !== '') 
    ? Math.max(0, toplamBitmeSuresiAyNum - currentHakedisNo) 
    : '';

  return (
    <div id="genel-ilerleme-container" className="flex flex-col gap-6 p-4 sm:p-6 pb-28 bg-slate-100 min-h-screen text-slate-900 font-sans max-w-[1750px] mx-auto w-full">
      {/* Main Report Framework Panel */}
      <div className="bg-white border border-slate-300 rounded-3xl shadow-sm p-4 sm:p-7 flex flex-col gap-6">
        
        {/* TOP SECTION: İHALE % DURUMU & İHALE PARASAL DURUMU */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 border-b border-slate-200 pb-5">
          
          {/* LEFT 4 COLS: İHALE % DURUMU */}
          <div className="xl:col-span-4 border border-slate-300 rounded-2xl overflow-hidden flex flex-col bg-white shadow-2xs">
            <h2 className="text-emerald-950 font-black text-xs sm:text-sm text-center uppercase tracking-wider py-2.5 px-4 bg-gradient-to-r from-emerald-50/90 via-teal-50/70 to-emerald-50/90 border-b border-slate-300 flex items-center justify-center gap-2.5">
              <span className="p-1.5 rounded-lg bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-xs shadow-emerald-200/80 flex items-center justify-center ring-1 ring-emerald-600/20 shrink-0">
                <Percent className="w-4 h-4 stroke-[2.5]" />
              </span>
              <span className="tracking-wide">İHALE % DURUMU</span>
            </h2>

            <div className="flex-1 flex flex-col divide-y divide-slate-200 p-3 gap-3 items-center justify-center">
              {/* Gauge 1: İHALE GERÇEKLEŞME ORANI */}
              <DonutGauge
                percent={dashboard.genel.donePct}
                label="İHALE GERÇEKLEŞME ORANI"
                subLabel="Fiili Saha Yapılan"
                gradientFrom="#0284c7"
                gradientTo="#1d4ed8"
                strokeColor="#0284c7"
                badgeBg="bg-sky-50 text-sky-950 border-sky-300"
                textColor="text-sky-900"
              />

              {/* Gauge 2: BEKLENEN GERÇEKLEŞME ORANI */}
              <DonutGauge
                percent={beklenenOran}
                centerText={`%${beklenenOran.toFixed(2).replace('.', ',')}`}
                label="BEKLENEN GERÇEKLEŞME ORANI"
                subLabel="Dönemsel Hedef"
                gradientFrom="#6366f1"
                gradientTo="#4338ca"
                strokeColor="#6366f1"
                badgeBg="bg-indigo-50 text-indigo-950 border-indigo-300"
                textColor="text-indigo-900"
              />

              {/* İleri/Geri Status */}
              <div className="pt-2 w-full flex items-center justify-center">
                {(() => {
                  const diff = dashboard.genel.donePct - beklenenOran;
                  const isIleri = diff >= 0;
                  const diffAbs = Math.abs(diff);
                  return (
                    <div className={`px-4 py-2 w-full rounded-xl flex items-center justify-center gap-2 border font-bold text-[11px] sm:text-xs tracking-wide ${isIleri ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                      {isIleri ? <TrendingUp className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                      <span>İHALEDE %{diffAbs.toFixed(2).replace('.', ',')} {isIleri ? 'İLERİDE' : 'GERİDE'}</span>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* RIGHT 8 COLS: İHALE PARASAL DURUMU */}
          <div className="xl:col-span-8 border border-slate-300 rounded-2xl overflow-hidden flex flex-col bg-white shadow-2xs">
            <h2 className="text-emerald-950 font-black text-xs sm:text-sm text-center uppercase tracking-wider py-2.5 px-4 bg-gradient-to-r from-amber-50/80 via-emerald-50/70 to-amber-50/80 border-b border-slate-300 flex items-center justify-center gap-2.5">
              <span className="p-1.5 rounded-lg bg-gradient-to-br from-amber-500 via-emerald-600 to-teal-700 text-white shadow-xs shadow-amber-200/80 flex items-center justify-center ring-1 ring-amber-600/20 shrink-0">
                <Coins className="w-4 h-4 stroke-[2.5]" />
              </span>
              <span className="tracking-wide">İHALE PARASAL DURUMU</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 p-3.5 bg-slate-50/60 flex-1">
              <ProgressBreakdown
                title="GENEL İLERLEME"
                expectedMoney={dashboard.genel.expectedMoney}
                doneMoney={dashboard.genel.doneMoney}
                diffMoney={dashboard.genel.diffMoney}
                expectedPct={dashboard.genel.expectedPct}
                donePct={dashboard.genel.donePct}
                diffPct={dashboard.genel.diffPct}
                theme="indigo"
                icon={<Landmark className="w-4 h-4 text-indigo-400" />}
              />

              <ProgressBreakdown
                title={`İLERLEME RAPORU ${bilgilerData.ilce1 || 'ARNAVUTKÖY'}`}
                expectedMoney={dashboard.arn.expectedMoney}
                doneMoney={dashboard.arn.doneMoney}
                diffMoney={dashboard.arn.diffMoney}
                expectedPct={dashboard.arn.expectedPct}
                donePct={dashboard.arn.donePct}
                diffPct={dashboard.arn.diffPct}
                theme="sky"
                icon={<Building2 className="w-4 h-4 text-sky-400" />}
              />

              <ProgressBreakdown
                title={`İLERLEME RAPORU ${bilgilerData.ilce2 || 'SULTANGAZİ'}`}
                expectedMoney={dashboard.sul.expectedMoney}
                doneMoney={dashboard.sul.doneMoney}
                diffMoney={dashboard.sul.diffMoney}
                expectedPct={dashboard.sul.expectedPct}
                donePct={dashboard.sul.donePct}
                diffPct={dashboard.sul.diffPct}
                theme="emerald"
                icon={<Building2 className="w-4 h-4 text-emerald-400" />}
              />

              <ProgressBreakdown
                title={`İLERLEME RAPORU ${bilgilerData.ilce3 || 'GAZİOSMANPAŞA'}`}
                expectedMoney={dashboard.gaz.expectedMoney}
                doneMoney={dashboard.gaz.doneMoney}
                diffMoney={dashboard.gaz.diffMoney}
                expectedPct={dashboard.gaz.expectedPct}
                donePct={dashboard.gaz.donePct}
                diffPct={dashboard.gaz.diffPct}
                theme="amber"
                icon={<Building2 className="w-4 h-4 text-amber-400" />}
              />
            </div>
          </div>

        </div>

        {/* MIDDLE SECTION: İHALE AYRINTILARI VE HEDEFLER */}
        <div className="flex flex-col gap-3">
          
          {/* Banner Title */}
          <div className="border border-rose-200/80 bg-gradient-to-r from-rose-50 via-pink-50/70 to-rose-50 rounded-xl py-2.5 px-4 text-center shadow-2xs">
            <h3 className="text-rose-950 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2.5">
              <span className="p-1.5 rounded-lg bg-gradient-to-br from-rose-600 to-pink-700 text-white shadow-xs shadow-rose-200/80 flex items-center justify-center ring-1 ring-rose-600/20 shrink-0">
                <FileText className="w-4 h-4 stroke-[2.5]" />
              </span>
              <span className="tracking-wide">İHALE AYRINTILARI VE HEDEFLER</span>
            </h3>
          </div>

          {/* Grid Cards Table */}
          <div className="border border-slate-300 rounded-2xl overflow-hidden bg-white shadow-2xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-slate-300 border-b border-slate-300">
              
              {/* Row 1 / Col 1 */}
              <div className="flex flex-col divide-y divide-slate-200">
                <div className="p-3 text-center bg-slate-50/80 min-h-[64px] flex flex-col justify-center">
                  <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wide">{bilgilerData.labelHakedisTarihi || 'HAKEDİŞ TARİHİ'}</div>
                  <div className="text-sm sm:text-base font-black text-slate-900 mt-1">{formatDateTurkish(bilgilerData.hakedisTarihi)}</div>
                </div>
                <div className="p-3 text-center bg-slate-50/80 min-h-[64px] flex flex-col justify-center">
                  <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wide">İŞİN TAHMİNİ BİTİŞ TARİHİ</div>
                  <div className="text-sm sm:text-base font-black text-rose-600 mt-1">{formatDateTurkish(dynamicBitisStr)}</div>
                </div>
                <div className="p-3 text-center bg-slate-50/80 min-h-[64px] flex flex-col justify-center">
                  <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wide">{bilgilerData.labelIsBaslangicTarihi || 'İŞ BAŞLANGIÇ TARİHİ'}</div>
                  <div className="text-sm sm:text-base font-black text-slate-900 mt-1">{formatDateTurkish(bilgilerData.isBaslangicTarihi)}</div>
                </div>
              </div>

              {/* Row 1 / Col 2 */}
              <div className="flex flex-col divide-y divide-slate-200">
                <div className="p-3 text-center bg-slate-50/80 min-h-[64px] flex flex-col justify-center">
                  <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wide">{bilgilerData.labelHakedisNo || 'HAKEDİŞ NO'}</div>
                  <div className="text-sm sm:text-base font-black text-slate-900 mt-1">{hakedisNo}</div>
                </div>
                <div className="p-3 text-center bg-slate-50/80 min-h-[64px] flex flex-col justify-center">
                  <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wide">İŞİN TOPLAM BİTME SÜRESİ AY</div>
                  <div className="text-sm sm:text-base font-black text-slate-900 mt-1">
                    {toplamBitmeSuresiAyStr}
                  </div>
                </div>
                <div className="p-3 text-center bg-slate-50/80 min-h-[64px] flex flex-col justify-center">
                  <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wide">{bilgilerData.labelSozlesmeBedeli || 'SÖZLEŞME BEDELİ'}/TL</div>
                  <div className="text-sm sm:text-base font-black text-slate-900 mt-1">{sozlesmeBedeliFormatted}</div>
                </div>
              </div>

              {/* Row 1 / Col 3 */}
              <div className="flex flex-col divide-y divide-slate-200">
                <div className="p-3 text-center bg-slate-50/80 min-h-[64px] flex flex-col justify-center">
                  <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wide">{bilgilerData.labelGunlukKullanilanBedel || 'GÜNLÜK KULLANILAN BEDEL'}/TL</div>
                  <div className="text-sm sm:text-base font-black text-slate-900 mt-1">{gunlukBedelFormatted}</div>
                </div>
                <div className="p-3 text-center bg-slate-50/80 min-h-[64px] flex flex-col justify-center">
                  <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wide">İŞİN BİTMESİNE KALAN SÜRESİ AY</div>
                  <div className="text-sm sm:text-base font-black text-slate-900 mt-1">
                    {isinBitmesineKalanAy}
                  </div>
                </div>
                <div className="p-3 text-center bg-slate-50/80 min-h-[64px] flex flex-col justify-center">
                  <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wide">{bilgilerData.labelIhaleSuresiGun || 'İHALE SÜRESİ'}/GÜN</div>
                  <div className="text-sm sm:text-base font-black text-slate-900 mt-1">{bilgilerData.ihaleSuresiGun || ''}</div>
                </div>
              </div>

              {/* Row 1 / Col 4 */}
              <div className="flex flex-col divide-y divide-slate-200">
                <div className="p-3 text-center bg-slate-50/80 min-h-[64px] flex flex-col justify-center">
                  <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wide">{bilgilerData.labelTeklifKirim || 'TEKLİF KIRIM'}/%</div>
                  <div className="text-sm sm:text-base font-black text-rose-600 mt-1">{cleanVal(bilgilerData.teklifKirim)}</div>
                </div>
                <div className="p-3 text-center bg-slate-50/80 min-h-[64px] flex flex-col justify-center">
                  <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wide">{bilgilerData.labelGerceklesenKirim || 'GERÇEKLEŞEN KIRIM'}/%</div>
                  <div className="text-sm sm:text-base font-black text-rose-600 mt-1">{cleanVal(bilgilerData.gerceklesenKirim)}</div>
                </div>
                <div className="p-3 text-center bg-slate-50/80 min-h-[64px] flex flex-col justify-center">
                  <div className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wide">{bilgilerData.labelCalisilanGun || 'ÇALIŞILAN GÜN SAYISI'}</div>
                  <div className="text-sm sm:text-base font-black text-slate-900 mt-1">{bilgilerData.calisilanGun || ''}</div>
                </div>
              </div>

            </div>

            {/* Bottom Row Banner: BU HIZLA İŞİN BİTMESİNE KALAN SÜRE/GÜN GERİ SAYIM */}
            <div className="flex flex-col sm:flex-row items-center justify-center bg-slate-50 border-t border-slate-300 p-4 sm:p-5 gap-4 text-center w-full">
              <div className="font-black text-sm sm:text-base text-slate-900 tracking-wider flex items-center justify-center gap-2 flex-wrap text-center">
                <span>BU HIZLA İŞİN BİTMESİNE KALAN SÜRE/GÜN</span>
                <span className="text-rose-600 uppercase font-black">GERİ SAYIM:</span>
              </div>
              <div className="font-black text-2xl sm:text-3xl text-rose-600 bg-white px-6 py-2 rounded-2xl border-2 border-rose-300 shadow-xs min-w-[140px] text-center">
                {buHizlaKalanGun}
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};

