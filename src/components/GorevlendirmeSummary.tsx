import React, { useState, useMemo, useEffect } from 'react';
import { useFirestoreSync } from '../lib/useFirestoreSync';
import { useAuth } from '../context/AuthContext';
import { INITIAL_POZ_DATA, INITIAL_BILGILER_POZ_LIST, PozRow } from '../data/initialPozData';
import { parseTurkishFloat, round2 } from '../utils/numberUtils';
import { 
  FileSpreadsheet, 
  Search, 
  Plus, 
  RotateCcw, 
  Trash2,
  Table,
  CheckCircle2,
  Printer,
  Download
} from 'lucide-react';

export const GorevlendirmeSummary: React.FC = () => {
  const { user } = useAuth();
  const isViewer = user?.role === 'viewer';
  const [searchQuery, setSearchQuery] = useState('');
  const [editingCell, setEditingCell] = useState<{ pozId: string, idx: number } | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  
  const [bulkPasteModal, setBulkPasteModal] = useState<{
    isOpen: boolean;
    type: 'descriptions' | 'gorevlendirme';
  }>({ isOpen: false, type: 'gorevlendirme' });
  const [bulkPasteText, setBulkPasteText] = useState('');
  
  const [bilgilerPozList, setBilgilerPozList] = useFirestoreSync<any[]>('app_state/bilgiler_poz_list', INITIAL_BILGILER_POZ_LIST);

  const [pozList, setPozList] = useFirestoreSync<PozRow[]>('app_state/gorevlendirme_data', INITIAL_POZ_DATA);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newPozDescription, setNewPozDescription] = useState('');
  const [confirmClearModalOpen, setConfirmClearModalOpen] = useState(false);

  useEffect(() => {
    try {
      
    } catch (e) {
      console.warn('Error saving Poz data:', e);
    }
  }, [pozList]);

  const executeResetData = () => {
    setPozList(prev => {
      const base = Array.isArray(prev) ? prev : [];
      return base.map(p => {
        const nextHakedisData = { ...(p.hakedisData || {}) };
        nextHakedisData[1] = {
          gorevlendirme: '-' as any
        };
        return {
          ...p,
          hakedisData: nextHakedisData
        };
      });
    });
    setConfirmClearModalOpen(false);
  };

  const handleResetData = () => {
    if (isViewer) return;
    setConfirmClearModalOpen(true);
  };

  const handleAddPoz = (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewer || !newPozDescription.trim()) return;
    
    

    const newRow: PozRow = {
      id: `poz-${Date.now()}`,
      description: newPozDescription.trim(),
      hakedisData: {}
    };

    setPozList(prev => [...prev, newRow]);
    setNewPozDescription('');
    setIsAddModalOpen(false);
  };

  const handleDeletePoz = (id: string, description: string) => {
    if (isViewer) return;
    if (window.confirm(`"${description}" pozunu silmek istediğinize emin misiniz?`)) {
      setPozList(prev => prev.filter(p => p.id !== id));
    }
  };

  const formatNum = (num: number | undefined | null) => {
    if (num === 0 || !num || isNaN(num)) return '-';
    return num.toLocaleString('tr-TR', { maximumFractionDigits: 10 });
  };

  const formatTotalAmount = (num: number | undefined | null) => {
    if (num === 0 || !num || isNaN(num)) return '-';
    return num.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const getCellVal = (poz: PozRow) => {
    const raw = poz.hakedisData[1]?.gorevlendirme;
    if (raw === undefined || raw === null) return 0;
    return parseTurkishFloat(raw);
  };

  const handleSaveCellEdit = () => {
    if (isViewer || !editingCell) return;
    
    const numValue = parseTurkishFloat(editValue);
    const finalVal = numValue;

    setPozList(prev => {
      const next = [...prev];
      const targetIndex = next.findIndex(p => p.id === editingCell.pozId);
      
      if (targetIndex !== -1) {
        const newPoz = { ...next[targetIndex], hakedisData: { ...next[targetIndex].hakedisData } };
        const currentHData = newPoz.hakedisData[1] || {};
        newPoz.hakedisData[1] = { ...currentHData, gorevlendirme: finalVal };
        next[targetIndex] = newPoz;
      } else {
        const originalIndex = editingCell.idx;
        while(next.length <= originalIndex && originalIndex < bilgilerPozList.length) {
          next.push({ id: `poz-${next.length}`, description: '', hakedisData: {} });
        }
        if (originalIndex < next.length) {
          const newPoz = { ...next[originalIndex], hakedisData: { ...next[originalIndex].hakedisData } };
          const currentHData = newPoz.hakedisData[1] || {};
          newPoz.hakedisData[1] = { ...currentHData, gorevlendirme: finalVal };
          next[originalIndex] = newPoz;
        }
      }
      return next;
    });

    setEditingCell(null);
  };

  const filteredPozList = useMemo(() => {
    const merged = bilgilerPozList.map((bilgi, idx) => {
      const localPoz = pozList[idx] || { id: bilgi.id, hakedisData: {} };
      const fiyatRaw = bilgi.yukleniciFiyati || '0';
      const fiyat = parseTurkishFloat(fiyatRaw);
      return {
        id: localPoz.id || bilgi.id,
        pozNo: bilgi.pozNo || '',
        description: bilgi.pozAciklama || 'İsimsiz Poz',
        hakedisData: localPoz.hakedisData,
        fiyat,
        originalIndex: idx
      };
    });
    return merged.filter(poz => {
      if (!searchQuery.trim()) return true;
      return poz.description.toLowerCase().includes(searchQuery.toLowerCase());
    });
  }, [pozList, bilgilerPozList, searchQuery]);

  const grandTotal = useMemo(() => {
    let sumQty = 0;
    let sumAmount = 0;
    filteredPozList.forEach(poz => {
      const qty = getCellVal(poz);
      sumQty = sumQty + qty;
      sumAmount = sumAmount + round2(qty * poz.fiyat);
    });
    return { qty: sumQty, amount: sumAmount };
  }, [filteredPozList, pozList]);

  const handleSaveBulkPaste = () => {
    if (!bulkPasteText.trim()) return;

    const lines = bulkPasteText.split(/\r?\n/);
    if (lines.length > 0 && lines[lines.length - 1] === '') {
      lines.pop();
    }

    setPozList(prev => {
      const next = [...prev];
      if (bulkPasteModal.type === 'gorevlendirme') {
        const startIndex = 0;
        lines.forEach((line, i) => {
          const idx = startIndex + i;
          while(next.length <= idx && idx < bilgilerPozList.length) {
              next.push({ id: `poz-${next.length}`, description: '', hakedisData: {} });
          }
          if (idx < next.length) {
            let cleanLine = line.trim();
            if (cleanLine === '-' || cleanLine === '—') cleanLine = '';
            const val = parseTurkishFloat(cleanLine);
            if (!isNaN(val)) {
              const currentPoz = next[idx] ? { ...next[idx] } : { id: `poz-${idx}`, description: '', hakedisData: {} };
              const hData = currentPoz.hakedisData ? { ...currentPoz.hakedisData } : {};
              const currentHData = hData[1] ? { ...hData[1] } : {};
              hData[1] = { ...currentHData, gorevlendirme: val };
              currentPoz.hakedisData = hData;
              next[idx] = currentPoz;
            }
          }
        });
      }
      return next;
    });

    setBulkPasteModal({ isOpen: false, type: 'gorevlendirme' });
    setBulkPasteText('');
  };

  const handleExportCSV = () => {
    let csv = 'Sıra No;Poz Açıklaması;Görevlendirme\n';
    filteredPozList.forEach((poz, i) => {
      const val = poz.hakedisData[1]?.gorevlendirme || 0;
      csv += `${i + 1};${poz.description};${val}\n`;
    });
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `Gorevlendirme_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col gap-6 h-full pb-24">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-extrabold text-slate-800 flex items-center gap-3">
            Görevlendirme <span className="text-4xl">📝</span>
          </h1>
          <div className="flex gap-2">
            <button onClick={handleResetData} disabled={isViewer} className="px-4 py-2 bg-white border border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2">
              <RotateCcw className="w-4 h-4" /> Tüm Değerleri Sıfırla
            </button>
            <button onClick={handleExportCSV} className="px-4 py-2 bg-white border border-slate-200 text-slate-600 hover:text-sky-600 hover:bg-sky-50 rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2">
              <Download className="w-4 h-4" /> CSV İndir
            </button>
            <button onClick={() => window.print()} className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-2">
              <Printer className="w-4 h-4" /> Yazdır
            </button>
          </div>
        </div>
        <p className="text-slate-500 font-medium max-w-3xl">
          Görevlendirme imalat miktarları tablosu.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden">
        {/* Controls */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-wrap gap-4 justify-between items-center">
          <div className="flex items-center gap-3 w-full max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Poz açıklaması ile ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            
            
          </div>
        </div>

        {/* Matrix Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse whitespace-nowrap">
            <thead className="bg-slate-100 text-xs text-slate-600 border-b-2 border-slate-300">
              <tr>
                <th className="py-3 px-3 w-16 text-center font-extrabold bg-slate-100 border-r border-slate-300">
                  S.N
                </th>
                <th className="py-3 px-3 font-extrabold bg-slate-100 border-r border-slate-300 min-w-[100px]">
                  Poz No
                </th>
                <th className="py-3 px-4 font-extrabold bg-slate-100 border-r border-slate-300 min-w-[300px]">
                  <div className="flex items-center justify-between">
                    <span>Poz Tanımı / Açıklaması</span>
                  </div>
                </th>
                <th className="py-3 px-2 text-right bg-sky-100 text-sky-950 border-r border-sky-200 min-w-[120px]">
                  <div 
                    className={`flex items-center justify-end gap-1 group ${isViewer ? 'cursor-default' : 'cursor-pointer'}`} 
                    onClick={() => { if (!isViewer) setBulkPasteModal({ isOpen: true, type: 'gorevlendirme' }); }}
                  >
                    <span>Görevlendirme</span>
                  </div>
                </th>
                <th className="py-3 px-2 text-right bg-slate-200 text-slate-900 border-r border-slate-300 min-w-[100px]">
                  Tutar
                </th>
              </tr>
            </thead>
            
            <tbody className="divide-y divide-slate-200 text-xs font-semibold text-slate-800">
              {filteredPozList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500 font-medium bg-slate-50">
                    Aradığınız kriterlere uygun poz bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredPozList.map((poz, idx) => (
                  <tr key={poz.id} className={`hover:bg-amber-50/50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}`}>
                    <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-400 border-r border-slate-200">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 px-3 border-r border-slate-200 font-semibold text-sky-700">
                      {poz.pozNo}
                    </td>
                    <td className="py-2.5 px-4 font-bold text-slate-900 border-r border-slate-200 w-[300px] min-w-[300px] max-w-[300px]">
                      <div title={poz.description} className="line-clamp-2">
                        {poz.description}
                      </div>
                    </td>
                    <td 
                      onClick={() => {
                        if (isViewer) return;
                        setEditingCell({ pozId: poz.id, idx: poz.originalIndex });
                        setEditValue(String(getCellVal(poz) || ''));
                      }}
                      className={`py-2.5 px-2 text-right font-mono text-[11px] border-r border-slate-200 ${isViewer ? 'cursor-default' : 'cursor-pointer hover:bg-sky-100/70 hover:font-bold'} transition-all`}
                    >
                      {editingCell?.pozId === poz.id ? (
                        <input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={handleSaveCellEdit}
                          onKeyDown={(e) => e.key === 'Enter' && handleSaveCellEdit()}
                          autoFocus
                          className="w-full px-1 py-0.5 text-right font-mono text-xs bg-white border border-sky-500 rounded focus:outline-none"
                        />
                      ) : (
                        formatNum(getCellVal(poz))
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono font-bold text-[11px] bg-slate-100/80 text-slate-900 border-r border-slate-300">
                      {formatTotalAmount(getCellVal(poz) * (poz as any).fiyat)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-slate-800 text-white font-bold text-xs">
              <tr>
                <td colSpan={3} className="py-3 px-4 text-right border-r border-slate-700">
                  GENEL TOPLAM
                </td>
                <td className="py-3 px-2 text-right border-r border-slate-700 font-mono text-emerald-400">
                  {formatNum(grandTotal.qty)}
                </td>
                <td className="py-3 px-2 text-right border-r border-slate-700 font-mono text-emerald-400">
                  {formatTotalAmount(grandTotal.amount)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {bulkPasteModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              {bulkPasteModal.type === 'descriptions' ? 'Toplu Poz Açıklaması Ekleme' : 'Toplu Veri Ekleme'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {bulkPasteModal.type === 'descriptions'
                ? "Poz açıklamalarını alt alta kopyalayıp yapıştırın. Yeni satırlar otomatik olarak tabloya eklenecektir."
                : "Görevlendirme miktarlarını alt alta kopyalayıp yapıştırın."}
            </p>
            <div className="space-y-4">
              <textarea
                value={bulkPasteText}
                onChange={(e) => setBulkPasteText(e.target.value)}
                placeholder="Verileri buraya yapıştırın..."
                className="w-full h-64 p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={() => setBulkPasteModal({ isOpen: false, type: 'gorevlendirme' })} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all">
                  İptal
                </button>
                <button onClick={handleSaveBulkPaste} className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all">
                  Verileri Aktar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Yeni Poz Kalemi Ekle</h3>
            <form onSubmit={handleAddPoz} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Poz Açıklaması / Tanımı *</label>
                <input
                  type="text"
                  required
                  value={newPozDescription}
                  onChange={(e) => setNewPozDescription(e.target.value)}
                  placeholder="Örn: Ø1000mm BACA İmalatı..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all">
                  İptal
                </button>
                <button type="submit" className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all">
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Clear Modal */}
      {confirmClearModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col transform transition-all">
            <div className="p-5 border-b border-slate-100 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-rose-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Değerleri Sil</h3>
                <p className="text-sm text-slate-500 font-medium">Tüm Görevlendirme Verileri</p>
              </div>
            </div>
            
            <div className="p-5 bg-slate-50 text-sm text-slate-700 font-medium leading-relaxed">
              Tüm görevlendirme değerlerini silmek istediğinize emin misiniz?<br/><br/>
              <span className="font-bold text-rose-600">Not:</span> Silinen değerlerin yerine <code className="bg-rose-100 px-1.5 py-0.5 rounded text-rose-700">-</code> (çizgi) gelecektir.
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end gap-3 bg-white">
              <button
                onClick={() => setConfirmClearModalOpen(false)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-bold transition-all"
              >
                İptal Et
              </button>
              <button
                onClick={executeResetData}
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
