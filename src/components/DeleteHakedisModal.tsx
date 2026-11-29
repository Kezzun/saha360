import React, { useState, useMemo, useEffect } from 'react';
import { WorkOrder } from '../types';
import { AlertTriangle, Trash2, X, Layers } from 'lucide-react';

interface DeleteHakedisModalProps {
  isOpen: boolean;
  onClose: () => void;
  workOrders: WorkOrder[];
  onDeleteHakedis: (hakedisNo: string) => void;
}

// Helper to reliably compare hakedis numbers in all formats
const isHakedisMatch = (itemHakedisNo: any, targetHakedisNo: string): boolean => {
  if (itemHakedisNo === undefined || itemHakedisNo === null) return false;
  const targetStr = String(targetHakedisNo).trim();
  if (!targetStr) return false;

  const itemStr = String(itemHakedisNo).trim();
  if (itemStr === targetStr) return true;

  const targetNum = Number(targetStr);
  const itemNum = Number(itemStr);
  if (!isNaN(targetNum) && !isNaN(itemNum) && targetNum === itemNum) return true;

  const targetDigits = targetStr.replace(/\D+/g, '');
  const itemDigits = itemStr.replace(/\D+/g, '');
  if (targetDigits && itemDigits && targetDigits === itemDigits) return true;

  return false;
};

export const DeleteHakedisModal: React.FC<DeleteHakedisModalProps> = ({
  isOpen,
  onClose,
  workOrders,
  onDeleteHakedis,
}) => {
  const availableHakedisList = useMemo(() => {
    const set = new Set<string>();
    workOrders.forEach((wo) => {
      if (wo.hakedisNo !== undefined && wo.hakedisNo !== null && String(wo.hakedisNo).trim()) {
        set.add(String(wo.hakedisNo).trim());
      }
    });
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [workOrders]);

  const [selectedHakedis, setSelectedHakedis] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      if (availableHakedisList.length > 0) {
        if (!selectedHakedis || !availableHakedisList.some((h) => isHakedisMatch(h, selectedHakedis))) {
          setSelectedHakedis(availableHakedisList[0]);
        }
      }
    }
  }, [isOpen, availableHakedisList]);

  const matchingOrdersCount = useMemo(() => {
    if (!selectedHakedis) return 0;
    return workOrders.filter((wo) => isHakedisMatch(wo.hakedisNo, selectedHakedis)).length;
  }, [workOrders, selectedHakedis]);

  if (!isOpen) return null;

  const handleDeleteClick = () => {
    if (!selectedHakedis.trim()) {
      return;
    }

    if (matchingOrdersCount === 0) {
      return;
    }

    // Directly delete matching orders and close modal
    onDeleteHakedis(selectedHakedis.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-rose-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-rose-700/80 rounded-xl">
              <Trash2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-extrabold">Hakedişteki İşleri Sil</h3>
              <p className="text-xs text-rose-100 font-medium">Hakediş bazlı toplu silme işlemi</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-rose-100 hover:text-white hover:bg-rose-700 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-purple-600" />
              <span>Silinecek Hakediş Numarasını Seçin veya Girin:</span>
            </label>
            
            {availableHakedisList.length > 0 ? (
              <select
                value={selectedHakedis}
                onChange={(e) => setSelectedHakedis(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 cursor-pointer"
              >
                {availableHakedisList.map((hNo) => {
                  const count = workOrders.filter((w) => isHakedisMatch(w.hakedisNo, hNo)).length;
                  return (
                    <option key={hNo} value={hNo}>
                      Hakediş #{hNo} ({count} İş Emri)
                    </option>
                  );
                })}
              </select>
            ) : (
              <input
                type="text"
                value={selectedHakedis}
                onChange={(e) => setSelectedHakedis(e.target.value)}
                placeholder="Örn: 1 veya 2"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            )}
          </div>

          {/* Custom Manuel Hakedis input if list is shown */}
          {availableHakedisList.length > 0 && (
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-500">Veya Başka Hakediş No Girin:</label>
              <input
                type="text"
                value={selectedHakedis}
                onChange={(e) => setSelectedHakedis(e.target.value)}
                placeholder="Manuel Hakediş No Girin..."
                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-rose-400"
              />
            </div>
          )}

          {/* Warning Box */}
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 leading-relaxed">
              <span className="font-bold block mb-0.5">DİKKAT:</span>
              <span>
                Hakediş <strong className="font-extrabold text-amber-950">#{selectedHakedis || '?'}</strong> numarasına ait{' '}
                <strong className="font-extrabold text-rose-700">{matchingOrdersCount} adet</strong> iş emri sistemden kalıcı olarak silinecektir.
              </span>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
          >
            İptal
          </button>

          <button
            type="button"
            onClick={handleDeleteClick}
            disabled={matchingOrdersCount === 0}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 active:scale-95 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Hakediş İşlerini Sil ({matchingOrdersCount})</span>
          </button>
        </div>

      </div>
    </div>
  );
};
