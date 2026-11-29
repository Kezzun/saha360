import React, { useState, useMemo, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { WorkOrder } from '../types';
import { hasUnresolvedConflict, normalizeTurkish, cleanDateOnly } from '../utils/duplicateUtils';
import { openCompactPopup } from '../utils/popupUtils';
import { 
  Search, 
  CheckSquare, 
  AlertTriangle, 
  XCircle, 
  Trash2, 
  Image as ImageIcon, 
  Edit3, 
  FileSpreadsheet, 
  Layers,
  MapPin,
  ExternalLink,
  X,
  Tag,
  ChevronDown,
  Filter,
  Upload,
  Plus
} from 'lucide-react';

interface WorkOrdersTableProps {
  workOrders: WorkOrder[];
  onToggleMukerrer: (id: string) => void;
  onToggleIptal: (id: string) => void;
  onDeleteRecord: (id: string) => void;
  onOpenPhotoModal: (photos: string[], title: string) => void;
  onOpenLocationModal?: (location: string, addressInfo: string) => void;
  onEditRecord: (record: WorkOrder) => void;
  onBulkAction?: (ids: string[], action: 'mukerrer' | 'iptal' | 'delete') => void;
  onOpenUpload?: () => void;
  isBrifingMode?: boolean;
  onChangeMetre?: (id: string, metre?: number) => void;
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

export const WorkOrdersTable: React.FC<WorkOrdersTableProps> = ({
  workOrders,
  onToggleMukerrer,
  onToggleIptal,
  onDeleteRecord,
  onOpenPhotoModal,
  onOpenLocationModal,
  onEditRecord,
  onBulkAction,
  onOpenUpload,
  isBrifingMode,
  onChangeMetre,
}) => {
  const { user } = useAuth();
  const isViewer = user?.role === 'viewer';
  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedHakedis, setSelectedHakedis] = useState<string>('all');
  const [selectedFaaliyetler, setSelectedFaaliyetler] = useState<Set<string>>(new Set());
  const [isFaaliyetDropdownOpen, setIsFaaliyetDropdownOpen] = useState(false);
  const [faaliyetSearchFilter, setFaaliyetSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'gecerli' | 'mukerrer' | 'iptal'>('all');

  // Listen for reset_table_filters custom event (e.g., triggered after PDF import)
  useEffect(() => {
    const handleResetFilters = () => {
      setSearchTerm('');
      setSelectedHakedis('all');
      setSelectedFaaliyetler(new Set());
      setStatusFilter('all');
    };
    window.addEventListener('reset_table_filters', handleResetFilters);
    return () => window.removeEventListener('reset_table_filters', handleResetFilters);
  }, []);

  // Selected Work Order IDs
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Check if item is selected
  const isSelected = (id: string) => selectedIds.has(id);

  // Toggle single item selection
  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Unique list for hakediş filter dropdown
  const availableHakedisList = useMemo(() => {
    const set = new Set(
      workOrders
        .map((wo) => String(wo.hakedisNo || '').trim())
        .filter((h) => h && h !== '0' && h !== 'undefined')
    );
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [workOrders]);

  // Counts map per Faaliyet Türü
  const faaliyetCounts = useMemo(() => {
    const map = new Map<string, number>();
    workOrders.forEach((item) => {
      const name = (item.faaliyetAciklamasi && item.faaliyetAciklamasi.trim())
        ? item.faaliyetAciklamasi.trim()
        : (item.cagriTuru && item.cagriTuru.trim())
        ? item.cagriTuru.trim()
        : 'Belirtilmedi';
      map.set(name, (map.get(name) || 0) + 1);
    });
    return map;
  }, [workOrders]);

  // Unique sorted list for Faaliyet Açıklaması / Türü dropdown filter
  const availableFaaliyetList = useMemo(() => {
    return Array.from(faaliyetCounts.keys()).sort((a, b) => String(a).localeCompare(String(b), 'tr'));
  }, [faaliyetCounts]);

  // Handlers for Faaliyet Türü multi-select
  const toggleFaaliyetSelect = (faalName: string) => {
    setSelectedFaaliyetler((prev) => {
      const next = new Set(prev);
      if (next.has(faalName)) {
        next.delete(faalName);
      } else {
        next.add(faalName);
      }
      return next;
    });
  };

  const selectAllFaaliyetler = () => {
    setSelectedFaaliyetler(new Set(availableFaaliyetList));
  };

  const clearFaaliyetler = () => {
    setSelectedFaaliyetler(new Set());
  };

  // Filtered List sorted by Hakedis No and Sira No
  const filteredWorkOrders = useMemo(() => {
    const list = workOrders.filter((item) => {
      // Search with Turkish character and case normalization
      if (searchTerm.trim()) {
        const queryNorm = normalizeTurkish(searchTerm);
        const fullAddressNorm = normalizeTurkish(`${item.ilce || 'GAZİOSMANPAŞA'} ${item.mahalle} ${item.sokak} ${item.binaNo}`);
        const isemriNorm = normalizeTurkish(item.isemriNo);
        const ilceNorm = normalizeTurkish(item.ilce || 'GAZİOSMANPAŞA');
        const faaliyetNorm = normalizeTurkish(item.faaliyetAciklamasi || '');
        const cagriNorm = normalizeTurkish(item.cagriTuru || '');
        const onaylayanNorm = normalizeTurkish(item.onaylayan || '');

        const searchMatch = 
          isemriNorm.includes(queryNorm) ||
          ilceNorm.includes(queryNorm) ||
          fullAddressNorm.includes(queryNorm) ||
          faaliyetNorm.includes(queryNorm) ||
          cagriNorm.includes(queryNorm) ||
          onaylayanNorm.includes(queryNorm);

        if (!searchMatch) return false;
      }

      // Hakediş filter
      if (selectedHakedis !== 'all' && String(item.hakedisNo) !== selectedHakedis) {
        return false;
      }

      // Faaliyet Açıklaması / Türü Multi-select filter
      if (selectedFaaliyetler.size > 0 && selectedFaaliyetler.size < availableFaaliyetList.length) {
        const faal = (item.faaliyetAciklamasi && item.faaliyetAciklamasi.trim())
          ? item.faaliyetAciklamasi.trim()
          : (item.cagriTuru && item.cagriTuru.trim())
          ? item.cagriTuru.trim()
          : 'Belirtilmedi';
        if (!selectedFaaliyetler.has(faal)) return false;
      }

      const isConflict = hasUnresolvedConflict(item, workOrders);

      // Status Filter
      if (statusFilter === 'mukerrer' && !item.isMukerrer && !isConflict) return false;
      if (statusFilter === 'iptal' && !item.isIptal) return false;
      if (statusFilter === 'gecerli' && (item.isMukerrer || item.isIptal || isConflict)) return false;

      return true;
    });

    // Sort by Hakediş No (ascending) then Sıra No (ascending)
    return list.sort((a, b) => {
      const hA = Number(a.hakedisNo) || 0;
      const hB = Number(b.hakedisNo) || 0;
      if (hA !== hB) return hA - hB;
      const sA = Number(a.siraNo) || 0;
      const sB = Number(b.siraNo) || 0;
      return sA - sB;
    });
  }, [workOrders, searchTerm, selectedHakedis, selectedFaaliyetler, availableFaaliyetList.length, statusFilter]);

  // Displayed List (keeps original sorted order without moving items when selected)
  const displayedWorkOrders = useMemo(() => {
    return filteredWorkOrders;
  }, [filteredWorkOrders]);

  // Check if all filtered items are selected
  const isAllSelected = useMemo(() => {
    if (filteredWorkOrders.length === 0) return false;
    return filteredWorkOrders.every((item) => selectedIds.has(item.id));
  }, [filteredWorkOrders, selectedIds]);

  const isSomeSelected = useMemo(() => {
    return selectedIds.size > 0 && !isAllSelected;
  }, [selectedIds, isAllSelected]);

  // Toggle select all filtered items
  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredWorkOrders.map((w) => w.id)));
    }
  };

  // Clear selection
  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  return (
    <div className="space-y-4">
      
      {/* Sticky Search & Filter Bar */}
      <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl p-4 shadow-sm sticky top-0 z-30">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Search Box with Clear (X) Button */}
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="İş emri no, mahalle, sokak, kapı no veya faaliyet ile ara..."
              className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors"
                title="Aramayı Temizle"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Dropdowns & Status Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            
            {/* PDF Yükle Button on Home Page */}
            {onOpenUpload && (
              <button
                type="button"
                onClick={onOpenUpload}
                disabled={isViewer}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-extrabold flex items-center gap-2 shadow-sm hover:shadow-emerald-600/30 transition-all shrink-0 active:scale-95 cursor-pointer border border-emerald-700"
                title={isBrifingMode ? "Excel'den Veri Yapıştır veya Fotoğraf Yükle" : "Sisteme PDF veya Belge Yükle"}
              >
                <Upload className="w-4 h-4 text-emerald-100 shrink-0" />
                <span>{isBrifingMode ? "Veri Yapıştır / Foto Yükle" : "PDF Yükle"}</span>
              </button>
            )}

            {/* Quick Select All Button */}
            <button
              onClick={toggleSelectAll}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
                isAllSelected
                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
              title={isAllSelected ? "Tümünün Seçimini Kaldır" : "Tümünü Seç"}
            >
              <CheckSquare className="w-3.5 h-3.5 shrink-0" />
              <span>{isAllSelected ? 'Seçimi Kaldır' : 'Tümünü Seç'}</span>
            </button>

            {/* Hakediş Dropdown */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <Layers className="w-3.5 h-3.5 text-purple-600" />
              <label className="text-xs font-semibold text-slate-600">Hakediş:</label>
              <select
                value={selectedHakedis}
                onChange={(e) => setSelectedHakedis(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="all">Tüm Hakedişler</option>
                {availableHakedisList.map((hNo) => (
                  <option key={hNo} value={hNo}>Hakediş #{hNo}</option>
                ))}
              </select>
            </div>

            {/* Faaliyet Türü Multi-Select Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsFaaliyetDropdownOpen((prev) => !prev)}
                className={`flex items-center gap-1.5 border rounded-xl px-3 py-1.5 text-xs font-semibold transition-all focus:outline-none ${
                  selectedFaaliyetler.size > 0 && selectedFaaliyetler.size < availableFaaliyetList.length
                    ? 'bg-indigo-50 border-indigo-300 text-indigo-950 font-bold shadow-2xs'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                }`}
                title="Birden fazla faaliyet türü seçmek için tıklayın"
              >
                <Tag className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="text-slate-500 shrink-0">Faaliyet Türü:</span>
                <span className="font-bold text-slate-900 truncate max-w-[150px]">
                  {selectedFaaliyetler.size === 0 || selectedFaaliyetler.size === availableFaaliyetList.length ? (
                    'Tüm Faaliyet Türleri'
                  ) : selectedFaaliyetler.size === 1 ? (
                    Array.from(selectedFaaliyetler)[0]
                  ) : (
                    `${selectedFaaliyetler.size} Tür Seçili`
                  )}
                </span>
                {selectedFaaliyetler.size > 0 && selectedFaaliyetler.size < availableFaaliyetList.length && (
                  <span className="px-1.5 py-0.5 bg-indigo-600 text-white rounded-md text-[10px] font-extrabold shrink-0">
                    {selectedFaaliyetler.size}
                  </span>
                )}
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${isFaaliyetDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Popover Menu */}
              {isFaaliyetDropdownOpen && (
                <>
                  {/* Backdrop to close popover */}
                  <div 
                    className="fixed inset-0 z-30" 
                    onClick={() => setIsFaaliyetDropdownOpen(false)} 
                  />

                  <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-40 p-3 space-y-2 text-xs animate-in fade-in slide-in-from-top-1 duration-150">
                    
                    {/* Header & Quick Action Buttons */}
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900">
                        <Tag className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Faaliyet Türü Filtresi</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={selectAllFaaliyetler}
                          className="px-2 py-0.5 text-[11px] font-bold text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                        >
                          Tümünü Seç
                        </button>
                        <span className="text-slate-300">|</span>
                        <button
                          type="button"
                          onClick={clearFaaliyetler}
                          className="px-2 py-0.5 text-[11px] font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors"
                        >
                          Temizle
                        </button>
                      </div>
                    </div>

                    {/* Quick Search inside dropdown if > 4 items */}
                    {availableFaaliyetList.length > 4 && (
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={faaliyetSearchFilter}
                          onChange={(e) => setFaaliyetSearchFilter(e.target.value)}
                          placeholder="Faaliyet türlerinde ara..."
                          className="w-full pl-8 pr-7 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                        {faaliyetSearchFilter && (
                          <button
                            type="button"
                            onClick={() => setFaaliyetSearchFilter('')}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}

                    {/* Faaliyet List with Checkboxes */}
                    <div className="max-h-56 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
                      {availableFaaliyetList.length === 0 ? (
                        <p className="p-3 text-center text-slate-400">Faaliyet türü bulunamadı</p>
                      ) : (
                        availableFaaliyetList
                          .filter((faal) => !faaliyetSearchFilter || normalizeTurkish(faal).includes(normalizeTurkish(faaliyetSearchFilter)))
                          .map((faal) => {
                            const isChecked = selectedFaaliyetler.has(faal);
                            const count = faaliyetCounts.get(faal) || 0;

                            return (
                              <label
                                key={faal}
                                className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors ${
                                  isChecked
                                    ? 'bg-indigo-50/90 text-indigo-950 font-bold'
                                    : 'hover:bg-slate-50 text-slate-700 font-medium'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 truncate pr-2">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => toggleFaaliyetSelect(faal)}
                                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                                  />
                                  <span className="truncate text-xs">{faal}</span>
                                </div>
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold shrink-0 ${
                                  isChecked ? 'bg-indigo-200/80 text-indigo-900' : 'bg-slate-100 text-slate-500'
                                }`}>
                                  {count}
                                </span>
                              </label>
                            );
                          })
                      )}
                    </div>

                    {/* Footer / Info */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-slate-500 font-medium">
                      <span className="text-[11px]">
                        {selectedFaaliyetler.size === 0 || selectedFaaliyetler.size === availableFaaliyetList.length
                          ? 'Tüm faaliyet türleri aktif'
                          : `${selectedFaaliyetler.size} / ${availableFaaliyetList.length} seçildi`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsFaaliyetDropdownOpen(false)}
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg shadow-2xs transition-all active:scale-95"
                      >
                        Tamam
                      </button>
                    </div>

                  </div>
                </>
              )}
            </div>

            {/* Status Tabs */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  statusFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-sm font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tümü ({workOrders.length})
              </button>

              <button
                onClick={() => setStatusFilter('gecerli')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  statusFilter === 'gecerli'
                    ? 'bg-emerald-600 text-white shadow-sm font-bold'
                    : 'text-emerald-700 hover:bg-emerald-50'
                }`}
              >
                Geçerli
              </button>

              <button
                onClick={() => setStatusFilter('mukerrer')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  statusFilter === 'mukerrer'
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                    : 'text-amber-800 hover:bg-amber-100'
                }`}
              >
                Mükerrer
              </button>

              <button
                onClick={() => setStatusFilter('iptal')}
                className={`px-3 py-1 rounded-lg transition-all ${
                  statusFilter === 'iptal'
                    ? 'bg-rose-600 text-white font-bold shadow-sm'
                    : 'text-rose-700 hover:bg-rose-50'
                }`}
              >
                İptal
              </button>
            </div>

          </div>

        </div>

      </div>

      {/* Floating Selection Action Bar */}
      {selectedIds.size > 0 && (
        <div className="bg-slate-900 text-white rounded-2xl p-3 px-4 shadow-xl flex flex-wrap items-center justify-between gap-3 border border-slate-700 animate-in fade-in slide-in-from-top-2 duration-200 sticky top-20 z-25">
          <div className="flex items-center gap-3">
            <span className="flex items-center justify-center bg-emerald-500 text-slate-950 font-black text-xs px-3 py-1 rounded-lg shadow-2xs">
              {selectedIds.size} SEÇİLİ
            </span>
            <span className="text-xs text-slate-300 font-medium hidden sm:inline">
              Seçilen iş emirleri geçici olarak listenin en altına taşındı.
            </span>
            <button
              onClick={toggleSelectAll}
              className="text-xs text-emerald-400 hover:text-emerald-300 underline font-extrabold transition-colors"
            >
              {isAllSelected ? 'Seçimi Kaldır' : `Tüm Filtrelenenleri Seç (${filteredWorkOrders.length})`}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={clearSelection}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 active:scale-95"
              title="Seçimi Temizle (Eski Sıralamaya Dön)"
            >
              <X className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span>Seçimi Temizle (Eski Sıralamaya Dön)</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Work Orders Table with Spacing Between Rows */}
      <div className="bg-slate-50/50 border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-separate border-spacing-y-2.5 px-3">
            
            {/* Table Header - Sticky inside table scrollview */}
            <thead className="sticky top-0 z-20 bg-slate-900 text-white shadow-md">
              <tr className="text-slate-100 text-[11px] font-extrabold uppercase tracking-wider bg-slate-900">
                {!isBrifingMode && (
                  <th className="px-2 py-3 text-center bg-slate-900 first:rounded-l-xl w-8">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = isSomeSelected;
                      }}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-slate-700 text-emerald-500 focus:ring-emerald-500 cursor-pointer accent-emerald-500"
                      title={isAllSelected ? "Tümünün Seçimini Kaldır" : "Tüm İş Emirlerini Seç"}
                    />
                  </th>
                )}
                <th className="px-2.5 py-3 font-mono text-purple-300 bg-slate-900">HAKEDİŞ</th>
                <th className="px-2.5 py-3 font-mono bg-slate-900">SIRA NO</th>
                <th className="px-2.5 py-3 font-mono text-emerald-300 bg-slate-900">İŞEMRİ NO</th>
                <th className="px-2.5 py-3 bg-slate-900 text-amber-300">İLÇE</th>
                <th className="px-2.5 py-3 bg-slate-900">MAHALLE</th>
                <th className="px-2.5 py-3 bg-slate-900">SOKAK / CADDE</th>
                <th className="px-2.5 py-3 bg-slate-900 font-mono text-center">BİNA NO</th>
                <th className="px-2.5 py-3 bg-slate-900">KAYIT TARİHİ</th>
                <th className="px-2.5 py-3 bg-slate-900">CEVAP TARİHİ</th>
                <th className="px-2.5 py-3 bg-slate-900">ÇAĞRI TÜRÜ</th>
                <th className="px-2.5 py-3 bg-slate-900 font-mono text-center">FAALİYET KODU</th>
                <th className="px-2.5 py-3 bg-slate-900 max-w-xs xl:max-w-sm">FAALİYET AÇIKLAMASI</th>
                <th className="px-2.5 py-3 bg-slate-900 text-blue-300">KONUM</th>
                <th className="px-2.5 py-3 bg-slate-900 text-indigo-300">FOTOĞRAFLAR</th>
                <th className="px-2.5 py-3 bg-slate-900">ONAYLAYAN</th>
                {isBrifingMode ? (
                  <th className="px-2.5 py-3 text-center last:rounded-r-xl bg-slate-900 text-teal-300">METRE</th>
                ) : (
                  <th className="px-2.5 py-3 text-center last:rounded-r-xl bg-slate-900">DURUM / EYLEMLER</th>
                )}
              </tr>
            </thead>

            {/* Table Body with Clear Row Spacing */}
            <tbody className="text-xs font-medium">
              {filteredWorkOrders.length === 0 ? (
                <tr>
                  <td colSpan={17} className="p-12 text-center text-slate-500 bg-white rounded-xl border border-slate-200">
                    <FileSpreadsheet className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm font-bold text-slate-800">Henüz Yüklü İş Emri Bulunmuyor</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                      Sisteme iş emri verilerini eklemek için aşağıdaki veya yukarıdaki <span className="font-bold text-emerald-700">{isBrifingMode ? "\"Veri Yapıştır / Foto Yükle\"" : "\"PDF Yükle\""}</span> butonunu kullanabilirsiniz.
                    </p>
                    {onOpenUpload && (
                      <button
                        type="button"
                        onClick={onOpenUpload}
                        disabled={isViewer}
                        className="mt-4 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold inline-flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-emerald-100" />
                        <span>{isBrifingMode ? "Excel Verisi Yapıştır / Fotoğraf Yükle" : "PDF Yükle & Veri Aktar"}</span>
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                displayedWorkOrders.map((item) => {
                  const isConflictUnresolved = hasUnresolvedConflict(item, workOrders);
                  const itemIsSelected = isSelected(item.id);

                  // Row Background styling for Mükerrer / İptal / Conflict / Selected
                  let rowBg = 'bg-white hover:bg-slate-50/80 border-slate-200/80 shadow-2xs';
                  if (!isBrifingMode) {
                    if (item.isIptal) {
                      rowBg = 'bg-rose-100/90 hover:bg-rose-200/90 text-rose-950 border-rose-300/80 shadow-xs font-semibold';
                    } else if (item.isMukerrer) {
                      rowBg = 'bg-amber-100/90 hover:bg-amber-200/90 text-amber-950 border-amber-300/80 shadow-xs font-semibold';
                    }
                  }

                  if (itemIsSelected) {
                    rowBg += ' ring-2 ring-emerald-500/70 bg-emerald-50/60';
                  }

                  const photosList = [item.foto1, item.foto2, item.foto3].filter(Boolean) as string[];

                  return (
                    <tr 
                      key={item.id} 
                      className={`transition-all rounded-xl border ${rowBg}`}
                    >
                      {/* Checkbox Cell */}
                      {!isBrifingMode && (
                        <td className="p-2.5 text-center first:rounded-l-xl">
                          <input
                            type="checkbox"
                            checked={itemIsSelected}
                            onChange={() => toggleSelectOne(item.id)}
                            className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
                            title="Bu İş Emrini Seç"
                          />
                        </td>
                      )}

                      {/* Hakediş No */}
                      <td className="p-2.5 font-mono font-bold">
                        <span className="px-2.5 py-1 bg-purple-100/80 border border-purple-200 text-purple-900 rounded-lg text-xs">
                          #{item.hakedisNo}
                        </span>
                      </td>

                      {/* Sıra No */}
                      <td className="p-2.5 font-mono text-slate-600 font-semibold">
                        {item.siraNo}
                      </td>

                      {/* İşemri No */}
                      <td className="p-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{item.isemriNo}</span>
                          {!isBrifingMode && isConflictUnresolved && !item.isMukerrer && (
                            <span 
                              className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse border border-white" 
                              title="Çakışan Mükerrer Adayı Kayıt!"
                            />
                          )}
                        </div>
                      </td>

                      {/* İlçe */}
                      <td className="p-2.5 font-bold text-slate-800 whitespace-nowrap text-xs uppercase tracking-wide">
                        {item.ilce || 'GAZİOSMANPAŞA'}
                      </td>

                      {/* Mahalle */}
                      <td className="p-2.5 font-semibold text-slate-900">
                        {item.mahalle}
                      </td>

                      {/* Sokak */}
                      <td className="p-2.5 font-medium text-slate-800">
                        {item.sokak}
                      </td>

                      {/* Bina No */}
                      <td className="p-2.5 font-mono font-extrabold text-center text-slate-900">
                        {(!item.binaNo || !item.binaNo.trim()) ? (
                          <span className="px-2.5 py-1 bg-rose-600 text-white border border-rose-700 rounded-md font-black text-xs inline-block shadow-2xs animate-pulse" title="Bina Numarası Boş!">
                            BOŞ
                          </span>
                        ) : (
                          item.binaNo
                        )}
                      </td>

                      {/* Kayıt Tarihi */}
                      <td className="p-2.5 text-slate-900 font-medium text-[11px] whitespace-nowrap">
                        {cleanDateOnly(item.kayitTarihi)}
                      </td>

                      {/* Cevap Tarihi */}
                      <td className="p-2.5 text-slate-800 font-medium text-[11px] whitespace-nowrap">
                        {cleanDateOnly(item.cevapTarihi)}
                      </td>

                      {/* Çağrı Türü */}
                      <td className="p-2.5 text-slate-900 font-semibold text-[11px]">
                        {item.cagriTuru}
                      </td>

                      {/* Faaliyet Kodu */}
                      <td className="p-2.5 text-center font-mono font-bold text-slate-900 text-xs whitespace-nowrap">
                        {item.faaliyetKodu}
                      </td>

                      {/* Faaliyet Açıklaması */}
                      <td className="p-2.5 text-slate-900 leading-relaxed max-w-xs xl:max-w-sm break-words whitespace-normal text-xs font-normal">
                        <div title={item.faaliyetAciklamasi}>
                          {item.faaliyetAciklamasi}
                        </div>
                      </td>

                      {/* Konum Column */}
                      <td className="p-2.5 whitespace-nowrap">
                        {item.konum ? (
                          <a
                            href={item.konum.startsWith('http') ? item.konum : `https://maps.google.com/?q=${encodeURIComponent(item.konum)}`}
                            onClick={(e) => openCompactPopup(item.konum, e)}
                            className="p-1.5 bg-blue-50 border border-blue-300 text-blue-700 hover:bg-blue-100 rounded-lg shadow-2xs transition-colors inline-flex items-center justify-center cursor-pointer"
                            title={`Harita Konumunu Aç: ${item.konum}`}
                          >
                            <MapPin className="w-4 h-4 text-blue-600" />
                          </a>
                        ) : (
                          <span className="text-slate-400 text-xs italic">-</span>
                        )}
                      </td>

                      {/* Fotoğraflar Column */}
                      <td className="p-2.5 whitespace-nowrap">
                        {photosList.length > 0 ? (
                          <div className="flex items-center gap-1.5">
                            {photosList.map((fUrl, fIdx) => (
                              <a
                                key={fIdx}
                                href={fUrl}
                                onClick={(e) => openCompactPopup(fUrl, e)}
                                className="p-1.5 bg-indigo-50 border border-indigo-300 text-indigo-700 hover:bg-indigo-100 rounded-lg shadow-2xs transition-colors inline-flex items-center justify-center cursor-pointer"
                                title={`Fotoğraf ${fIdx + 1}'i Aç`}
                              >
                                <ImageIcon className="w-4 h-4 text-indigo-600" />
                              </a>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs italic">-</span>
                        )}
                      </td>

                                            {/* Onaylayan */}
                      <td className="p-2.5 text-[11px] whitespace-nowrap">
                        {item.onaylayan && item.onaylayan.trim() ? (
                          <span className="text-slate-800 font-semibold">{item.onaylayan}</span>
                        ) : (
                          <span className="px-2 py-0.5 bg-rose-100 text-rose-800 border border-rose-300 rounded font-bold text-[10px] inline-flex items-center gap-1 shadow-2xs" title="Onaylayan Yetkili Girilmemiş">
                            <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                            <span>ONAYLAYAN BOŞ</span>
                          </span>
                        )}
                      </td>

                      {/* Durum & Eylemler / Metre */}
                      {isBrifingMode ? (
                        <td className="p-2.5 text-center whitespace-nowrap last:rounded-r-xl">
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="w-20 px-2 py-1 text-sm text-center border border-slate-300 rounded-md focus:ring-emerald-500 focus:border-emerald-500"
                              placeholder={extractMetersFromText(`${item.cagriTuru || ''} ${item.faaliyetAciklamasi || ''}`) > 0 ? extractMetersFromText(`${item.cagriTuru || ''} ${item.faaliyetAciklamasi || ''}`).toString() : ''}
                              value={item.metre ?? ''}
                              onChange={(e) => {
                                if (onChangeMetre) {
                                  const val = parseFloat(e.target.value);
                                  onChangeMetre(item.id, isNaN(val) ? undefined : val);
                                }
                              }}
                              disabled={isViewer}
                            />
                            <span className="text-slate-500 text-xs font-semibold">m</span>
                          </div>
                        </td>
                      ) : (
                        <td className="p-2.5 text-center whitespace-nowrap last:rounded-r-xl">
                          <div className="flex items-center justify-center gap-2">
                            
                            {/* Clean Status Badge */}
                            {item.isIptal ? (
                              <span className="px-2.5 py-1 bg-rose-600 text-white rounded-lg font-bold text-xs shadow-2xs">
                                İPTAL
                              </span>
                            ) : item.isMukerrer ? (
                              <span className="px-2.5 py-1 bg-amber-400 text-slate-950 rounded-lg font-extrabold text-xs shadow-2xs">
                                MÜKERRER
                              </span>
                            ) : isConflictUnresolved ? (
                              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-900 border border-emerald-300 rounded-lg font-bold text-xs inline-flex items-center gap-1.5" title="Çakışma tespiti mevcut ancak tiklenmediği için GEÇERLİ kabul edilmektedir">
                                <span>GEÇERLİ</span>
                                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 animate-pulse" title="Çakışma Adayı" />
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg font-semibold text-xs">
                                GEÇERLİ
                              </span>
                            )}

                            {/* Action Toggle for İptal (Kırmızı) only - Mükerrer yap is removed from here */}
                            {!isViewer && (
                              <div className="flex items-center gap-1">
                                {/* İptal Toggle Button */}
                                <button
                                  onClick={() => onToggleIptal(item.id)}
                                  className={`px-2 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                                    item.isIptal
                                      ? 'bg-rose-200 text-rose-900 border border-rose-400 shadow-2xs'
                                      : 'bg-slate-100 hover:bg-rose-100 text-slate-600 hover:text-rose-800 border border-slate-200 hover:border-rose-300'
                                  }`}
                                  title={item.isIptal ? 'İptal Durumunu Kaldır' : 'İptal Olarak İşaretle (Kırmızı)'}
                                >
                                  <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                  <span>{item.isIptal ? 'İptal' : 'İptal Et'}</span>
                                </button>
                              </div>
                            )}

                            {/* Edit & Delete Action Buttons (Hidden for viewers) */}
                            {!isViewer && (
                              <div className="flex items-center gap-1 ml-1 pl-2 border-l border-slate-200">
                                <button
                                  onClick={() => onEditRecord(item)}
                                  className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                                  title="Düzenle"
                                  aria-label="Düzenle"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>

                                <button
                                  onClick={() => onDeleteRecord(item.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                                  title="Sil"
                                  aria-label="Sil"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="bg-slate-50 border-t border-slate-200 p-3.5 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-600 gap-3">
          <div>
            Gösterilen: <strong className="text-slate-900">{filteredWorkOrders.length}</strong> / Toplam: <strong className="text-slate-900">{workOrders.length}</strong> İş Emri
          </div>
          <div className="flex items-center gap-4 flex-wrap">
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-amber-300 border border-amber-500 inline-block shadow-2xs" />
              <span className="font-semibold text-slate-800">Sarı: Mükerrer İşlem</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-rose-500 border border-rose-700 inline-block shadow-2xs" />
              <span className="font-semibold text-slate-800">Kırmızı: İptal İşlem</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-white border border-slate-300 inline-block shadow-2xs" />
              <span className="font-medium text-slate-700">Beyaz: Geçerli (Çakışma tespit edilenler tiklenmedikçe geçerlidir)</span>
            </span>
          </div>
        </div>

      </div>

    </div>
  );
};
