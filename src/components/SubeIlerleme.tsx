import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useFirestoreSync } from '../lib/useFirestoreSync';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Wallet, BadgeTurkishLira, PlusCircle, X } from 'lucide-react';
import { PozRow, DistrictData } from '../data/initialPozData';
import { INITIAL_POZ_DATA, INITIAL_BILGILER_POZ_LIST } from '../data/initialPozData';
import { parseTurkishFloat, round2 } from '../utils/numberUtils';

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

export const SubeIlerleme: React.FC = () => {
  const [zoomedRow, setZoomedRow] = useState<any>(null);
  const [bilgilerPozList] = useFirestoreSync<BilgilerPozInfo[]>('app_state/bilgiler_poz_list', INITIAL_BILGILER_POZ_LIST as any);
  const [mutfakPozList] = useFirestoreSync<PozRow[]>('app_state/poz_icmal_data', INITIAL_POZ_DATA);
  const [gorevlendirmePozList] = useFirestoreSync<PozRow[]>('app_state/gorevlendirme_data', INITIAL_POZ_DATA);
  const [bilgilerData] = useFirestoreSync<any>('app_state/bilgiler_data', {
    isBaslangicTarihi: '21.05.2024',
    isinBitisTarihi: '06.07.2025',
    sozlesmeBedeli: '675.000.000,00',
    gunlukKullanilanBedel: '1.200.000,00'
  });

  const totalMonths = useMemo(() => {
    const sozlesme = parseTurkishFloat(bilgilerData?.sozlesmeBedeli);
    const gunluk = parseTurkishFloat(bilgilerData?.gunlukKullanilanBedel);
    const startDateStr = bilgilerData?.isBaslangicTarihi;
    let startDate: Date | null = null;
    if (startDateStr) {
      const parts = startDateStr.split(/[-.]/);
      if (parts.length === 3) {
        const [p1, p2, p3] = parts.map((p: string) => parseInt(p, 10));
        if (p1 > 31) startDate = new Date(p1, p2 - 1, p3);
        else if (p3 > 0) startDate = new Date(p3, p2 - 1, p1);
      }
    }
    if (sozlesme > 0 && gunluk > 0 && startDate) {
      const durationDays = Math.round(sozlesme / gunluk);
      return Math.max(1, Math.round(durationDays / 30));
    }
    return 24;
  }, [bilgilerData?.sozlesmeBedeli, bilgilerData?.gunlukKullanilanBedel, bilgilerData?.isBaslangicTarihi]);

  // Persistent Hakedis selection state
  const [hakedisNo, setHakedisNoState] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('sube_ilerleme_selected_hakedis');
      if (saved !== null) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 1 && parsed <= 24) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn(e);
    }
    return 1;
  });

  // Sync with Firestore doc in real-time
  useEffect(() => {
    let unsub = () => {};
    unsub = onSnapshot(
      doc(db, 'app_state/sube_ilerleme_selected_hakedis'),
      (snapshot) => {
        if (snapshot.exists()) {
          const remoteData = snapshot.data()?.data;
          if (typeof remoteData === 'number' && remoteData >= 1 && remoteData <= 24) {
            setHakedisNoState(remoteData);
            try {
              localStorage.setItem('sube_ilerleme_selected_hakedis', String(remoteData));
            } catch (e) {
              console.warn(e);
            }
          }
        }
      },
      (error) => {
        if (error.code === 'resource-exhausted') {
          console.warn('Hakedis selection Firestore quota limit exceeded. Stopping listener.');
          unsub();
        } else {
          console.warn('Hakedis selection Firestore sync warning:', error);
        }
      }
    );
    return () => unsub();
  }, []);

  const setHakedisNo = useCallback((num: number) => {
    setHakedisNoState(num);
    try {
      localStorage.setItem('sube_ilerleme_selected_hakedis', String(num));
    } catch (e) {
      console.warn(e);
    }
    // Directly persist to Firestore so it is stored remotely and survives reloads
    setDoc(doc(db, 'app_state/sube_ilerleme_selected_hakedis'), {
      data: num,
      updatedAt: new Date().toISOString()
    }).catch((err) => console.warn('Failed to save hakedis selection to Firestore:', err));
  }, []);

  // Determine latest hakediş in Mutfak (poz_icmal_data) that has non-zero total
  const maxEnteredHakedis = useMemo(() => {
    let lastHNo = 1;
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
    return lastHNo;
  }, [mutfakPozList]);

  // Active hakedis calculation bounded by maxEnteredHakedis
  const activeHakedisNo = useMemo(() => {
    return Math.min(Math.max(1, hakedisNo), maxEnteredHakedis);
  }, [hakedisNo, maxEnteredHakedis]);

  // Calculate table data
  const tableData = useMemo(() => {
    return bilgilerPozList.map((bilgi, index) => {
      // Map 1:1 by index to match Mutfak (PozIcmalSummary) exact row order
      const mutfak = mutfakPozList[index] || mutfakPozList.find(m => 
        (m.pozNo && m.pozNo === bilgi.pozNo) || 
        (m.description && m.description === bilgi.pozAciklama)
      );
      const gorevlendirme = gorevlendirmePozList[index] || gorevlendirmePozList.find(g => 
        (g.pozNo && g.pozNo === bilgi.pozNo) || 
        (g.description && g.description === bilgi.pozAciklama)
      );

      // Olması Gereken (Kümülatif)
      const arnExpected = (parseTurkishFloat(bilgi.arnavutkoy) || 0) / 24 * activeHakedisNo;
      const sulExpected = (parseTurkishFloat(bilgi.sultangazi) || 0) / 24 * activeHakedisNo;
      const gazExpected = (parseTurkishFloat(bilgi.gaziosmanpasa) || 0) / 24 * activeHakedisNo;

      // Yapılan (Mutfaktaki seçili hakediş verisini direkt alıyoruz)
      let arnDone = 0;
      let sulDone = 0;
      let gazDone = 0;
      let gorDone = 0;

      if (mutfak && mutfak.hakedisData) {
        const hd = mutfak.hakedisData[activeHakedisNo] || mutfak.hakedisData[String(activeHakedisNo)];
        if (hd) {
          arnDone = parseTurkishFloat(hd.arnavutkoy) || 0;
          sulDone = parseTurkishFloat(hd.sultangazi) || 0;
          gazDone = parseTurkishFloat(hd.gaziosman) || 0;
        }
      }
      
      if (gorevlendirme && gorevlendirme.hakedisData) {
        // Görevlendirme is single column (usually mapped to 1 in hakedisData)
        const hd = gorevlendirme.hakedisData[1] || gorevlendirme.hakedisData['1'];
        if (hd) {
          gorDone = parseTurkishFloat(hd.gorevlendirme) || 0;
        }
      }

      return {
        id: bilgi.id,
        pozNo: bilgi.pozNo,
        pozAciklama: bilgi.pozAciklama,
        fiyat: parseTurkishFloat(bilgi.yukleniciFiyati) || 0,
        arn: {
          expected: arnExpected,
          done: arnDone,
          diff: arnDone - arnExpected,
          totalKesif: parseTurkishFloat(bilgi.arnavutkoy) || 0
        },
        sul: {
          expected: sulExpected,
          done: sulDone,
          diff: sulDone - sulExpected,
          totalKesif: parseTurkishFloat(bilgi.sultangazi) || 0
        },
        gaz: {
          expected: gazExpected,
          done: gazDone,
          diff: gazDone - gazExpected,
          totalKesif: parseTurkishFloat(bilgi.gaziosmanpasa) || 0
        },
        gor: {
          done: gorDone
        }
      };
    });
  }, [bilgilerPozList, mutfakPozList, gorevlendirmePozList, activeHakedisNo, totalMonths]);

  // Calculate Dashboard data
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
      const expectedPct = (100 / 24) * activeHakedisNo;
      const donePct = totalMoney ? (doneMoney / totalMoney * 100) : 0;
      return {
        expectedMoney,
        doneMoney,
        diffMoney: doneMoney - expectedMoney,
        expectedPct,
        donePct,
        diffPct: donePct - expectedPct
      };
    };

    const arn = calcPercents(arnExpectedMoney, arnDoneMoney, arnTotalMoney);
    const sul = calcPercents(sulExpectedMoney, sulDoneMoney, sulTotalMoney);
    const gaz = calcPercents(gazExpectedMoney, gazDoneMoney, gazTotalMoney);

    const totalExpectedMoney = arnExpectedMoney + sulExpectedMoney + gazExpectedMoney;
    const totalDoneMoney = arnDoneMoney + sulDoneMoney + gazDoneMoney + gorDoneMoney;
    const totalTotalMoney = arnTotalMoney + sulTotalMoney + gazTotalMoney;
    const genel = calcPercents(totalExpectedMoney, totalDoneMoney, totalTotalMoney);

    return { arn, sul, gaz, genel };
  }, [tableData, activeHakedisNo, totalMonths]);

  const formatTL = (val: number, isDiff = false) => {
    if (val === undefined || val === null || isNaN(val)) return '₺0';
    const rounded = Math.round(val);
    const absFormatted = Math.abs(rounded).toLocaleString('tr-TR', { maximumFractionDigits: 0 });
    if (rounded < 0) {
      return `-₺${absFormatted}`;
    }
    if (isDiff && rounded > 0) {
      return `+₺${absFormatted}`;
    }
    return `₺${absFormatted}`;
  };

  const getTitleBadgeStyle = (t: string) => {
    if (t === 'ARNAVUTKÖY') return 'bg-emerald-100 text-emerald-900 border-emerald-300';
    if (t === 'SULTANGAZİ') return 'bg-amber-100 text-amber-950 border-amber-300';
    if (t === 'GAZİOSMANPAŞA') return 'bg-purple-100 text-purple-900 border-purple-300';
    return 'bg-blue-100 text-blue-900 border-blue-300';
  };

  const DashboardCard = ({ title, data }: { title: string, data: any }) => (
    <div className="flex-1 min-w-[280px] bg-white border border-slate-200 rounded-2xl p-5 flex flex-col gap-4 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none group-hover:bg-sky-50 transition-colors"></div>
      
      <div className="relative z-10 flex justify-between items-center">
        <h3 className={`text-xs font-black tracking-wider uppercase px-3 py-1 rounded-xl border shadow-xs ${getTitleBadgeStyle(title)}`}>
          {title}
        </h3>
      </div>
      
      <div className="relative z-10 flex flex-col gap-4 text-sm font-semibold mt-1">
        
        {/* Olması Gereken */}
        <div>
          <div className="flex justify-between items-end mb-1.5">
            <span className="text-indigo-600 font-bold text-xs">Olması Gereken</span>
            <span className="text-indigo-950 font-extrabold text-base">{formatTL(data.expectedMoney)}</span>
          </div>
          <div className="w-full bg-indigo-100/60 shadow-inner h-4 rounded-full overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-500 via-indigo-600 to-indigo-700 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(data.expectedPct, 100)}%` }}></div>
          </div>
        </div>

        {/* Yapılan */}
        <div>
          <div className="flex justify-between items-end mb-1.5">
            <span className="text-sky-600 font-bold text-xs">Yapılan</span>
            <span className="text-sky-700 font-extrabold text-base">{formatTL(data.doneMoney)}</span>
          </div>
          <div className="w-full bg-sky-100/50 shadow-inner h-4 rounded-full overflow-hidden">
            <div className="bg-gradient-to-r from-sky-400 to-sky-600 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(data.donePct, 100)}%` }}></div>
          </div>
        </div>

        {/* Fark */}
        <div>
          <div className="flex justify-between items-end mb-1.5">
            <span className={data.diffMoney >= 0 ? 'text-emerald-600 font-bold text-xs' : 'text-rose-600 font-bold text-xs'}>Fark</span>
            <span className={data.diffMoney >= 0 ? 'text-emerald-700 font-extrabold text-base' : 'text-rose-700 font-extrabold text-base'}>
              {formatTL(data.diffMoney, true)}
            </span>
          </div>
          <div className={`w-full shadow-inner h-4 rounded-full overflow-hidden ${data.diffMoney >= 0 ? 'bg-emerald-100/50' : 'bg-rose-100/50'}`}>
            <div className={`h-full rounded-full transition-all duration-500 ${data.diffMoney >= 0 ? 'bg-gradient-to-r from-emerald-400 to-emerald-500' : 'bg-gradient-to-r from-rose-400 to-rose-500'}`} style={{ width: `${Math.min(Math.abs(data.diffPct), 100)}%` }}></div>
          </div>
        </div>

      </div>

      <div className="relative z-10 mt-3 grid grid-cols-3 gap-2 text-center border-t border-slate-100 pt-4 text-slate-500">
        <div className="flex flex-col items-center justify-center p-1.5 bg-indigo-50/80 rounded-lg">
          <div className="mb-0.5 text-indigo-700 font-semibold text-[10px]">Olması Gereken %</div>
          <div className="font-extrabold text-indigo-950 text-sm">{data.expectedPct.toFixed(2)}%</div>
        </div>
        <div className="flex flex-col items-center justify-center p-1.5 bg-sky-50 rounded-lg">
          <div className="mb-0.5 text-sky-700 font-semibold text-[10px]">Yapılan %</div>
          <div className="font-extrabold text-sky-800 text-sm">{data.donePct.toFixed(2)}%</div>
        </div>
        <div className={`flex flex-col items-center justify-center p-1.5 rounded-lg ${data.diffPct >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          <div className="mb-0.5 font-semibold text-[10px]">Fark %</div>
          <div className="font-extrabold text-sm">
            {data.diffPct >= 0 ? '+' : ''}{data.diffPct.toFixed(2)}%
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-5 h-full">
      {/* Top Title & Dashboard */}
      <div className="pt-1 pb-2 transition-all flex flex-col gap-4 border-b border-slate-200/80">
        <div className="bg-emerald-50 border border-emerald-200/80 p-3.5 sm:p-4 rounded-2xl shadow-xs flex items-center justify-between">
          <h1 className="text-xl sm:text-2xl font-black text-emerald-950 flex items-center gap-3">
            <span>Aylık Para Harcama Durumu</span>
            <BadgeTurkishLira className="w-8 h-8 sm:w-10 sm:h-10 text-emerald-600 drop-shadow-md shrink-0" />
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <DashboardCard title="ARNAVUTKÖY" data={dashboard.arn} />
          <DashboardCard title="SULTANGAZİ" data={dashboard.sul} />
          <DashboardCard title="GAZİOSMANPAŞA" data={dashboard.gaz} />
          <DashboardCard title="GENEL" data={dashboard.genel} />
        </div>
      </div>

      {/* Hakedis Selector */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col xl:flex-row items-center gap-4 justify-between">
        <div className="flex items-center gap-3 font-extrabold text-slate-700 shrink-0">
          <span className="text-sm">HAKEDİŞ SEÇİMİ</span>
          <span className="text-2xl font-black text-sky-600 bg-sky-50 border border-sky-100 w-12 h-12 flex items-center justify-center rounded-xl shadow-2xs">{activeHakedisNo}</span>
        </div>
        
        <div className="w-full overflow-x-auto pb-1 xl:pb-0">
          <div className="flex gap-1 border border-slate-200 bg-slate-50 p-1.5 rounded-xl min-w-[640px] w-full">
            {Array.from({ length: 24 }, (_, i) => i + 1).map(num => {
              const isMaxEntered = num === maxEnteredHakedis;
              const isDisabled = num > maxEnteredHakedis;
              const isSelected = num === activeHakedisNo;

              let btnClass = "flex-1 h-10 min-w-0 flex items-center justify-center text-xs sm:text-sm font-bold rounded-lg transition-all relative ";

              if (isDisabled) {
                btnClass += "opacity-30 cursor-not-allowed text-slate-400 bg-slate-100/50 border border-transparent";
              } else if (isSelected) {
                btnClass += "bg-sky-600 text-white shadow-md scale-105 z-10 ";
                if (isMaxEntered) {
                  btnClass += "ring-2 ring-rose-500 border-2 border-rose-600";
                }
              } else if (isMaxEntered) {
                btnClass += "bg-rose-50 text-rose-700 border-2 border-rose-600 ring-2 ring-rose-400/60 shadow-xs hover:bg-rose-100 font-extrabold scale-102 z-10";
              } else {
                btnClass += "hover:bg-white text-slate-600 hover:shadow-xs border border-transparent cursor-pointer";
              }

              return (
                <button
                  key={num}
                  disabled={isDisabled}
                  onClick={() => setHakedisNo(num)}
                  title={isDisabled ? `${maxEnteredHakedis}. Hakedişten sonrakiler seçilemez` : (isMaxEntered ? 'Mutfak sayfasında veri girilen en son hakediş' : `${num}. Hakediş`)}
                  className={btnClass}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Table without Sticky Headers or Columns */}
      <div className="bg-white border border-slate-300 shadow-md rounded-2xl overflow-x-auto no-scrollbar min-h-[420px] w-full relative">
        <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
          <thead className="bg-white shadow-xs">
            <tr className="border-b border-slate-300">
              <th className="py-2.5 px-3 border-r border-slate-300 font-extrabold text-slate-800 bg-slate-100 uppercase w-[110px] min-w-[110px] max-w-[110px]" rowSpan={2}>
                Poz No
              </th>
              <th className="py-2.5 px-3 border-r-2 border-slate-900 font-extrabold text-slate-800 bg-slate-100 uppercase min-w-[280px] max-w-[420px]" rowSpan={2}>
                Poz Açıklama
              </th>
              <th className="py-2.5 px-2 border-r-2 border-slate-900 text-center font-black text-white bg-emerald-700 uppercase tracking-wider text-xs" colSpan={3}>
                ARNAVUTKÖY
              </th>
              <th className="py-2.5 px-2 border-r-2 border-slate-900 text-center font-black text-white bg-amber-600 uppercase tracking-wider text-xs" colSpan={3}>
                SULTANGAZİ
              </th>
              <th className="py-2.5 px-2 border-r-2 border-slate-900 text-center font-black text-white bg-purple-700 uppercase tracking-wider text-xs" colSpan={3}>
                GAZİOSMANPAŞA
              </th>
            </tr>
            <tr className="border-b border-slate-300 text-[10px] uppercase font-bold">
              {/* Arnavutkoy */}
              <th className="py-2 px-2 border-r border-emerald-300 text-center text-indigo-950 bg-indigo-100 font-black">OLMASI GEREKEN</th>
              <th className="py-2 px-2 border-r border-emerald-300 text-center text-emerald-950 bg-emerald-100 font-black">YAPILAN İMALAT</th>
              <th className="py-2 px-2 border-r-2 border-slate-900 text-center text-emerald-950 bg-emerald-200 font-black">FARK</th>
              {/* Sultangazi */}
              <th className="py-2 px-2 border-r border-amber-300 text-center text-indigo-950 bg-indigo-100 font-black">OLMASI GEREKEN</th>
              <th className="py-2 px-2 border-r border-amber-300 text-center text-amber-950 bg-amber-100 font-black">YAPILAN İMALAT</th>
              <th className="py-2 px-2 border-r-2 border-slate-900 text-center text-amber-950 bg-amber-200 font-black">FARK</th>
              {/* Gaziosmanpasa */}
              <th className="py-2 px-2 border-r border-purple-300 text-center text-indigo-950 bg-indigo-100 font-black">OLMASI GEREKEN</th>
              <th className="py-2 px-2 border-r border-purple-300 text-center text-purple-950 bg-purple-100 font-black">YAPILAN İMALAT</th>
              <th className="py-2 px-2 border-r-2 border-slate-900 text-center text-purple-950 bg-purple-200 font-black">FARK</th>
            </tr>
          </thead>
          <tbody>
            {tableData.map((row) => (
              <tr key={row.id} className="group border-b border-slate-200 hover:bg-slate-50 transition-colors">
                <td className="py-2 px-3 border-r border-slate-200 bg-white group-hover:bg-slate-50 font-bold text-sky-700 w-[110px] min-w-[110px] max-w-[110px]">
                  <div className="flex items-center justify-between">
                    <span>{row.pozNo}</span>
                    <button
                      onClick={() => setZoomedRow(row)}
                      className="p-1 rounded bg-sky-100 hover:bg-sky-200 text-sky-700 transition-colors"
                      title="Poz Detaylarını Büyüt"
                    >
                      <PlusCircle className="w-4 h-4" />
                    </button>
                  </div>
                </td>
                <td className="py-2 px-3 border-r-2 border-slate-900 bg-white group-hover:bg-slate-50 text-slate-700 min-w-[280px] max-w-[420px] whitespace-normal font-medium">
                  {row.pozAciklama}
                </td>
                
                {/* Arnavutkoy */}
                <td className="py-2 px-2 border-r border-slate-200 text-center text-slate-800 font-medium bg-emerald-50/30">
                  {row.arn.totalKesif > 0 || row.arn.done > 0 ? Math.round(row.arn.expected) : ''}
                </td>
                <td className="py-2 px-2 border-r border-slate-200 text-center font-bold text-emerald-900 bg-emerald-50/60">
                  {row.arn.totalKesif > 0 || row.arn.done > 0 ? Math.round(row.arn.done) : ''}
                </td>
                <td className={`py-2 px-2 border-r-2 border-slate-900 text-center font-extrabold ${row.arn.diff >= 0 ? 'text-emerald-700 bg-emerald-100/40' : 'text-rose-700 bg-rose-50/50'}`}>
                  {row.arn.totalKesif > 0 || row.arn.done > 0 ? Math.round(row.arn.diff) : ''}
                </td>

                {/* Sultangazi */}
                <td className="py-2 px-2 border-r border-slate-200 text-center text-slate-800 font-medium bg-amber-50/30">
                  {row.sul.totalKesif > 0 || row.sul.done > 0 ? Math.round(row.sul.expected) : ''}
                </td>
                <td className="py-2 px-2 border-r border-slate-200 text-center font-bold text-amber-900 bg-amber-50/60">
                  {row.sul.totalKesif > 0 || row.sul.done > 0 ? Math.round(row.sul.done) : ''}
                </td>
                <td className={`py-2 px-2 border-r-2 border-slate-900 text-center font-extrabold ${row.sul.diff >= 0 ? 'text-emerald-700 bg-emerald-100/40' : 'text-rose-700 bg-rose-50/50'}`}>
                  {row.sul.totalKesif > 0 || row.sul.done > 0 ? Math.round(row.sul.diff) : ''}
                </td>

                {/* Gaziosmanpasa */}
                <td className="py-2 px-2 border-r border-slate-200 text-center text-slate-800 font-medium bg-purple-50/30">
                  {row.gaz.totalKesif > 0 || row.gaz.done > 0 ? Math.round(row.gaz.expected) : ''}
                </td>
                <td className="py-2 px-2 border-r border-slate-200 text-center font-bold text-purple-900 bg-purple-50/60">
                  {row.gaz.totalKesif > 0 || row.gaz.done > 0 ? Math.round(row.gaz.done) : ''}
                </td>
                <td className={`py-2 px-2 border-r-2 border-slate-900 text-center font-extrabold ${row.gaz.diff >= 0 ? 'text-emerald-700 bg-emerald-100/40' : 'text-rose-700 bg-rose-50/50'}`}>
                  {row.gaz.totalKesif > 0 || row.gaz.done > 0 ? Math.round(row.gaz.diff) : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {zoomedRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden border border-slate-200 my-8">
            {/* Header */}
            <div className="bg-sky-700 text-white px-5 py-4 flex items-center justify-between">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <span className="bg-white/20 px-2 py-0.5 rounded text-sm">{zoomedRow.pozNo}</span>
                <span>Poz Detayları</span>
              </h3>
              <button onClick={() => setZoomedRow(null)} className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {/* Body */}
            <div className="p-6 space-y-6">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Poz Açıklaması</div>
                <div className="text-base font-semibold text-slate-900">{zoomedRow.pozAciklama}</div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Arnavutkoy */}
                <div className="bg-emerald-50 rounded-xl border border-emerald-200 overflow-hidden shadow-sm">
                  <div className="bg-emerald-600 text-white text-center py-2.5 text-xs font-bold uppercase tracking-wider">
                    Arnavutköy
                  </div>
                  <div className="p-4 space-y-3 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 font-medium">Olması Gereken:</span>
                      <span className="font-bold text-slate-900 text-base">{zoomedRow.arn.totalKesif > 0 || zoomedRow.arn.done > 0 ? Math.round(zoomedRow.arn.expected) : '-'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 font-medium">Yapılan:</span>
                      <span className="font-bold text-emerald-700 text-base">{zoomedRow.arn.totalKesif > 0 || zoomedRow.arn.done > 0 ? Math.round(zoomedRow.arn.done) : '-'}</span>
                    </div>
                    <div className="pt-3 mt-3 border-t border-emerald-200 flex justify-between items-center">
                      <span className="text-slate-600 font-bold uppercase text-[10px] tracking-wider">Fark:</span>
                      <span className={`font-black text-lg ${zoomedRow.arn.diff >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {zoomedRow.arn.totalKesif > 0 || zoomedRow.arn.done > 0 ? Math.round(zoomedRow.arn.diff) : '-'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Sultangazi */}
                <div className="bg-amber-50 rounded-xl border border-amber-200 overflow-hidden shadow-sm">
                  <div className="bg-amber-600 text-white text-center py-2.5 text-xs font-bold uppercase tracking-wider">
                    Sultangazi
                  </div>
                  <div className="p-4 space-y-3 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 font-medium">Olması Gereken:</span>
                      <span className="font-bold text-slate-900 text-base">{zoomedRow.sul.totalKesif > 0 || zoomedRow.sul.done > 0 ? Math.round(zoomedRow.sul.expected) : '-'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 font-medium">Yapılan:</span>
                      <span className="font-bold text-amber-700 text-base">{zoomedRow.sul.totalKesif > 0 || zoomedRow.sul.done > 0 ? Math.round(zoomedRow.sul.done) : '-'}</span>
                    </div>
                    <div className="pt-3 mt-3 border-t border-amber-200 flex justify-between items-center">
                      <span className="text-slate-600 font-bold uppercase text-[10px] tracking-wider">Fark:</span>
                      <span className={`font-black text-lg ${zoomedRow.sul.diff >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {zoomedRow.sul.totalKesif > 0 || zoomedRow.sul.done > 0 ? Math.round(zoomedRow.sul.diff) : '-'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Gaziosmanpasa */}
                <div className="bg-purple-50 rounded-xl border border-purple-200 overflow-hidden shadow-sm">
                  <div className="bg-purple-700 text-white text-center py-2.5 text-xs font-bold uppercase tracking-wider">
                    Gaziosmanpaşa
                  </div>
                  <div className="p-4 space-y-3 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 font-medium">Olması Gereken:</span>
                      <span className="font-bold text-slate-900 text-base">{zoomedRow.gaz.totalKesif > 0 || zoomedRow.gaz.done > 0 ? Math.round(zoomedRow.gaz.expected) : '-'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600 font-medium">Yapılan:</span>
                      <span className="font-bold text-purple-700 text-base">{zoomedRow.gaz.totalKesif > 0 || zoomedRow.gaz.done > 0 ? Math.round(zoomedRow.gaz.done) : '-'}</span>
                    </div>
                    <div className="pt-3 mt-3 border-t border-purple-200 flex justify-between items-center">
                      <span className="text-slate-600 font-bold uppercase text-[10px] tracking-wider">Fark:</span>
                      <span className={`font-black text-lg ${zoomedRow.gaz.diff >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {zoomedRow.gaz.totalKesif > 0 || zoomedRow.gaz.done > 0 ? Math.round(zoomedRow.gaz.diff) : '-'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

            </div>
            <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex justify-end">
              <button onClick={() => setZoomedRow(null)} className="px-5 py-2.5 bg-slate-800 text-white rounded-xl font-bold text-sm hover:bg-slate-900 transition-colors shadow-md">
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
