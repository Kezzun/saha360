import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useFirestoreSync } from '../lib/useFirestoreSync';
import { useAuth } from '../context/AuthContext';
import { INITIAL_POZ_DATA, INITIAL_BILGILER_POZ_LIST, PozRow, DistrictData, DEFAULT_HAKEDIS_DATES } from '../data/initialPozData';
import { parseTurkishFloat, round2 } from '../utils/numberUtils';
import { 
  FileSpreadsheet, 
  Search, 
  Plus,
  Minus, 
  Download, 
  Printer, 
  RotateCcw, 
  Building2, 
  Layers, 
  CheckCircle2, 
  Edit3, 
  Trash2,
  Table,
  Filter
} from 'lucide-react';

const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const YEARS = ["2024", "2025", "2026", "2027", "2028"];

export const PozIcmalSummary: React.FC = () => {
  const { user } = useAuth();
  const isViewer = user?.role === 'viewer';
  const [selectedHakedisFilterState, setSelectedHakedisFilterState] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('selected_hakedis_filter');
      if (saved && saved !== 'all') {
        const parsed = Number(saved);
        if (!isNaN(parsed) && parsed >= 1 && parsed <= 24) return parsed;
      }
    } catch (e) {
      console.warn(e);
    }
    return 1;
  });

  const selectedHakedisFilter = selectedHakedisFilterState;
  const setSelectedHakedisFilter = (val: number) => {
    setSelectedHakedisFilterState(val);
    try {
      localStorage.setItem('selected_hakedis_filter', String(val));
    } catch (e) {
      console.warn(e);
    }
  };
  const selectedDistrict = 'all';
  const [editingCell, setEditingCell] = useState<{ pozId: string; hakedisNo: number; district: 'arnavutkoy' | 'sultangazi' | 'gaziosman'; idx: number } | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  
  // Bulk Paste State
  const [bulkPasteModal, setBulkPasteModal] = useState<{
    isOpen: boolean;
    type: 'district' | 'hakedis' | 'descriptions';
    hakedisNo: number;
    district?: 'arnavutkoy' | 'sultangazi' | 'gaziosman';
  }>({ isOpen: false, type: 'district', hakedisNo: 1 });
  const [bulkPasteText, setBulkPasteText] = useState('');
  
  // Persist poz data in Firestore
  const [bilgilerPozList] = useFirestoreSync<any[]>('app_state/bilgiler_poz_list', INITIAL_BILGILER_POZ_LIST);
  const [pozList, setPozList] = useFirestoreSync<PozRow[]>('app_state/poz_icmal_data', INITIAL_POZ_DATA);
  const [hakedisDates, setHakedisDates] = useFirestoreSync<Record<number, string>>('app_state/hakedis_dates', DEFAULT_HAKEDIS_DATES);

  // 6. Hakediş Ağustos, 7. Hakediş Eylül olacak şekilde doğrula
  useEffect(() => {
    const d6 = hakedisDates?.[6] || hakedisDates?.['6'];
    const d7 = hakedisDates?.[7] || hakedisDates?.['7'];
    if (d6?.startsWith('Eylül') || d7?.startsWith('Ağustos')) {
      setHakedisDates(prev => ({
        ...(prev || {}),
        [6]: 'Ağustos 2026',
        [7]: 'Eylül 2026'
      }));
    }
  }, [hakedisDates?.[6], hakedisDates?.[7], hakedisDates?.['6'], hakedisDates?.['7'], setHakedisDates]);
  // All 24 Hakediş numbers are available
  const availableHakedisNumbers = useMemo(() => {
    return Array.from({ length: 24 }, (_, i) => i + 1);
  }, []);

  const [confirmClearModal, setConfirmClearModal] = useState<{ isOpen: boolean; hNo: number }>({ isOpen: false, hNo: 0 });

  const executeClearHakedisData = (hNo: number) => {
    setPozList(prev => {
      const base = Array.isArray(prev) ? prev : [];
      if (base.length === 0) return base;
      return base.map((p, i) => {
        const nextHakedisData = { ...(p.hakedisData || {}) };
        nextHakedisData[hNo] = {
          arnavutkoy: '-',
          sultangazi: '-',
          gaziosman: '-'
        } as any;
        return {
          ...p,
          id: p.id || `poz-${i + 1}`,
          hakedisData: nextHakedisData
        };
      });
    });
    setConfirmClearModal({ isOpen: false, hNo: 0 });
  };

  const handleClearHakedisData = (hNo: number) => {
    if (isViewer) return;
    setConfirmClearModal({ isOpen: true, hNo });
  };

  // Handle cell edit save
  const handleSaveCellEdit = () => {
    if (isViewer || !editingCell) return;
    const numValue = parseTurkishFloat(editValue);
    const finalVal = numValue;
    setPozList(prev => {
      const totalCount = Math.max(prev.length, bilgilerPozList.length, INITIAL_POZ_DATA.length);
      const next = [];
      for (let i = 0; i < totalCount; i++) {
        const p = prev[i] || INITIAL_POZ_DATA[i] || { id: `poz-${i + 1}`, description: '', hakedisData: {} };
        next.push({
          id: p.id || `poz-${i + 1}`,
          code: p.code || (i < 58 ? `A.${(i + 1).toString().padStart(2, '0')}` : ''),
          description: p.description || INITIAL_POZ_DATA[i]?.description || '',
          hakedisData: { ...(p.hakedisData || {}) }
        });
      }

      const p = next[editingCell.idx] || { id: `poz-${editingCell.idx + 1}`, description: '', hakedisData: {} };
      const currentHakedisData = p.hakedisData || {};
      const currentHakedis = currentHakedisData[editingCell.hakedisNo] || currentHakedisData[String(editingCell.hakedisNo)] || { arnavutkoy: 0, sultangazi: 0, gaziosman: 0 };
      const updatedHakedis = {
        arnavutkoy: parseTurkishFloat(currentHakedis.arnavutkoy) || 0,
        sultangazi: parseTurkishFloat(currentHakedis.sultangazi) || 0,
        gaziosman: parseTurkishFloat(currentHakedis.gaziosman) || 0,
        [editingCell.district]: finalVal
      };
      next[editingCell.idx] = {
        ...p,
        hakedisData: {
          ...currentHakedisData,
          [editingCell.hakedisNo]: updatedHakedis
        }
      };
      return next;
    });
    setEditingCell(null);
    setEditValue('');
  };

  const handleTablePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    if (isViewer || !editingCell) return;
    const pasteData = e.clipboardData.getData('text/plain');
    if (!pasteData) return;
    if (!pasteData.includes('\t') && !pasteData.includes('\n')) return;
    e.preventDefault();

    const lines = pasteData.split(/\r?\n/);
    if (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
    const rows = lines.map(r => r.split('\t'));
    const visibleCols: { hNo: number; district: 'arnavutkoy' | 'sultangazi' | 'gaziosman' }[] = [];
    const activeHakedisNumbersToPaste = [selectedHakedisFilter];
    
    activeHakedisNumbersToPaste.forEach(hNo => {
      visibleCols.push({ hNo, district: 'arnavutkoy' });
      visibleCols.push({ hNo, district: 'sultangazi' });
      visibleCols.push({ hNo, district: 'gaziosman' });
    });

    const startRowIdx = editingCell.idx;
    const startColIdx = visibleCols.findIndex(c => c.hNo === editingCell.hakedisNo && c.district === editingCell.district);
    if (startColIdx === -1) return;

    setPozList(prev => {
      const totalCount = Math.max(prev.length, bilgilerPozList.length, INITIAL_POZ_DATA.length);
      const next = [];
      for (let i = 0; i < totalCount; i++) {
        const p = prev[i] || INITIAL_POZ_DATA[i] || { id: `poz-${i + 1}`, description: '', hakedisData: {} };
        next.push({
          id: p.id || `poz-${i + 1}`,
          code: p.code || (i < 58 ? `A.${(i + 1).toString().padStart(2, '0')}` : ''),
          description: p.description || INITIAL_POZ_DATA[i]?.description || '',
          hakedisData: { ...(p.hakedisData || {}) }
        });
      }

      rows.forEach((rowCells, rowOffset) => {
        const targetRowIdx = startRowIdx + rowOffset;
        if (targetRowIdx >= next.length) return;

        let newPoz = { ...next[targetRowIdx], hakedisData: { ...(next[targetRowIdx].hakedisData || {}) } };
        let modified = false;

        rowCells.forEach((cellVal, colOffset) => {
          const targetColIdx = startColIdx + colOffset;
          if (targetColIdx >= visibleCols.length) return;
          const colDef = visibleCols[targetColIdx];
          
          let cleanStr = cellVal.trim();
          if (cleanStr === '-' || cleanStr === '—') cleanStr = '';
          const numVal = parseTurkishFloat(cleanStr);
          if (!isNaN(numVal)) {
            const currentH = newPoz.hakedisData[colDef.hNo] || newPoz.hakedisData[String(colDef.hNo)] || { arnavutkoy: 0, sultangazi: 0, gaziosman: 0 };
            const hData = { ...currentH, [colDef.district]: numVal };
            newPoz.hakedisData[colDef.hNo] = hData;
            modified = true;
          }
        });
        
        if (modified) {
          next[targetRowIdx] = newPoz;
        }
      });
      return next;
    });

    setEditingCell(null);
    setEditValue('');
  };

  const handleSaveBulkPaste = () => {
    if (isViewer) return;
    if (!bulkPasteText.trim()) {
      setBulkPasteModal({ ...bulkPasteModal, isOpen: false });
      setBulkPasteText('');
      return;
    }
    
    const rows = bulkPasteText.split(/\r?\n/);
    if (rows.length > 0 && rows[rows.length - 1] === '') {
      rows.pop();
    }

    setPozList(prev => {
      const totalCount = Math.max(prev.length, bilgilerPozList.length, INITIAL_POZ_DATA.length);
      const next = [];
      for (let i = 0; i < totalCount; i++) {
        const p = prev[i] || INITIAL_POZ_DATA[i] || { id: `poz-${i + 1}`, description: '', hakedisData: {} };
        next.push({
          id: p.id || `poz-${i + 1}`,
          code: p.code || (i < 58 ? `A.${(i + 1).toString().padStart(2, '0')}` : ''),
          description: p.description || INITIAL_POZ_DATA[i]?.description || '',
          hakedisData: { ...(p.hakedisData || {}) }
        });
      }

      rows.forEach((rowText, idx) => {
        if (idx >= next.length) return; 

        const newPoz = { ...next[idx], hakedisData: { ...(next[idx].hakedisData || {}) } };
        const currentH = newPoz.hakedisData[bulkPasteModal.hakedisNo] || newPoz.hakedisData[String(bulkPasteModal.hakedisNo)] || { arnavutkoy: 0, sultangazi: 0, gaziosman: 0 };
        const hData = { ...currentH };
        let modified = false;

        if (bulkPasteModal.type === 'district' && bulkPasteModal.district) {
          let cleanStr = rowText.trim();
          if (cleanStr === '-' || cleanStr === '—') cleanStr = '';
          const numVal = parseTurkishFloat(cleanStr);
          if (!isNaN(numVal)) {
            hData[bulkPasteModal.district] = numVal;
            modified = true;
          }
        } else if (bulkPasteModal.type === 'hakedis') {
          const cols = rowText.split('\t');
          const districts = ['arnavutkoy', 'sultangazi', 'gaziosman'] as const;
          cols.forEach((cellVal, colIdx) => {
            if (colIdx >= districts.length) return;
            const dist = districts[colIdx];
            let cleanStr = (cellVal || '').trim();
            if (cleanStr === '-' || cleanStr === '—') cleanStr = '';
            const numVal = parseTurkishFloat(cleanStr);
            if (!isNaN(numVal)) {
              hData[dist] = numVal;
              modified = true;
            }
          });
        }
        if (modified) {
          newPoz.hakedisData[bulkPasteModal.hakedisNo] = hData;
          next[idx] = newPoz;
        }
      });
      return next;
    });

    setBulkPasteModal({ ...bulkPasteModal, isOpen: false });
    setBulkPasteText('');
  };

  const filteredPozList = useMemo(() => {
    const totalCount = Math.max(bilgilerPozList.length, pozList.length, INITIAL_POZ_DATA.length);
    const result = [];
    for (let idx = 0; idx < totalCount; idx++) {
      const bilgi = bilgilerPozList[idx] || INITIAL_POZ_DATA[idx];
      const localPoz = pozList[idx] || { id: `poz-${idx}`, hakedisData: {} };
      
      const pozNo = bilgi?.pozNo || bilgi?.code || (idx < 58 ? `A.${(idx + 1).toString().padStart(2, '0')}` : '');
      const description = bilgi?.pozAciklama || bilgi?.description || localPoz?.description || 'İsimsiz Poz';
      const hakedisData = localPoz?.hakedisData || {};
      const fiyatRaw = bilgi?.yukleniciFiyati || '0';
      const fiyat = parseTurkishFloat(fiyatRaw);

      result.push({
        id: localPoz.id || bilgi?.id || `poz-${idx}`,
        pozNo,
        description,
        hakedisData,
        fiyat,
        originalIndex: idx
      });
    }
    return result;
  }, [pozList, bilgilerPozList]);

  // Visible hakediş numbers in table rendering and totals
  const visibleHakedisNumbers = useMemo(() => {
    return [Number(selectedHakedisFilter)];
  }, [selectedHakedisFilter]);

  const getCellVal = (poz: any, hakedisNo: number, district: 'arnavutkoy' | 'sultangazi' | 'gaziosman'): number => {
    if (!poz || !poz.hakedisData) return 0;
    const hData = poz.hakedisData[hakedisNo] || poz.hakedisData[String(hakedisNo)];
    const raw = hData?.[district];
    if (raw === undefined || raw === null || raw === '') return 0;
    return parseTurkishFloat(raw);
  };

  const getHakedisTotalForPoz = (poz: any, hakedisNo: number): number => {
    const arn = getCellVal(poz, hakedisNo, 'arnavutkoy');
    const sult = getCellVal(poz, hakedisNo, 'sultangazi');
    const gop = getCellVal(poz, hakedisNo, 'gaziosman');
    return arn + sult + gop;
  };

  const grandTotals = useMemo(() => {
    const totals: Record<number, { arnavutkoy: number, sultangazi: number, gaziosman: number, toplam: number, tutar: number }> = {};
    visibleHakedisNumbers.forEach(hNo => {
      totals[hNo] = { arnavutkoy: 0, sultangazi: 0, gaziosman: 0, toplam: 0, tutar: 0 };
    });
    
    filteredPozList.forEach(poz => {
      visibleHakedisNumbers.forEach(hNo => {
        const arn = getCellVal(poz, hNo, 'arnavutkoy');
        const sul = getCellVal(poz, hNo, 'sultangazi');
        const gop = getCellVal(poz, hNo, 'gaziosman');
        const toplam = arn + sul + gop;
        const tutar = round2(toplam * (poz as any).fiyat);
        
        totals[hNo].arnavutkoy += arn;
        totals[hNo].sultangazi += sul;
        totals[hNo].gaziosman += gop;
        totals[hNo].toplam += toplam;
        totals[hNo].tutar += tutar;
      });
    });
    
    return totals;
  }, [filteredPozList, visibleHakedisNumbers]);

  const renderFormattedVal = (val: number) => {
    if (!val || val === 0 || isNaN(val)) {
      return <span className="text-slate-400 font-normal text-center inline-block w-full">-</span>;
    }
    const absVal = Math.abs(val);
    const formatted = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 10 }).format(absVal);
    if (val < 0) {
      return <span className="text-rose-600 font-bold">-{formatted}</span>;
    }
    return formatted;
  };

  const renderFormattedTotalAmount = (val: number) => {
    if (!val || val === 0 || isNaN(val)) {
      return <span className="text-slate-400 font-normal text-center inline-block w-full">-</span>;
    }
    const absVal = Math.abs(val);
    const formatted = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(absVal);
    if (val < 0) {
      return <span className="text-rose-600 font-bold">-{formatted}</span>;
    }
    return formatted;
  };

  return (
    <div className="space-y-4 pb-12">
      
      {/* Hakediş Selector Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-emerald-600" />
            Hakediş Seçimi:
          </span>
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-300 rounded-xl p-1 shadow-xs">
            <button
              onClick={() => setSelectedHakedisFilter(Math.max(1, selectedHakedisFilter - 1))}
              disabled={selectedHakedisFilter <= 1}
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30 transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-bold text-slate-800 min-w-[100px] text-center">
              {selectedHakedisFilter}. Hakediş
            </span>
            <button
              onClick={() => setSelectedHakedisFilter(Math.min(24, selectedHakedisFilter + 1))}
              disabled={selectedHakedisFilter >= 24}
              className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30 transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
        
        <button 
          onClick={() => handleClearHakedisData(selectedHakedisFilter)} 
          disabled={isViewer} 
          className="px-4 py-2 bg-white border border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" /> {selectedHakedisFilter}. Hakediş Değerlerini Sil
        </button>
      </div>

      {/* Main Interactive Matrix Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto max-w-full">
          <table className="w-full text-left border-collapse min-w-[1200px]">
            <thead>
              {/* Level 1 Header (Hakediş Names) */}
              <tr className="bg-slate-800 text-white text-xs font-extrabold uppercase tracking-wider border-b border-slate-700">
                <th rowSpan={2} className="py-3 px-3 w-12 min-w-[48px] max-w-[48px] text-center sticky left-0 z-20 bg-slate-800 border-r border-slate-700">
                  #
                </th>
                <th rowSpan={2} className="py-3 px-3 w-24 min-w-[96px] max-w-[96px] text-center sticky left-[48px] z-20 bg-slate-800 border-r border-slate-700">
                  Poz No
                </th>
                <th
                  rowSpan={2}
                  className="py-3 px-4 w-80 min-w-[320px] max-w-[320px] sticky left-[144px] z-20 bg-slate-800 border-r border-slate-700"
                >
                  <span>Poz Açıklaması</span>
                </th>

                {visibleHakedisNumbers.map((hNo) => {
                  return (
                    <th
                      key={hNo}
                      colSpan={5}
                      className="py-2.5 px-3 text-center border-r border-slate-700 bg-slate-800/90 relative group"
                    >
                      <div className="flex items-center justify-center gap-2">
                        <div className="flex flex-col items-center gap-1">
                          <span>{hNo}. HAKEDİŞ</span>
                          {(() => {
                            const rawD = (hakedisDates?.[hNo] || hakedisDates?.[String(hNo)] || DEFAULT_HAKEDIS_DATES[hNo] || '').trim();
                            let currentD = rawD;
                            if (hNo === 6 && (currentD.startsWith('Eylül') || !currentD)) currentD = 'Ağustos 2026';
                            if (hNo === 7 && (currentD.startsWith('Ağustos') || !currentD)) currentD = 'Eylül 2026';
                            const currentM = currentD.split(' ')[0] || '';
                            const currentY = currentD.split(' ')[1] || '';
                            return (
                              <div className="flex flex-col gap-1 items-center">
                                <select 
                                  value={currentM}
                                  onChange={(e) => {
                                      if (isViewer) return;
                                      const newMonth = e.target.value;
                                      const newVal = newMonth || currentY ? `${newMonth} ${currentY}`.trim() : '';
                                      setHakedisDates(prev => ({ ...(prev || {}), [hNo]: newVal }));
                                  }}
                                  disabled={isViewer}
                                  className="w-[70px] px-1 py-0.5 text-center text-[9.5px] bg-slate-700/50 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-emerald-500 focus:bg-slate-700 transition-colors custom-scrollbar font-bold"
                                >
                                  <option value="">Ay</option>
                                  {MONTHS.map((m, i) => <option key={i} value={m}>{m}</option>)}
                                </select>
                                <select 
                                  value={currentY}
                                  onChange={(e) => {
                                      if (isViewer) return;
                                      const newYear = e.target.value;
                                      const newVal = currentM || newYear ? `${currentM} ${newYear}`.trim() : '';
                                      setHakedisDates(prev => ({ ...(prev || {}), [hNo]: newVal }));
                                  }}
                                  disabled={isViewer}
                                  className="w-[70px] px-1 py-0.5 text-center text-[9.5px] bg-slate-700/50 border border-slate-600 rounded text-slate-200 focus:outline-none focus:border-emerald-500 focus:bg-slate-700 transition-colors custom-scrollbar font-bold"
                                >
                                  <option value="">Yıl</option>
                                  {YEARS.map((y, i) => <option key={i} value={y}>{y}</option>)}
                                </select>
                              </div>
                            );
                          })()}
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => setBulkPasteModal({ isOpen: true, type: 'hakedis', hakedisNo: hNo })} disabled={isViewer}
                            className="p-1 rounded bg-slate-700 hover:bg-emerald-600 text-white transition-colors"
                            title={`${hNo}. Hakediş İçin Toplu Veri Gir`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleClearHakedisData(hNo)} disabled={isViewer}
                            className="p-1 rounded bg-slate-700 hover:bg-rose-600 text-white transition-colors"
                            title={`${hNo}. Hakediş Verilerini Temizle`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </th>
                  );
                })}
              </tr>

              {/* Level 2 Header (District Names + Totals) */}
              <tr className="bg-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-700 border-b border-slate-300">
                {visibleHakedisNumbers.map((hNo) => (
                  <React.Fragment key={`sub-${hNo}`}>
                    <th 
                      className={`py-2 px-2 text-right bg-emerald-100/90 text-emerald-950 border-r border-emerald-200 min-w-[85px] ${isViewer ? 'cursor-default' : 'cursor-pointer hover:bg-emerald-200'} transition-colors group font-black`}
                      onClick={() => { if (!isViewer) setBulkPasteModal({ isOpen: true, type: 'district', hakedisNo: hNo, district: 'arnavutkoy' }); }}
                      title={isViewer ? "Arnavutköy" : "Arnavutköy İçin Toplu Veri Gir"}
                    >
                      <div className="flex items-center justify-end gap-1">
                        {!isViewer && <Plus className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-emerald-700" />}
                        <span className="text-emerald-950">Arnavutköy</span>
                      </div>
                    </th>
                    <th 
                      className={`py-2 px-2 text-right bg-amber-100/90 text-amber-950 border-r border-amber-200 min-w-[85px] ${isViewer ? 'cursor-default' : 'cursor-pointer hover:bg-amber-200'} transition-colors group font-black`}
                      onClick={() => { if (!isViewer) setBulkPasteModal({ isOpen: true, type: 'district', hakedisNo: hNo, district: 'sultangazi' }); }}
                      title={isViewer ? "Sultangazi" : "Sultangazi İçin Toplu Veri Gir"}
                    >
                      <div className="flex items-center justify-end gap-1">
                        {!isViewer && <Plus className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-amber-700" />}
                        <span className="text-amber-950">Sultangazi</span>
                      </div>
                    </th>
                    <th 
                      className={`py-2 px-2 text-right bg-purple-100/90 text-purple-950 border-r border-purple-200 min-w-[85px] ${isViewer ? 'cursor-default' : 'cursor-pointer hover:bg-purple-200'} transition-colors group font-black`}
                      onClick={() => { if (!isViewer) setBulkPasteModal({ isOpen: true, type: 'district', hakedisNo: hNo, district: 'gaziosman' }); }}
                      title={isViewer ? "Gaziosmanpaşa" : "Gaziosmanpaşa İçin Toplu Veri Gir"}
                    >
                      <div className="flex items-center justify-end gap-1">
                        {!isViewer && <Plus className="w-2.5 h-2.5 opacity-0 group-hover:opacity-100 text-purple-700" />}
                        <span className="text-purple-950">Gaziosmanpaşa</span>
                      </div>
                    </th>
                    <th className="py-2 px-2 text-right bg-slate-200 text-slate-900 font-extrabold border-r border-slate-300 min-w-[90px]">
                      Toplam
                    </th>
                    <th className="py-2 px-2 text-right bg-slate-300 text-slate-900 font-extrabold border-r border-slate-400 min-w-[100px]">
                      Tutar
                    </th>
                  </React.Fragment>
                ))}
              </tr>
            </thead>
            
            <tbody className="divide-y divide-slate-200 text-xs font-semibold text-slate-800">
              {filteredPozList.length === 0 ? (
                <tr>
                  <td
                    colSpan={100}
                    className="py-12 text-center text-slate-500 font-medium bg-slate-50"
                  >
                    Poz verisi bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredPozList.map((poz, idx) => {
                  const isEven = idx % 2 === 0;

                  return (
                    <tr
                      key={poz.id}
                      className={`hover:bg-amber-50/50 transition-colors ${
                        isEven ? 'bg-white' : 'bg-slate-50/40'
                      }`}
                    >
                      {/* Row Index */}
                      <td className="py-2.5 px-3 w-12 min-w-[48px] max-w-[48px] text-center font-mono text-[11px] text-slate-400 sticky left-0 z-10 bg-inherit border-r border-slate-200">
                        {idx + 1}
                      </td>

                      {/* Poz No */}
                      <td className="py-2.5 px-3 w-24 min-w-[96px] max-w-[96px] sticky left-[48px] z-10 bg-inherit border-r border-slate-200 font-semibold text-sky-700 text-center">
                        {poz.pozNo}
                      </td>

                      {/* Poz Description */}
                      <td className="py-2.5 px-4 w-80 min-w-[320px] max-w-[320px] font-bold text-slate-900 sticky left-[144px] z-10 bg-inherit border-r border-slate-200">
                        <div className="line-clamp-2" title={poz.description}>
                          {poz.description}
                        </div>
                      </td>

                      {/* Hakediş Columns */}
                      {visibleHakedisNumbers.map((hNo) => {
                        const hTotal = getHakedisTotalForPoz(poz, hNo);

                        return (
                          <React.Fragment key={`cell-${poz.id}-${hNo}`}>
                            {/* Arnavutköy */}
                            <td
                              onClick={() => {
                                if (isViewer) return;
                                setEditingCell({ pozId: poz.id, hakedisNo: hNo, district: 'arnavutkoy', idx: poz.originalIndex });
                                setEditValue(String(getCellVal(poz, hNo, 'arnavutkoy') || ''));
                              }}
                              className={`py-2.5 px-2 text-right font-mono text-[11px] border-r border-slate-200 ${isViewer ? 'cursor-default' : 'cursor-pointer hover:bg-sky-100/70 hover:font-bold'} transition-all`}
                              title={isViewer ? undefined : "Değeri düzenlemek için tıklayın"}
                            >
                              {editingCell?.pozId === poz.id && editingCell?.hakedisNo === hNo && editingCell?.district === 'arnavutkoy' ? (
                                <input
                                  type="text"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  onBlur={handleSaveCellEdit}
                                  onKeyDown={(e) => e.key === 'Enter' && handleSaveCellEdit()}
                                  onPaste={handleTablePaste}
                                  autoFocus
                                  className="w-16 px-1 py-0.5 text-right font-mono text-xs bg-white border border-sky-500 rounded focus:outline-none"
                                />
                              ) : (
                                renderFormattedVal(getCellVal(poz, hNo, 'arnavutkoy'))
                              )}
                            </td>

                            {/* Sultangazi */}
                            <td
                              onClick={() => {
                                if (isViewer) return;
                                setEditingCell({ pozId: poz.id, hakedisNo: hNo, district: 'sultangazi', idx: poz.originalIndex });
                                setEditValue(String(getCellVal(poz, hNo, 'sultangazi') || ''));
                              }}
                              className={`py-2.5 px-2 text-right font-mono text-[11px] border-r border-slate-200 ${isViewer ? 'cursor-default' : 'cursor-pointer hover:bg-amber-100/70 hover:font-bold'} transition-all`}
                              title={isViewer ? undefined : "Değeri düzenlemek için tıklayın"}
                            >
                              {editingCell?.pozId === poz.id && editingCell?.hakedisNo === hNo && editingCell?.district === 'sultangazi' ? (
                                <input
                                  type="text"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  onBlur={handleSaveCellEdit}
                                  onKeyDown={(e) => e.key === 'Enter' && handleSaveCellEdit()}
                                  onPaste={handleTablePaste}
                                  autoFocus
                                  className="w-16 px-1 py-0.5 text-right font-mono text-xs bg-white border border-amber-500 rounded focus:outline-none"
                                />
                              ) : (
                                renderFormattedVal(getCellVal(poz, hNo, 'sultangazi'))
                              )}
                            </td>

                            {/* Gaziosmanpaşa */}
                            <td
                              onClick={() => {
                                if (isViewer) return;
                                setEditingCell({ pozId: poz.id, hakedisNo: hNo, district: 'gaziosman', idx: poz.originalIndex });
                                setEditValue(String(getCellVal(poz, hNo, 'gaziosman') || ''));
                              }}
                              className={`py-2.5 px-2 text-right font-mono text-[11px] border-r border-slate-200 ${isViewer ? 'cursor-default' : 'cursor-pointer hover:bg-purple-100/70 hover:font-bold'} transition-all`}
                              title={isViewer ? undefined : "Değeri düzenlemek için tıklayın"}
                            >
                              {editingCell?.pozId === poz.id && editingCell?.hakedisNo === hNo && editingCell?.district === 'gaziosman' ? (
                                <input
                                  type="text"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  onBlur={handleSaveCellEdit}
                                  onKeyDown={(e) => e.key === 'Enter' && handleSaveCellEdit()}
                                  onPaste={handleTablePaste}
                                  autoFocus
                                  className="w-16 px-1 py-0.5 text-right font-mono text-xs bg-white border border-purple-500 rounded focus:outline-none"
                                />
                              ) : (
                                renderFormattedVal(getCellVal(poz, hNo, 'gaziosman'))
                              )}
                            </td>

                            {/* Hakediş Row Total */}
                            <td className="py-2.5 px-2 text-right font-mono font-bold text-[11px] bg-slate-100/80 text-slate-900 border-r border-slate-300">
                              {renderFormattedVal(hTotal)}
                            </td>
                            {/* Hakediş Row Amount (Tutar) */}
                            <td className="py-2.5 px-2 text-right font-mono font-bold text-[11px] bg-sky-50 text-slate-900 border-r border-slate-300">
                              {renderFormattedTotalAmount(hTotal * (poz as any).fiyat)}
                            </td>
                          </React.Fragment>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
            <tfoot className="bg-slate-800 text-white font-bold text-xs">
              <tr>
                <td colSpan={3} className="py-3 px-4 text-right border-r border-slate-700">
                  GENEL TOPLAM
                </td>
                {visibleHakedisNumbers.map((hNo) => (
                  <React.Fragment key={`total-${hNo}`}>
                    <td className="py-3 px-2 text-right border-r border-slate-700 font-mono text-emerald-400">
                      {renderFormattedVal(grandTotals[hNo]?.arnavutkoy || 0)}
                    </td>
                    <td className="py-3 px-2 text-right border-r border-slate-700 font-mono text-emerald-400">
                      {renderFormattedVal(grandTotals[hNo]?.sultangazi || 0)}
                    </td>
                    <td className="py-3 px-2 text-right border-r border-slate-700 font-mono text-emerald-400">
                      {renderFormattedVal(grandTotals[hNo]?.gaziosman || 0)}
                    </td>
                    <td className="py-3 px-2 text-right border-r border-slate-700 font-mono text-emerald-400 bg-slate-700/50">
                      {renderFormattedVal(grandTotals[hNo]?.toplam || 0)}
                    </td>
                    <td className="py-3 px-2 text-right border-r border-slate-700 font-mono text-emerald-400 bg-slate-700">
                      {renderFormattedTotalAmount(grandTotals[hNo]?.tutar || 0)}
                    </td>
                  </React.Fragment>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Bulk Paste Modal */}
      {bulkPasteModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Toplu Veri Ekleme ({bulkPasteModal.hakedisNo}. Hakediş)
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {bulkPasteModal.type === 'district' 
                ? `Sadece "${bulkPasteModal.district === 'arnavutkoy' ? 'Arnavutköy' : bulkPasteModal.district === 'sultangazi' ? 'Sultangazi' : 'Gaziosmanpaşa'}" sütunu için verileri alt alta kopyalayıp yapıştırın.` 
                : "Arnavutköy, Sultangazi, ve Gaziosmanpaşa verilerini (3 sütun) yan yana sekme (tab) ile ayrılmış olarak Excel'den kopyalayıp yapıştırabilirsiniz."}
            </p>

            <div className="space-y-4">
              <textarea
                value={bulkPasteText}
                onChange={(e) => setBulkPasteText(e.target.value)}
                placeholder="Verileri buraya yapıştırın..."
                className="w-full h-64 p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setBulkPasteModal({ ...bulkPasteModal, isOpen: false });
                    setBulkPasteText('');
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all"
                >
                  İptal
                </button>
                <button
                  onClick={handleSaveBulkPaste}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
                >
                  Verileri Aktar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Clear Modal */}
      {confirmClearModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col transform transition-all">
            <div className="p-5 border-b border-slate-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Değerleri Sil</h3>
                <p className="text-sm text-slate-500 font-medium">Hakediş: {confirmClearModal.hNo}</p>
              </div>
            </div>
            
            <div className="p-5 bg-slate-50 text-sm text-slate-700 font-medium leading-relaxed">
              Bu hakedişe ait tüm değerleri silmek istediğinize emin misiniz?<br/><br/>
              <span className="font-bold text-rose-600">Not:</span> Silinen değerlerin yerine <code className="bg-rose-100 px-1.5 py-0.5 rounded text-rose-700">-</code> (çizgi) gelecektir.
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end gap-3 bg-white">
              <button
                onClick={() => setConfirmClearModal({ isOpen: false, hNo: 0 })}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-bold transition-all"
              >
                İptal Et
              </button>
              <button
                onClick={() => executeClearHakedisData(confirmClearModal.hNo)}
                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-bold shadow-sm transition-all flex items-center gap-2"
              >
                Evet, Değerleri Sil
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
