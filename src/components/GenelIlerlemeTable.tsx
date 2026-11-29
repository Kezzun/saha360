import React, { useMemo } from 'react';
import { useFirestoreSync } from '../lib/useFirestoreSync';
import { PozRow } from '../data/initialPozData';
import { INITIAL_POZ_DATA, INITIAL_BILGILER_POZ_LIST } from '../data/initialPozData';
import { Layers } from 'lucide-react';
import { parseTurkishFloat } from '../utils/numberUtils';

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

export const GenelIlerlemeTable: React.FC = () => {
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

  // Determine latest hakediş (Son Hakediş) automatically from Mutfak & Bilgiler
  const activeHakedisNo = useMemo(() => {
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
    const bilgilerH = parseInt(bilgilerData?.hakedisNo || '1', 10);
    if (!isNaN(bilgilerH) && bilgilerH > lastHNo && bilgilerH <= 24) {
      lastHNo = bilgilerH;
    }
    return lastHNo;
  }, [mutfakPozList, bilgilerData?.hakedisNo]);

  // Calculate table items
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

      // Total Expected (Olması Gereken) across all 3 districts
      const arnKesif = parseTurkishFloat(bilgi.arnavutkoy) || 0;
      const sulKesif = parseTurkishFloat(bilgi.sultangazi) || 0;
      const gazKesif = parseTurkishFloat(bilgi.gaziosmanpasa) || 0;
      const totalKesif = arnKesif + sulKesif + gazKesif;

      const olmasiGereken = (totalKesif / 24) * activeHakedisNo;

      // Total Done (Yapılan) in Mutfak + Görevlendirme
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
        const hd = gorevlendirme.hakedisData[1] || gorevlendirme.hakedisData['1'] || gorevlendirme.hakedisData[activeHakedisNo];
        if (hd) {
          gorDone = parseTurkishFloat(hd.gorevlendirme) || 0;
        }
      }

      const yapilan = arnDone + sulDone + gazDone + gorDone;
      const fark = yapilan - olmasiGereken;

      return {
        id: bilgi.id,
        pozNo: bilgi.pozNo,
        pozAciklama: bilgi.pozAciklama,
        olmasiGereken,
        yapilan,
        fark
      };
    });
  }, [bilgilerPozList, mutfakPozList, gorevlendirmePozList, activeHakedisNo, totalMonths]);

  const formatNumber = (val: number) => {
    if (val === 0) return '0';
    const rounded = Math.round(val);
    return rounded.toLocaleString('tr-TR');
  };

  return (
    <div className="flex flex-col gap-4 p-2 sm:p-4 bg-slate-100 min-h-screen text-slate-900 font-sans max-w-[1700px] mx-auto w-full">
      
      {/* Top Banner & Control Bar */}
      <div className="bg-white border border-slate-300 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-rose-100 text-rose-800 rounded-xl border border-rose-200 shrink-0">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 uppercase tracking-tight">
              GENEL İLERLEME (POZLAR VE DURUMLARI)
            </h2>
            <p className="text-xs text-slate-500 font-semibold mt-0.5">
              Arnavutköy - Sultangazi - Gaziosmanpaşa genel kümülatif imalat takibi
            </p>
          </div>
        </div>

      </div>


      {/* Table Container */}
      <div className="bg-white border border-slate-300 shadow-sm rounded-2xl overflow-x-auto no-scrollbar min-h-[420px] w-full">
        <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
          <thead className="bg-white border-b-2 border-slate-300 shadow-2xs">
            <tr>
              <th className="py-2.5 px-3 border-r border-slate-300 font-black text-rose-600 uppercase tracking-wider text-xs w-[120px]">
                POZ NO
              </th>
              <th className="py-2.5 px-4 border-r border-slate-300 font-black text-rose-600 uppercase tracking-wider text-xs min-w-[320px]">
                POZ AÇIKLAMA
              </th>
              <th className="py-2.5 px-4 border-r border-slate-300 font-black text-rose-600 uppercase tracking-wider text-xs text-right min-w-[170px]">
                OLMASI GEREKEN İMALAT
              </th>
              <th className="py-2.5 px-4 border-r border-slate-300 font-black text-rose-600 uppercase tracking-wider text-xs text-right min-w-[150px]">
                YAPILAN İMALAT
              </th>
              <th className="py-2.5 px-4 font-black text-rose-600 uppercase tracking-wider text-xs text-right min-w-[120px]">
                FARK
              </th>
            </tr>
          </thead>
          <tbody>
            {tableData.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-400 font-bold">
                  Kayıt bulunamadı.
                </td>
              </tr>
            ) : (
              tableData.map((row, idx) => (
                <tr
                  key={row.id}
                  className={`border-b border-slate-200 hover:bg-sky-50/40 transition-colors ${
                    idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/30'
                  }`}
                >
                  <td className="py-2 px-3 border-r border-slate-200 font-bold text-sky-700 font-mono">
                    {row.pozNo}
                  </td>
                  <td className="py-2 px-4 border-r border-slate-200 font-bold text-sky-800 whitespace-normal min-w-[300px]">
                    {row.pozAciklama}
                  </td>
                  <td className="py-2 px-4 border-r border-slate-200 text-right font-mono font-bold text-sky-700">
                    {formatNumber(row.olmasiGereken)}
                  </td>
                  <td className="py-2 px-4 border-r border-slate-200 text-right font-mono font-bold text-sky-700">
                    {formatNumber(row.yapilan)}
                  </td>
                  <td
                    className={`py-2 px-4 text-right font-mono font-bold ${
                      row.fark >= 0 ? 'text-sky-700' : 'text-rose-600'
                    }`}
                  >
                    {formatNumber(row.fark)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
};
