import React, { useState, useEffect } from 'react';
import { WorkOrder } from '../types';
import { X, Plus, Save, AlertTriangle, XCircle } from 'lucide-react';

interface AddWorkOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (record: WorkOrder) => void;
  editRecord?: WorkOrder | null;
  defaultHakedisNo?: string;
  nextSiraNo?: number;
}

export const AddWorkOrderModal: React.FC<AddWorkOrderModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editRecord,
  defaultHakedisNo = '1',
  nextSiraNo = 1,
}) => {
  const [formData, setFormData] = useState<Partial<WorkOrder>>({
    hakedisNo: defaultHakedisNo,
    siraNo: nextSiraNo,
    isemriNo: '',
    ilce: 'GAZİOSMANPAŞA',
    mahalle: 'SARIGÖL MAH',
    sokak: '',
    binaNo: '',
    kayitTarihi: new Date().toLocaleDateString('tr-TR'),
    cevapTarihi: new Date().toLocaleDateString('tr-TR'),
    cagriTuru: 'Kanal Şebeke Faaliyetleri',
    faaliyetKodu: 'Y12',
    faaliyetAciklamasi: 'BACA ONARIMI YAPILMIŞTIR.',
    onaylayan: 'M2008061 (ÖMER FURUNCU)',
    isMukerrer: false,
    isIptal: false,
  });

  useEffect(() => {
    if (editRecord) {
      setFormData(editRecord);
    } else {
      setFormData({
        hakedisNo: defaultHakedisNo,
        siraNo: nextSiraNo,
        isemriNo: `10033${Math.floor(100000 + Math.random() * 900000)}`,
        ilce: 'GAZİOSMANPAŞA',
        mahalle: 'SARIGÖL MAH',
        sokak: 'GÜZEL SK',
        binaNo: '10',
        kayitTarihi: new Date().toLocaleDateString('tr-TR'),
        cevapTarihi: new Date().toLocaleDateString('tr-TR'),
        cagriTuru: 'Kanal Şebeke Faaliyetleri',
        faaliyetKodu: 'Y12',
        faaliyetAciklamasi: 'BACA ONARIMI YAPILMIŞTIR.',
        onaylayan: 'M2008061 (ÖMER FURUNCU)',
        isMukerrer: false,
        isIptal: false,
      });
    }
  }, [editRecord, defaultHakedisNo, nextSiraNo, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const recordToSave: WorkOrder = {
      id: editRecord?.id || `wo-manual-${Date.now()}`,
      hakedisNo: formData.hakedisNo || '1',
      siraNo: Number(formData.siraNo) || 1,
      isemriNo: formData.isemriNo || `10033${Math.floor(100000 + Math.random() * 900000)}`,
      ilce: formData.ilce || 'GAZİOSMANPAŞA',
      mahalle: formData.mahalle || 'MERKEZ MAH',
      sokak: formData.sokak || 'SOKAK',
      binaNo: (formData.binaNo ?? '').toString().trim(),
      kayitTarihi: formData.kayitTarihi || new Date().toLocaleDateString('tr-TR'),
      cevapTarihi: formData.cevapTarihi || new Date().toLocaleString('tr-TR'),
      cagriTuru: formData.cagriTuru || 'Kanal Şebeke Faaliyetleri',
      faaliyetKodu: formData.faaliyetKodu || 'Y12',
      faaliyetAciklamasi: formData.faaliyetAciklamasi || 'Faaliyet yapıldı',
      onaylayan: formData.onaylayan || 'M2008061 (ÖMER FURUNCU)',
      isMukerrer: Boolean(formData.isMukerrer),
      isIptal: Boolean(formData.isIptal),
      createdAt: editRecord?.createdAt || new Date().toISOString(),
      foto1: formData.foto1 || '',
      foto2: formData.foto2 || '',
      foto3: formData.foto3 || '',
      konum: formData.konum || '',
    };

    onSave(recordToSave);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
        
        {/* Header */}
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-xl">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {editRecord ? 'İş Emri Kaydını Düzenle' : 'Manuel İş Emri Ekle'}
              </h3>
              <p className="text-xs text-slate-500">
                Altyapı iş emri detaylarını girin.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Hakediş No *</label>
              <input
                type="text"
                required
                value={formData.hakedisNo}
                onChange={(e) => setFormData({ ...formData, hakedisNo: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-emerald-800 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Sıra No</label>
              <input
                type="number"
                value={formData.siraNo}
                onChange={(e) => setFormData({ ...formData, siraNo: Number(e.target.value) })}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">İşemri No *</label>
              <input
                type="text"
                required
                value={formData.isemriNo}
                onChange={(e) => setFormData({ ...formData, isemriNo: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">İlçe *</label>
              <input
                type="text"
                required
                value={formData.ilce || 'GAZİOSMANPAŞA'}
                onChange={(e) => setFormData({ ...formData, ilce: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-amber-900 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mahalle *</label>
              <input
                type="text"
                required
                value={formData.mahalle}
                onChange={(e) => setFormData({ ...formData, mahalle: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Sokak / Cadde *</label>
              <input
                type="text"
                required
                value={formData.sokak}
                onChange={(e) => setFormData({ ...formData, sokak: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Bina / Kapı No *</label>
              <input
                type="text"
                required
                value={formData.binaNo}
                onChange={(e) => setFormData({ ...formData, binaNo: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Çağrı Türü</label>
              <input
                type="text"
                value={formData.cagriTuru}
                onChange={(e) => setFormData({ ...formData, cagriTuru: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Faaliyet Kodu</label>
              <input
                type="text"
                value={formData.faaliyetKodu}
                onChange={(e) => setFormData({ ...formData, faaliyetKodu: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Faaliyet Açıklaması</label>
            <input
              type="text"
              value={formData.faaliyetAciklamasi}
              onChange={(e) => setFormData({ ...formData, faaliyetAciklamasi: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Onaylayan Personel</label>
            <input
              type="text"
              value={formData.onaylayan}
              onChange={(e) => setFormData({ ...formData, onaylayan: e.target.value })}
              className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Konum (Harita / GPS Linki)</label>
            <input
              type="text"
              placeholder="https://maps.google.com/?q=..."
              value={formData.konum || ''}
              onChange={(e) => setFormData({ ...formData, konum: e.target.value })}
              className="w-full p-2.5 bg-blue-50/50 border border-blue-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Fotoğraf 1 URL</label>
              <input
                type="text"
                placeholder="https://..."
                value={formData.foto1 || ''}
                onChange={(e) => setFormData({ ...formData, foto1: e.target.value })}
                className="w-full p-2.5 bg-indigo-50/50 border border-indigo-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Fotoğraf 2 URL</label>
              <input
                type="text"
                placeholder="https://..."
                value={formData.foto2 || ''}
                onChange={(e) => setFormData({ ...formData, foto2: e.target.value })}
                className="w-full p-2.5 bg-indigo-50/50 border border-indigo-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Fotoğraf 3 URL</label>
              <input
                type="text"
                placeholder="https://..."
                value={formData.foto3 || ''}
                onChange={(e) => setFormData({ ...formData, foto3: e.target.value })}
                className="w-full p-2.5 bg-indigo-50/50 border border-indigo-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
          </div>

          {/* Mükerrer & İptal Checkboxes */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-6">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-amber-900 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isMukerrer}
                onChange={(e) => setFormData({ ...formData, isMukerrer: e.target.checked })}
                className="w-4 h-4 accent-amber-500 rounded"
              />
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Mükerrer İşlem Olarak Vurgula (Sarı)</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-rose-900 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isIptal}
                onChange={(e) => setFormData({ ...formData, isIptal: e.target.checked })}
                className="w-4 h-4 accent-rose-600 rounded"
              />
              <XCircle className="w-4 h-4 text-rose-600" />
              <span>İptal Edilmiş İşlem (Kırmızı)</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold"
            >
              İptal
            </button>

            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md"
            >
              <Save className="w-4 h-4" />
              <span>Kaydet</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
