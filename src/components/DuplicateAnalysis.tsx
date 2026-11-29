import React, { useMemo, useState, useEffect } from 'react';
import { useFirestoreSync } from '../lib/useFirestoreSync';
import { useAuth } from '../context/AuthContext';
import { Upload, Download, ListFilter, } from 'lucide-react';
import { WorkOrder, DuplicateGroup } from '../types';
import { areDatesWithin30Days, normalizeTurkish } from '../utils/duplicateUtils';
import { openCompactPopup } from '../utils/popupUtils';
import { 
  AlertTriangle, 
  MapPin, 
  CheckCircle2, 
  CopyX, 
  Search,
  Layers,
  Sparkles,
  ExternalLink,
  Image as ImageIcon,
  Edit3,
  X
} from 'lucide-react';

interface DuplicateAnalysisProps {
  onOpenUpload: () => void;
  onExportExcel: () => void;
  workOrders: WorkOrder[];
  onToggleMukerrer: (id: string) => void;
  onToggleIptal: (id: string) => void;
  onOpenPhotoModal: (photos: string[], title: string) => void;
  onEditRecord: (record: WorkOrder) => void;
}

export const DuplicateAnalysis: React.FC<DuplicateAnalysisProps> = ({

  onOpenUpload,
  onExportExcel,
  workOrders,
  onToggleMukerrer,
  onToggleIptal,
  onOpenPhotoModal,
  onEditRecord,
}) => {
  const { user } = useAuth();
  const isViewer = user?.role === 'viewer';
  const [dupMode, setDupMode] = useState<'all' | 'isemri' | 'address'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [checkedGroupKeysArray, setCheckedGroupKeysArray] = useFirestoreSync<string[]>('app_state/checked_groups', []);
  const checkedGroupKeys = new Set(checkedGroupKeysArray);

  
  const toggleCheckGroup = (groupKey: string) => {
    setCheckedGroupKeysArray((prevArray) => {
      const next = new Set(prevArray);
      if (next.has(groupKey)) {
        next.delete(groupKey);
      } else {
        next.add(groupKey);
      }
      return Array.from(next);
    });
  };

  // Calculate duplicate groups for both İş Emri No and Address (with <30 days date rule for address)
  const duplicateGroups = useMemo<DuplicateGroup[]>(() => {
    const groups: DuplicateGroup[] = [];

    // 1. Group by İş Emri Numarası (Always duplicate regardless of dates)
    const isemriMap = new Map<string, WorkOrder[]>();
    workOrders.forEach((item) => {
      const key = item.isemriNo ? item.isemriNo.trim() : '';
      if (key) {
        if (!isemriMap.has(key)) isemriMap.set(key, []);
        isemriMap.get(key)!.push(item);
      }
    });

    const matchedIsemriKeys = new Set<string>();
    isemriMap.forEach((items, isemriNo) => {
      if (items.length > 1) {
        matchedIsemriKeys.add(isemriNo);
        const hakedisSet = new Set(items.map((i) => String(i.hakedisNo)));

        groups.push({
          groupKey: `isemri__${isemriNo}`,
          duplicateType: 'isemri',
          title: `İş Emri No: ${isemriNo}`,
          isemriNo,
          mahalle: items[0].mahalle,
          sokak: items[0].sokak,
          binaNo: items[0].binaNo,
          items,
          hasMultipleHakedis: hakedisSet.size > 1,
        });
      }
    });

    // 2. Group by Address (Mahalle + Sokak + BinaNo) IF date difference < 30 days
    const addressMap = new Map<string, WorkOrder[]>();
    workOrders.forEach((item) => {
      const mahalle = item.mahalle ? item.mahalle.trim().toUpperCase() : '';
      const sokak = item.sokak ? item.sokak.trim().toUpperCase() : '';
      const binaNo = item.binaNo ? item.binaNo.trim().toUpperCase() : '';

      if (mahalle && sokak && binaNo) {
        const key = `${mahalle}__${sokak}__${binaNo}`;
        if (!addressMap.has(key)) addressMap.set(key, []);
        addressMap.get(key)!.push(item);
      }
    });

    addressMap.forEach((items, key) => {
      if (items.length > 1) {
        // Filter items to those that have at least 1 other item at the same address within < 30 days
        const itemsWithCloseDates = items.filter((a) =>
          items.some(
            (b) => a.id !== b.id && areDatesWithin30Days(a.kayitTarihi || a.cevapTarihi, b.kayitTarihi || b.cevapTarihi)
          )
        );

        if (itemsWithCloseDates.length > 1) {
          const [mahalle, sokak, binaNo] = key.split('__');
          const hakedisSet = new Set(itemsWithCloseDates.map((i) => String(i.hakedisNo)));
          const isAlreadyIsemriGroup = itemsWithCloseDates.every((item) => matchedIsemriKeys.has(item.isemriNo.trim()));

          groups.push({
            groupKey: `addr__${key}`,
            duplicateType: isAlreadyIsemriGroup ? 'both' : 'address',
            title: `${mahalle} / ${sokak} No: ${binaNo}`,
            mahalle,
            sokak,
            binaNo,
            items: itemsWithCloseDates,
            hasMultipleHakedis: hakedisSet.size > 1,
          });
        }
      }
    });

    // Deduplicate duplicate groups if exact same items exist in both
    const uniqueGroups: DuplicateGroup[] = [];
    const seenGroupKeys = new Set<string>();

    groups.forEach((g) => {
      if (!seenGroupKeys.has(g.groupKey)) {
        seenGroupKeys.add(g.groupKey);
        uniqueGroups.push(g);
      }
    });

    return uniqueGroups.sort((a, b) => b.items.length - a.items.length);
  }, [workOrders]);

  // Filtered duplicate groups based on mode and search query
  const filteredGroups = useMemo(() => {
    const list = duplicateGroups.filter((group) => {
      if (dupMode === 'isemri' && group.duplicateType === 'address') return false;
      if (dupMode === 'address' && group.duplicateType === 'isemri') return false;

      if (searchQuery.trim()) {
        const qNorm = normalizeTurkish(searchQuery);
        const textNorm = normalizeTurkish(`${group.title} ${group.mahalle || ''} ${group.sokak || ''} ${group.binaNo || ''} ${group.isemriNo || ''}`);
        return textNorm.includes(qNorm);
      }

      return true;
    });

    // Groups that are checked sink to the bottom
    return list.sort((a, b) => {
      const aChecked = checkedGroupKeys.has(a.groupKey);
      const bChecked = checkedGroupKeys.has(b.groupKey);
      if (aChecked !== bChecked) {
        return aChecked ? 1 : -1;
      }
      return 0;
    });
  }, [duplicateGroups, dupMode, searchQuery, checkedGroupKeys]);

  // Metrics
  const totalCount = workOrders.length;
  const mukerrerCount = workOrders.filter((wo) => wo.isMukerrer).length;
  const iptalCount = workOrders.filter((wo) => wo.isIptal).length;

  const isemriDupCount = duplicateGroups.filter((g) => g.duplicateType === 'isemri' || g.duplicateType === 'both').length;
  const addressDupCount = duplicateGroups.filter((g) => g.duplicateType === 'address' || g.duplicateType === 'both').length;

  // Bulk mark all items in a group as Mükerrer
  const handleMarkGroupMukerrer = (group: DuplicateGroup) => {
    if (isViewer) return;
    group.items.forEach((item) => {
      if (!item.isMukerrer) {
        onToggleMukerrer(item.id);
      }
    });
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Info */}
      <div className="bg-white border border-amber-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          
          <div className="flex items-start gap-4">
            <div className="p-3 bg-amber-100 border border-amber-300 rounded-xl text-amber-800">
              <CopyX className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">
                  Mükerrer Kayıt Analiz Sayfası
                </h2>
                <span className="bg-amber-100 text-amber-900 border border-amber-300 text-xs px-2.5 py-0.5 rounded-full font-semibold">
                  İş Emri No & Adres Çakışmaları
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-2xl">
                Sistem tüm iş emirlerini otomatik tarayarak hem <strong>İş Emri Numarasına</strong> hem de <strong>Mahalle, Sokak ve Bina Numarasına</strong> göre mükerrer çakışan kayıtları güvenle gruplar. Kayıtlarınız silinmez, tarama sonucu çakışan işler ayrı ayrı listelenir.
              </p>
            </div>
          </div>

          {/* Metrics Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="text-center px-2 border-r border-slate-200">
              <div className="text-[10px] text-slate-500 font-semibold uppercase">Toplam Mükerrer</div>
              <div className="text-lg font-bold text-amber-800">{duplicateGroups.length} Grup</div>
            </div>

            <div className="text-center px-2 border-r border-slate-200">
              <div className="text-[10px] text-indigo-700 font-semibold uppercase">İş Emri No Çakışması</div>
              <div className="text-lg font-bold text-indigo-900">{isemriDupCount} Adet</div>
            </div>

            <div className="text-center px-2 border-r border-slate-200">
              <div className="text-[10px] text-emerald-700 font-semibold uppercase">Adres Çakışması</div>
              <div className="text-lg font-bold text-emerald-900">{addressDupCount} Adres</div>
            </div>

            <div className="text-center px-2">
              <div className="text-[10px] text-teal-700 font-semibold uppercase">Kontrol Edilen</div>
              <div className="text-lg font-bold text-teal-900">{checkedGroupKeys.size} Grup</div>
            </div>
          </div>

        </div>

        {/* Filter Controls */}
        <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="İş emri no, mahalle, sokak veya kapı no ile mükerrer ara..."
              className="w-full pl-9 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-full transition-colors"
                title="Aramayı Temizle"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Type Filter Tabs */}
          <div className="flex items-center bg-slate-100 border border-slate-200 rounded-xl p-1 text-xs">
            <button
              onClick={() => setDupMode('all')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                dupMode === 'all'
                  ? 'bg-amber-400 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tüm Mükerrerler ({duplicateGroups.length})
            </button>

            <button
              onClick={() => setDupMode('isemri')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                dupMode === 'isemri'
                  ? 'bg-indigo-600 text-white font-bold shadow-sm'
                  : 'text-slate-600 hover:text-indigo-800'
              }`}
            >
              İş Emri No Çakışmaları ({isemriDupCount})
            </button>

            <button
              onClick={() => setDupMode('address')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                dupMode === 'address'
                  ? 'bg-emerald-600 text-white shadow-sm font-bold'
                  : 'text-slate-600 hover:text-emerald-900'
              }`}
            >
              Adres Çakışmaları ({addressDupCount})
            </button>
          </div>

        </div>

      </div>

      {/* Duplicate Cards Grid */}
      {filteredGroups.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-900">Mükerrer Kayıt Bulunmuyor</h3>
          <p className="text-xs text-slate-500 mt-1">
            Seçilen filtrelere uygun çakışan mükerrer kayıt bulunamadı.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredGroups.map((group, idx) => {
            const isGroupChecked = checkedGroupKeys.has(group.groupKey);
            const hakedissInGroup = Array.from(new Set(group.items.map((i) => String(i.hakedisNo))));

            return (
              <div 
                key={group.groupKey}
                className={`bg-white border rounded-2xl overflow-hidden shadow-sm transition-all ${
                  isGroupChecked
                    ? 'border-emerald-300 bg-emerald-50/20'
                    : 'border-amber-300 hover:shadow-md'
                }`}
              >
                
                {/* Group Header */}
                <div className={`px-5 py-3.5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isGroupChecked
                    ? 'bg-emerald-100/90 border-emerald-200'
                    : 'bg-amber-50/80 border-amber-200'
                }`}>
                  
                  <div className="flex items-center gap-3">
                    <div className={`w-7 h-7 rounded-lg font-mono font-bold text-xs flex items-center justify-center border ${
                      isGroupChecked
                        ? 'bg-emerald-200 text-emerald-950 border-emerald-300'
                        : 'bg-amber-200 text-amber-900 border-amber-300'
                    }`}>
                      #{idx + 1}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        {isGroupChecked && (
                          <span className="bg-emerald-600 text-white border border-emerald-700 text-xs px-2.5 py-0.5 rounded-md font-extrabold flex items-center gap-1 shadow-2xs">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            KONTROL EDİLDİ
                          </span>
                        )}

                        {group.duplicateType === 'isemri' ? (
                          <span className="bg-indigo-100 text-indigo-900 border border-indigo-300 text-xs px-2.5 py-0.5 rounded-md font-extrabold flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                            Aynı İş Emri Numarası
                          </span>
                        ) : group.duplicateType === 'address' ? (
                          <span className="bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs px-2.5 py-0.5 rounded-md font-extrabold flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                            Aynı Adres (Mahalle / Sokak / Kapı No)
                          </span>
                        ) : (
                          <span className="bg-purple-100 text-purple-900 border border-purple-300 text-xs px-2.5 py-0.5 rounded-md font-extrabold flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-purple-600"></span>
                            Hem İş Emri No Hem Adres Aynı
                          </span>
                        )}

                        <h3 className="text-sm font-bold text-slate-900 tracking-wide">
                          {group.title}
                        </h3>
                      </div>

                      <p className="text-xs text-slate-600 mt-0.5">
                        Bu grupta toplam <span className="text-amber-900 font-bold">{group.items.length} adet</span> çakışan iş kaydı var. (Hakedişler: {hakedissInGroup.join(', ')})
                      </p>
                    </div>
                  </div>

                  {/* Group Action Buttons */}
                  <div className="flex items-center gap-2">
                    {!isViewer && (
                      <>
                        <button
                          onClick={() => toggleCheckGroup(group.groupKey)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-xs active:scale-95 ${
                            isGroupChecked
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-700'
                              : 'bg-white hover:bg-emerald-50 text-slate-800 hover:text-emerald-900 border border-slate-300 hover:border-emerald-300'
                          }`}
                          title={isGroupChecked ? "Grup kontrol edildi (Geri almak için tekrar tıklayın)" : "Bu grubu kontrol edildi olarak işaretle (Grubun tamamı en alta taşınır)"}
                        >
                          <CheckCircle2 className={`w-3.5 h-3.5 ${isGroupChecked ? 'text-white' : 'text-emerald-600'}`} />
                          <span>{isGroupChecked ? 'Kontrol Edildi' : 'Kontrol Et'}</span>
                        </button>

                        <button
                          onClick={() => handleMarkGroupMukerrer(group)}
                          className="px-3 py-1.5 bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm active:scale-95"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Tümünü Mükerrer İşaretle
                        </button>
                      </>
                    )}
                  </div>

                </div>

                {/* Conflicting Work Orders Cards inside Group */}
                <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-3 bg-slate-50/50">
                  {group.items.map((wo) => (
                    <div 
                      key={wo.id}
                      className={`p-4 rounded-xl border transition-all shadow-sm ${
                        wo.isIptal
                          ? 'bg-rose-100/90 border-rose-300 text-rose-950'
                          : wo.isMukerrer
                          ? 'bg-amber-100 border-amber-300 text-amber-950'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 pb-2.5 mb-2.5">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-purple-100 text-purple-900 font-mono font-bold text-xs rounded border border-purple-200">
                              Hakediş No: {wo.hakedisNo}
                            </span>
                            <span className="font-mono text-xs font-bold text-slate-900">
                              İş Emri: {wo.isemriNo}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-1">
                            {wo.mahalle} - {wo.sokak} No:{wo.binaNo}
                          </div>
                        </div>

                        {/* Status Badges */}
                        <div className="flex items-center gap-1 shrink-0">
                          {wo.isMukerrer && (
                            <span className="bg-amber-400 text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">
                              MÜKERRER
                            </span>
                          )}
                          {wo.isIptal && (
                            <span className="bg-rose-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">
                              İPTAL
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Details */}
                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Çağrı / Faaliyet:</span>
                          <span className="font-semibold text-slate-800">{wo.cagriTuru} ({wo.faaliyetKodu})</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Açıklama:</span>
                          <span className="font-bold text-slate-900">{wo.faaliyetAciklamasi}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Tarih / Onaylayan:</span>
                          <span className="text-slate-700 font-medium">
                            {wo.kayitTarihi} - {' '}
                            {wo.onaylayan && wo.onaylayan.trim() ? (
                              <span>{wo.onaylayan}</span>
                            ) : (
                              <span className="text-rose-700 font-extrabold bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200 text-[10px]">
                                ⚠️ ONAYLAYAN BOŞ
                              </span>
                            )}
                          </span>
                        </div>

                        {/* Konum & Fotoğraflar */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          {wo.konum ? (
                            <a
                              href={wo.konum.startsWith('http') ? wo.konum : `https://maps.google.com/?q=${encodeURIComponent(wo.konum)}`}
                              onClick={(e) => openCompactPopup(wo.konum, e)}
                              className="p-1.5 bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 rounded transition-colors inline-flex items-center justify-center cursor-pointer"
                              title={`Harita Konumunu Aç: ${wo.konum}`}
                            >
                              <MapPin className="w-3.5 h-3.5 text-blue-600" />
                            </a>
                          ) : (
                            <span className="text-[10px] text-slate-400 italic">Konum Yok</span>
                          )}

                          <div className="flex items-center gap-1">
                            {[wo.foto1, wo.foto2, wo.foto3].filter(Boolean).map((fUrl, fIdx) => (
                              <a
                                key={fIdx}
                                href={fUrl}
                                onClick={(e) => openCompactPopup(fUrl, e)}
                                className="p-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded hover:bg-indigo-100 transition-colors inline-flex items-center justify-center cursor-pointer"
                                title={`Fotoğraf ${fIdx + 1}'i Gör`}
                              >
                                <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                              </a>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Interactive Mükerrer Toggle & Düzenle Button */}
                      {!isViewer && (
                        <div className="mt-3 pt-2.5 border-t border-slate-200/80 flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 text-xs cursor-pointer text-amber-950 font-extrabold hover:text-amber-800 transition-colors">
                            <input
                              type="checkbox"
                              checked={wo.isMukerrer}
                              onChange={() => onToggleMukerrer(wo.id)}
                              disabled={isViewer}
                              className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                            />
                            <span>Mükerrer Olarak İşaretle</span>
                          </label>

                          {onEditRecord && (
                            <button
                              onClick={() => onEditRecord(wo)}
                              className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                              title="Düzenle"
                              aria-label="Düzenle"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}

                    </div>
                  ))}
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
