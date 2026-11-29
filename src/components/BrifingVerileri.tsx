import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useFirestoreSync } from '../lib/useFirestoreSync';
import { INITIAL_BILGILER_POZ_LIST, INITIAL_POZ_DATA, DEFAULT_HAKEDIS_DATES } from '../data/initialPozData';
import { FileBarChart, Calendar, RotateCcw, Search, CheckCircle2, FileSpreadsheet, FileText, ChevronLeft, ChevronRight, ArrowLeftRight } from 'lucide-react';
import { exportBrifingToExcel, exportBrifingToPDF } from '../lib/brifingExport';

export const BrifingVerileri: React.FC = () => {
  const [bilgilerPozList] = useFirestoreSync<any[]>('app_state/bilgiler_poz_list', INITIAL_BILGILER_POZ_LIST);
  const [pozList] = useFirestoreSync<any[]>('app_state/poz_icmal_data', INITIAL_POZ_DATA);
  const [hakedisDates] = useFirestoreSync<Record<number, string>>('app_state/hakedis_dates', DEFAULT_HAKEDIS_DATES);
  const [districtFilter, setDistrictFilter] = useState<'gaziosmanpasa' | 'arnavutkoy' | 'sultangazi' | 'all'>('gaziosmanpasa');
  const [selectedStartMonth, setSelectedStartMonth] = useState<string>('');
  const [selectedEndMonth, setSelectedEndMonth] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Top and table scroll synchronization refs
  const topScrollRef = useRef<HTMLDivElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [scrollWidth, setScrollWidth] = useState<number>(0);
  const isSyncingScroll = useRef<boolean>(false);

  const dataByMonth = useMemo(() => {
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
      if ((hasDate || hasDataInPoz) && i > maxHNo) {
        maxHNo = i;
      }
    }

    const getCleanHakedisDate = (i: number): string => {
      let dateStr = (hakedisDates?.[i] || hakedisDates?.[String(i)] || DEFAULT_HAKEDIS_DATES[i] || `${i}. Hakediş`).trim();
      if (i === 6 && dateStr.startsWith('Eylül')) dateStr = 'Ağustos 2026';
      if (i === 7 && dateStr.startsWith('Ağustos')) dateStr = 'Eylül 2026';
      return dateStr;
    };

    const allOrderedMonths: string[] = [];
    for (let i = 1; i <= maxHNo; i++) {
      const dateStr = getCleanHakedisDate(i);
      if (dateStr && !allOrderedMonths.includes(dateStr)) {
        allOrderedMonths.push(dateStr);
      }
    }

    const totalCount = Math.max((bilgilerPozList || []).length, (pozList || []).length);
    const rows = [];

    for (let idx = 0; idx < totalCount; idx++) {
      const b = (bilgilerPozList || [])[idx] || {};
      const mutfakMatch = (pozList || [])[idx] || (pozList || []).find((p: any) => 
        p.description && b.pozAciklama && p.description.trim().toLowerCase() === b.pozAciklama.trim().toLowerCase()
      );
      
      const pozNo = b.pozNo || mutfakMatch?.code || (idx < 58 ? `A.${(idx + 1).toString().padStart(2, '0')}` : '');
      const pozAciklama = b.pozAciklama || mutfakMatch?.description || 'İsimsiz Poz';
      
      const districtData: Record<string, number> = {};
      let totalMetrajForPoz = 0;

      // Helper to extract district value safely
      const getDistrictVal = (hData: any) => {
        if (!hData) return 0;
        if (districtFilter === 'all') {
          let sum = 0;
          ['gaziosman', 'arnavutkoy', 'sultangazi'].forEach((d) => {
            const v = hData[d];
            if (v && !isNaN(parseFloat(v))) sum += parseFloat(v);
          });
          return sum;
        } else {
          const dKey = districtFilter === 'gaziosmanpasa' ? 'gaziosman' : districtFilter;
          const v = hData[dKey];
          return v && !isNaN(parseFloat(v)) ? parseFloat(v) : 0;
        }
      };

      // Metraj calculation (from Poz İcmal / Mutfak)
      if (mutfakMatch && mutfakMatch.hakedisData) {
         const rawCumulatives: Record<string, number> = {};
         
         allOrderedMonths.forEach(month => {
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
         allOrderedMonths.forEach((month, index) => {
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
             
             districtData[month] = Math.round(netValue * 100) / 100;
             totalMetrajForPoz += netValue;
         });
      }

      rows.push({
          pozNo,
          pozAciklama,
          districtData,
          totalMetraj: Math.round(totalMetrajForPoz * 100) / 100,
      });
    }

    // Column totals across all months
    const colMetrajTotals: Record<string, number> = {};
    allOrderedMonths.forEach(m => {
        colMetrajTotals[m] = 0;
    });

    rows.forEach(r => {
        allOrderedMonths.forEach(m => {
            colMetrajTotals[m] += r.districtData[m] || 0;
        });
    });

    return { allOrderedMonths, rows, colMetrajTotals };
  }, [bilgilerPozList, pozList, hakedisDates, districtFilter]);

  // Determine active months according to user selection (two selected months inclusive)
  const displayMonths = useMemo(() => {
    const all = dataByMonth.allOrderedMonths;
    if (all.length === 0) return [];
    if (!selectedStartMonth && !selectedEndMonth) return all;

    const sIdx = selectedStartMonth ? all.indexOf(selectedStartMonth) : 0;
    const eIdx = selectedEndMonth ? all.indexOf(selectedEndMonth) : all.length - 1;

    if (sIdx === -1 && eIdx === -1) return all;
    if (sIdx === -1) return all.slice(0, (eIdx >= 0 ? eIdx : all.length - 1) + 1);
    if (eIdx === -1) return all.slice(sIdx);

    const fromIdx = Math.min(sIdx, eIdx);
    const toIdx = Math.max(sIdx, eIdx);
    return all.slice(fromIdx, toIdx + 1);
  }, [dataByMonth.allOrderedMonths, selectedStartMonth, selectedEndMonth]);

  // Filter rows by search query
  const filteredRows = useMemo(() => {
    if (!searchQuery.trim()) return dataByMonth.rows;
    const q = searchQuery.toLowerCase().trim();
    return dataByMonth.rows.filter(
      r => r.pozAciklama.toLowerCase().includes(q) || r.pozNo.toLowerCase().includes(q)
    );
  }, [dataByMonth.rows, searchQuery]);

  // Calculate totals for currently displayed months
  const grandPeriodMetraj = useMemo(() => {
    return displayMonths.reduce((acc, m) => acc + (dataByMonth.colMetrajTotals[m] || 0), 0);
  }, [displayMonths, dataByMonth.colMetrajTotals]);

  const districtLabel = 
    districtFilter === 'gaziosmanpasa' ? 'Gaziosmanpaşa' :
    districtFilter === 'arnavutkoy' ? 'Arnavutköy' :
    districtFilter === 'sultangazi' ? 'Sultangazi' : 'Tüm Bölgeler';

  const isFiltered = Boolean(selectedStartMonth || selectedEndMonth);

  // Measure table width whenever displayMonths or filteredRows change or window resizes
  useEffect(() => {
    const updateWidth = () => {
      if (tableRef.current) {
        const sw = tableRef.current.scrollWidth;
        setScrollWidth(prev => (prev !== sw ? sw : prev));
      }
    };
    updateWidth();
    const timer = setTimeout(updateWidth, 150);
    window.addEventListener('resize', updateWidth);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateWidth);
    };
  }, [displayMonths.length, filteredRows.length]);

  const handleTopScroll = () => {
    if (isSyncingScroll.current) return;
    if (topScrollRef.current && tableContainerRef.current) {
      isSyncingScroll.current = true;
      tableContainerRef.current.scrollLeft = topScrollRef.current.scrollLeft;
      requestAnimationFrame(() => {
        isSyncingScroll.current = false;
      });
    }
  };

  const handleTableScroll = () => {
    if (isSyncingScroll.current) return;
    if (topScrollRef.current && tableContainerRef.current) {
      isSyncingScroll.current = true;
      topScrollRef.current.scrollLeft = tableContainerRef.current.scrollLeft;
      requestAnimationFrame(() => {
        isSyncingScroll.current = false;
      });
    }
  };

  const handleScrollBy = (offset: number) => {
    if (tableContainerRef.current) {
      tableContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden mt-6 animate-in fade-in duration-300">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-teal-800 via-teal-900 to-indigo-950 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-white flex items-center gap-2 tracking-wide">
              <FileBarChart className="w-6 h-6 text-teal-300" />
              {districtLabel} Brifing Verileri (Metraj)
            </h2>
            <span className="px-2.5 py-0.5 bg-teal-400 text-teal-950 font-black rounded-full text-[10px] uppercase tracking-wider">
              {displayMonths.length} Ay Gösteriliyor
            </span>
          </div>
          <p className="text-teal-100/80 text-xs font-medium mt-1">
            Mutfak sayfasından {districtLabel} bölgesine ait ay/hakediş bazlı metraj icmali
          </p>
        </div>

        {/* District Selector Tabs */}
        <div className="flex items-center gap-1.5 bg-teal-950/70 p-1.5 rounded-2xl border border-teal-700/50">
          <button
            type="button"
            onClick={() => setDistrictFilter('gaziosmanpasa')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              districtFilter === 'gaziosmanpasa'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-teal-100 hover:text-white hover:bg-white/10'
            }`}
          >
            Gaziosmanpaşa
          </button>
          <button
            type="button"
            onClick={() => setDistrictFilter('arnavutkoy')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              districtFilter === 'arnavutkoy'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-teal-100 hover:text-white hover:bg-white/10'
            }`}
          >
            Arnavutköy
          </button>
          <button
            type="button"
            onClick={() => setDistrictFilter('sultangazi')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              districtFilter === 'sultangazi'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-teal-100 hover:text-white hover:bg-white/10'
            }`}
          >
            Sultangazi
          </button>
          <button
            type="button"
            onClick={() => setDistrictFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              districtFilter === 'all'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-teal-100 hover:text-white hover:bg-white/10'
            }`}
          >
            Tümü
          </button>
        </div>
      </div>

      {/* Two Months Filter Toolbar ("Üstte iki ay seçtiğim zaman o aylar dahil ekrana gelsin") */}
      <div className="bg-slate-900 border-t border-b border-slate-800 px-6 py-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        
        {/* Left: Dropdowns for Start and End Month */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-white font-bold text-xs uppercase tracking-wider">
            <Calendar className="w-4 h-4 text-amber-400" />
            <span className="text-amber-300">Dönem Seçimi:</span>
          </div>

          {/* Start Month */}
          <div className="flex items-center gap-1.5 bg-slate-800/90 border border-slate-700 rounded-xl px-3 py-1.5 shadow-inner">
            <span className="text-[11px] font-bold text-slate-300">Başlangıç:</span>
            <select
              value={selectedStartMonth}
              onChange={(e) => setSelectedStartMonth(e.target.value)}
              className="bg-transparent text-xs font-black text-amber-300 focus:outline-none cursor-pointer"
            >
              <option value="" className="bg-slate-900 text-slate-200">İlk Ay ({dataByMonth.allOrderedMonths[0] || 'Tümü'})</option>
              {dataByMonth.allOrderedMonths.map(m => (
                <option key={`start-${m}`} value={m} className="bg-slate-900 text-white font-bold">
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* End Month */}
          <div className="flex items-center gap-1.5 bg-slate-800/90 border border-slate-700 rounded-xl px-3 py-1.5 shadow-inner">
            <span className="text-[11px] font-bold text-slate-300">Bitiş:</span>
            <select
              value={selectedEndMonth}
              onChange={(e) => setSelectedEndMonth(e.target.value)}
              className="bg-transparent text-xs font-black text-amber-300 focus:outline-none cursor-pointer"
            >
              <option value="" className="bg-slate-900 text-slate-200">Son Ay ({dataByMonth.allOrderedMonths[dataByMonth.allOrderedMonths.length - 1] || 'Tümü'})</option>
              {dataByMonth.allOrderedMonths.map(m => (
                <option key={`end-${m}`} value={m} className="bg-slate-900 text-white font-bold">
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Reset Button */}
          {isFiltered && (
            <button
              type="button"
              onClick={() => {
                setSelectedStartMonth('');
                setSelectedEndMonth('');
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
              title="Filtreyi kaldırıp tüm ayları göster"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Tüm Ayları Göster
            </button>
          )}

          {/* Status Badge */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-teal-950/80 border border-teal-600/50 text-teal-200 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
            <span>
              {isFiltered
                ? `Seçili Dönem: ${displayMonths[0]} – ${displayMonths[displayMonths.length - 1]} (${displayMonths.length} Ay Dahil)`
                : `Tüm Aylar Listeleniyor (${displayMonths.length} Ay)`}
            </span>
          </div>
        </div>

        {/* Right: Export Buttons & Poz Search */}
        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-between lg:justify-end">
          {/* Excel Export Button */}
          <button
            type="button"
            onClick={() =>
              exportBrifingToExcel({
                districtLabel,
                displayMonths,
                rows: filteredRows,
                colMetrajTotals: dataByMonth.colMetrajTotals,
                grandPeriodMetraj,
              })
            }
            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer border border-emerald-500/50 hover:shadow-md"
            title="Seçili döneme ait metraj verilerini Excel (.xlsx) olarak indir"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
            <span>Excel İndir</span>
          </button>

          {/* PDF Export Button */}
          <button
            type="button"
            onClick={() =>
              exportBrifingToPDF({
                districtLabel,
                displayMonths,
                rows: filteredRows,
                colMetrajTotals: dataByMonth.colMetrajTotals,
                grandPeriodMetraj,
              })
            }
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer border border-rose-500/50 hover:shadow-md"
            title="Seçili döneme ait metraj verilerini PDF (.pdf) olarak indir"
          >
            <FileText className="w-4 h-4 text-rose-200" />
            <span>PDF İndir</span>
          </button>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Poz Ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-white text-xs pl-8 pr-3 py-1.5 rounded-xl focus:outline-none focus:border-teal-500 w-36 sm:w-44 placeholder:text-slate-500 font-medium"
            />
          </div>
        </div>
      </div>
      
      {/* Top Horizontal Scrollbar ("Sayfa kaydırma altta değilde üstte olsun") */}
      <div className="bg-slate-100/95 border-b-2 border-teal-500/80 px-4 py-2 sticky top-0 z-20 shadow-xs backdrop-blur-xs flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-teal-600 text-white font-black text-[10px] uppercase tracking-wider flex items-center gap-1 shadow-2xs">
              <ArrowLeftRight className="w-3 h-3" />
              Üst Kaydırma Çubuğu
            </span>
            <span className="text-[11px] font-bold text-slate-600 hidden md:inline">
              Tabloyu yatay kaydırmak için aşağıdaki çubuğu sürükleyin veya ok butonlarına tıklayın
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleScrollBy(-320)}
              className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-lg text-xs font-black shadow-2xs transition-all flex items-center gap-1 cursor-pointer active:scale-95"
              title="Tabloyu sola kaydır"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-slate-600" />
              <span>Sola Kaydır</span>
            </button>
            <button
              type="button"
              onClick={() => handleScrollBy(320)}
              className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded-lg text-xs font-black shadow-2xs transition-all flex items-center gap-1 cursor-pointer active:scale-95"
              title="Tabloyu sağa kaydır"
            >
              <span>Sağa Kaydır</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
            </button>
          </div>
        </div>

        {/* Scroll Track & Draggable Thumb at the top */}
        <div
          ref={topScrollRef}
          onScroll={handleTopScroll}
          className="overflow-x-auto overflow-y-hidden rounded-lg border border-slate-300 bg-white shadow-inner h-5 cursor-ew-resize"
          style={{ scrollbarWidth: 'auto' }}
        >
          <div style={{ width: `${Math.max(scrollWidth, 1)}px`, height: '1px' }} />
        </div>
      </div>
      
      {/* Table Container - Bottom scrollbar hidden so scrollbar is strictly at top */}
      <div 
        ref={tableContainerRef} 
        onScroll={handleTableScroll} 
        className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <table ref={tableRef} className="w-full text-left border-collapse min-w-max">
            <thead className="bg-slate-100/90 text-slate-800 font-extrabold uppercase text-[11px] tracking-wider border-b-2 border-slate-300">
                <tr className="border-b border-slate-200">
                    <th className="py-3 px-3 w-16 text-center border-r border-slate-200 bg-slate-100">Poz No</th>
                    <th className="py-3 px-4 min-w-[320px] max-w-md border-r border-slate-200 bg-slate-100">Faaliyet / Poz Açıklaması</th>
                    {displayMonths.map(m => (
                        <th key={m} className="py-3 px-4 text-right border-r border-slate-300 bg-teal-50/90 text-teal-950 font-black min-w-[120px]">
                            {m}
                        </th>
                    ))}
                    <th className="py-3 px-4 text-right text-indigo-950 bg-indigo-50 font-black min-w-[140px]">
                        {isFiltered ? 'Seçili Dönem Toplamı' : 'Genel Toplam'}
                    </th>
                </tr>
            </thead>
            <tbody className="text-xs text-slate-700">
                {filteredRows.map((row, idx) => {
                    const rowPeriodMetraj = displayMonths.reduce((acc, m) => acc + (row.districtData[m] || 0), 0);

                    return (
                      <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-500 border-r border-slate-100">{row.pozNo || '-'}</td>
                          <td className="py-2.5 px-4 font-bold border-r border-slate-100 text-slate-900">{row.pozAciklama}</td>
                          {displayMonths.map(m => (
                              <td key={`val-${m}`} className="py-2.5 px-4 text-right font-mono border-r border-slate-100">
                                  {row.districtData[m] > 0 ? (
                                      <span className="font-bold text-slate-900">{row.districtData[m].toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                  ) : (
                                      <span className="text-slate-300">-</span>
                                  )}
                              </td>
                          ))}
                          {/* Row Period Total Metraj */}
                          <td className="py-2.5 px-4 text-right font-mono font-black text-teal-800 bg-teal-50/40 border-r border-indigo-100">
                              {rowPeriodMetraj > 0 ? rowPeriodMetraj.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                          </td>
                      </tr>
                    );
                })}
                {filteredRows.length === 0 && (
                    <tr>
                        <td colSpan={displayMonths.length + 3} className="py-8 text-center text-slate-500 font-semibold">
                          Arama kriterlerinize uygun kayıt bulunamadı.
                        </td>
                    </tr>
                )}
            </tbody>
            <tfoot className="bg-slate-800 text-white font-bold text-xs uppercase tracking-wider">
                <tr>
                    <td colSpan={2} className="py-4 px-4 text-right border-r border-slate-700 font-extrabold">
                      {isFiltered ? 'Seçili Dönem Toplamı' : 'Genel Toplam'}
                    </td>
                    {displayMonths.map(m => (
                        <td key={`foot-${m}`} className="py-4 px-4 text-right border-r border-slate-700 font-mono text-emerald-400">
                            {dataByMonth.colMetrajTotals[m] > 0 ? dataByMonth.colMetrajTotals[m].toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                        </td>
                    ))}
                    <td className="py-4 px-4 text-right font-mono text-emerald-300 border-r border-slate-700 bg-slate-900/60 font-black">
                        {grandPeriodMetraj > 0 ? grandPeriodMetraj.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '-'}
                    </td>
                </tr>
            </tfoot>
        </table>
      </div>
    </div>
  );
};
