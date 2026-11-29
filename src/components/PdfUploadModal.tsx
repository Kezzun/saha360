import React, { useState, useMemo } from 'react';
import { WorkOrder } from '../types';
import { openCompactPopup } from '../utils/popupUtils';
import { cleanDateOnly } from '../utils/duplicateUtils';
import { extractMetersFromText, parseTurkishFloat } from '../utils/numberUtils';
import { 
  Upload, 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Loader2, 
  FileCheck, 
  Layers, 
  AlertTriangle,
  PlusCircle,
  MapPin,
  ExternalLink,
  Tag
} from 'lucide-react';

interface PdfUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingOrders: WorkOrder[];
  onAddWorkOrders: (newOrders: WorkOrder[], hakedisNo: string) => void;
}

export const PdfUploadModal: React.FC<PdfUploadModalProps> = ({
  isOpen,
  onClose,
  existingOrders,
  onAddWorkOrders,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [hakedisNoInput, setHakedisNoInput] = useState<string>('1');

  // Existing Hakedis numbers for quick selection
  const existingHakedisList = useMemo(() => {
    const set = new Set(
      existingOrders
        .map((o) => String(o.hakedisNo || '').trim())
        .filter((h) => h && h !== '0' && h !== 'undefined')
    );
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [existingOrders]);

  const nextHakedisNum = useMemo(() => {
    if (existingHakedisList.length === 0) return '1';
    const nums = existingHakedisList.map((n) => Number(n)).filter((n) => !isNaN(n));
    if (nums.length === 0) return '1';
    return String(Math.max(...nums) + 1);
  }, [existingHakedisList]);
  const [file, setFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState<string>('');
  const [uploadMode, setUploadMode] = useState<'pdf' | 'text'>('pdf');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [parsedResults, setParsedResults] = useState<WorkOrder[] | null>(null);
  const [autoMukerrerCount, setAutoMukerrerCount] = useState<number>(0);

  if (!isOpen) return null;

  const handleCloseModal = () => {
    setStep(1);
    setParsedResults(null);
    setFile(null);
    setPastedText('');
    setErrorMsg('');
    onClose();
  };

  // Handle PDF/File Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setErrorMsg('');
      setParsedResults(null);
    }
  };

  // Convert File to Base64
  const fileToBase64 = (f: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(f);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  // Process File with Gemini AI Endpoint
  const handleStartParsing = async () => {
    if (!hakedisNoInput.trim()) {
      setErrorMsg('Lütfen bu yükleme için bir Hakediş No girin (örn: 1, 2).');
      return;
    }

    if (uploadMode === 'pdf' && !file) {
      setErrorMsg('Lütfen bir PDF veya belge dosyası seçin.');
      return;
    }

    if (uploadMode === 'text' && !pastedText.trim()) {
      setErrorMsg('Lütfen tablo verisini metin olarak yapıştırın.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setParsedResults(null);

    try {
      let payloadFile = '';
      let fileName = 'pasted_table.txt';
      let fileType = 'text/plain';

      if (uploadMode === 'pdf' && file) {
        payloadFile = await fileToBase64(file);
        fileName = file.name;
        fileType = file.type || 'application/pdf';
      } else {
        payloadFile = `data:text/plain;base64,${btoa(unescape(encodeURIComponent(pastedText)))}`;
      }

      const res = await fetch('/api/parse-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileData: payloadFile,
          fileName,
          fileType,
          hakedisNo: hakedisNoInput.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Ayrıştırılma başarısız oldu.');
      }

      const rawItems: any[] = data.data || [];

      if (rawItems.length === 0) {
        throw new Error('Yüklenen belgede ayrıştırılabilecek iş emri kaydı bulunamadı. Lütfen dosyanın okunabilir PDF veya tablo içerdiğinden emin olun.');
      }

      // Existing address and isemri map to auto detect duplicate matching
      const existingAddressMap = new Set(
        existingOrders.map((o) =>
          `${o.mahalle.trim().toUpperCase()}__${o.sokak.trim().toUpperCase()}__${o.binaNo.trim().toUpperCase()}`
        )
      );
      const existingIsemriMap = new Set(
        existingOrders.map((o) => o.isemriNo.trim())
      );

      let dupCount = 0;

      const maxExistingSiraNo = existingOrders.reduce((max, o) => {
        const num = Number(o.siraNo);
        return !isNaN(num) && num > max ? num : max;
      }, 0);

      const formattedOrders: WorkOrder[] = rawItems.map((item, idx) => {
        const mahalle = (item.mahalle || '').toString().trim();
        const sokak = (item.sokak || '').toString().trim();
        const binaNo = (item.binaNo || '').toString().trim();
        const isemriNo = (item.isemriNo || `WO${Date.now()}${idx}`).toString().trim();

        const addrKey = `${mahalle.toUpperCase()}__${sokak.toUpperCase()}__${binaNo.toUpperCase()}`;
        const isDuplicate = existingAddressMap.has(addrKey) || existingIsemriMap.has(isemriNo);

        if (isDuplicate) dupCount++;

        return {
          id: `wo-upload-${Date.now()}-${idx}`,
          hakedisNo: hakedisNoInput.trim(),
          siraNo: maxExistingSiraNo + idx + 1,
          isemriNo: isemriNo || `WO${Date.now()}${idx}`,
          ilce: (item.ilce || 'GAZİOSMANPAŞA').toString().trim(),
          mahalle: mahalle || 'MERKEZ MAH',
          sokak: sokak || 'Sokak Belirtilmedi',
          binaNo: binaNo || '',
          kayitTarihi: cleanDateOnly(item.kayitTarihi) !== '-' ? cleanDateOnly(item.kayitTarihi) : new Date().toLocaleDateString('tr-TR'),
          cevapTarihi: cleanDateOnly(item.cevapTarihi) !== '-' ? cleanDateOnly(item.cevapTarihi) : new Date().toLocaleDateString('tr-TR'),
          cagriTuru: item.cagriTuru || 'Kanal Şebeke Faaliyetleri',
          faaliyetKodu: item.faaliyetKodu || 'Y12',
          faaliyetAciklamasi: item.faaliyetAciklamasi || 'Altyapı çalışması yapılmıştır.',
          onaylayan: item.onaylayan || 'M2008061 (ÖMER FURUNCU)',
          konum: (() => {
            const raw = (
              item.konum || 
              item.location || 
              item.gps || 
              item.koordinat || 
              item.harita || 
              item.maps || 
              ''
            ).toString().trim();
            const lower = raw.toLowerCase();
            if (raw === '-' || lower === 'yok' || lower === 'boş' || raw.length < 4) return '';
            return raw;
          })(),
          foto1: (
            item.foto1 || 
            item.foto_1 || 
            item.fotograf1 || 
            item.fotograf_1 || 
            item.foto || 
            (Array.isArray(item.fotograflar) ? item.fotograflar[0] : '') || 
            ''
          ).toString().trim(),
          foto2: (
            item.foto2 || 
            item.foto_2 || 
            item.fotograf2 || 
            item.fotograf_2 || 
            (Array.isArray(item.fotograflar) ? item.fotograflar[1] : '') || 
            ''
          ).toString().trim(),
          foto3: (
            item.foto3 || 
            item.foto_3 || 
            item.fotograf3 || 
            item.fotograf_3 || 
            (Array.isArray(item.fotograflar) ? item.fotograflar[2] : '') || 
            ''
          ).toString().trim(),
          metre: (() => {
            const text = `${item.cagriTuru || ''} ${item.faaliyetAciklamasi || ''}`;
            const extracted = extractMetersFromText(text);
            const existingMetre = item.metre !== undefined ? parseTurkishFloat(item.metre) : NaN;
            return (existingMetre !== 0 && !isNaN(existingMetre)) ? existingMetre : extracted;
          })(),
          isMukerrer: false, // User will manually mark items as Mukerrer
          isIptal: false,
          createdAt: new Date().toISOString(),
        };
      });

      setAutoMukerrerCount(dupCount);
      setParsedResults(formattedOrders);
    } catch (err: any) {
      setErrorMsg(err.message || 'Dosya işlenirken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  // Confirm and Append to existing data ("yeni yükleme bir önceki yüklemelerin altına eklensin")
  const handleConfirmImport = () => {
    if (parsedResults && parsedResults.length > 0) {
      onAddWorkOrders(parsedResults, hakedisNoInput.trim());
      handleCloseModal();
    }
  };

  const handleGoToUploadStep = () => {
    if (!hakedisNoInput.trim()) {
      setErrorMsg('Lütfen geçerli bir Hakediş Numarası girin.');
      return;
    }
    setErrorMsg('');
    setStep(2);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden my-8">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500 text-slate-950 rounded-xl font-bold">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>İş Emri, PDF & Excel Yükleme</span>
                <span className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full font-semibold">
                  Aşama {step} / 2
                </span>
              </h3>
              <p className="text-xs text-slate-300">
                {step === 1 
                  ? 'İlk olarak yüklenecek iş emirleri için Hakediş Numarasını belirleyin.' 
                  : `Hakediş #${hakedisNoInput} için PDF, Fotoğraf veya Excel tablosu yükleyin.`
                }
              </p>
            </div>
          </div>

          <button
            onClick={handleCloseModal}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          
          {/* STEP 1: Hakediş No Selection Window */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-emerald-950">
                <div className="flex items-center gap-2 text-emerald-900 font-extrabold text-sm mb-2">
                  <Layers className="w-5 h-5 text-emerald-700" />
                  <span>1. Aşama: Hakediş Numarası Belirleyin</span>
                </div>
                <p className="text-xs text-slate-600 mb-4 leading-relaxed">
                  PDF belgesinden çıkarılacak tüm iş emirleri seçtiğiniz bu Hakediş Numarası ile etiketlenecek ve gruplandırılacaktır.
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                      Hakediş Numarası Girin Veya Seçin *
                    </label>
                    
                    <div className="relative">
                      <Layers className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600" />
                      <input
                        type="text"
                        value={hakedisNoInput}
                        onChange={(e) => setHakedisNoInput(e.target.value)}
                        placeholder="Örn: 1, 2, 3..."
                        className="w-full pl-11 pr-4 py-3 bg-white border border-slate-300 rounded-xl text-base font-extrabold text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
                        autoFocus
                      />
                    </div>
                  </div>

                  {/* Quick Select Buttons */}
                  <div>
                    <div className="text-[11px] font-bold text-slate-500 uppercase mb-2 flex items-center gap-1">
                      <Tag className="w-3 h-3 text-emerald-600" />
                      <span>Hızlı Hakediş Seçimi / Önerilenler:</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setHakedisNoInput(nextHakedisNum)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                          hakedisNoInput === nextHakedisNum
                            ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                            : 'bg-white hover:bg-emerald-100 text-emerald-900 border-emerald-300'
                        }`}
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Yeni Hakediş #{nextHakedisNum}</span>
                      </button>

                      {existingHakedisList.map((hNo) => (
                        <button
                          key={hNo}
                          type="button"
                          onClick={() => setHakedisNoInput(hNo)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                            hakedisNoInput === hNo
                              ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                              : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          Hakediş #{hNo}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>
              </div>

              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all"
                >
                  Vazgeç
                </button>

                <button
                  type="button"
                  onClick={handleGoToUploadStep}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-md transition-all flex items-center gap-2"
                >
                  <span>Hakediş #{hakedisNoInput} İle PDF Yüklemeye Geç</span>
                  <Sparkles className="w-4 h-4 text-emerald-200" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Data & File Upload Window */}
          {step === 2 && (
            <div className="space-y-5">
              
              {/* Selected Hakedis Banner */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-600"></div>
                  <span className="text-xs font-semibold text-slate-700">Seçili Dönem:</span>
                  <span className="text-sm font-extrabold text-emerald-950 bg-emerald-200/80 border border-emerald-300 px-2.5 py-0.5 rounded-lg">
                    Hakediş #{hakedisNoInput}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setParsedResults(null);
                  }}
                  className="text-xs font-bold text-emerald-800 hover:text-emerald-950 underline flex items-center gap-1"
                >
                  <span>Hakediş No Değiştir</span>
                </button>
              </div>

              {/* Mode Selector */}
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <button
                  onClick={() => setUploadMode('pdf')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
                    uploadMode === 'pdf'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 bg-slate-100'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>PDF / Fotoğraf Yükle</span>
                </button>

                <button
                  onClick={() => setUploadMode('text')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
                    uploadMode === 'text'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 bg-slate-100'
                  }`}
                >
                  <FileCheck className="w-4 h-4" />
                  <span>Excel / Tablo Yapıştır</span>
                </button>
              </div>

              {/* PDF Dropzone */}
              {uploadMode === 'pdf' ? (
                <div className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-8 text-center bg-slate-50/50 transition-all">
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.txt,.csv"
                    onChange={handleFileChange}
                    className="hidden"
                    id="pdf-file-input"
                  />
                  <label htmlFor="pdf-file-input" className="cursor-pointer flex flex-col items-center justify-center">
                    <div className="p-3 bg-emerald-100 text-emerald-700 rounded-full mb-3">
                      <Upload className="w-8 h-8" />
                    </div>
                    <span className="text-sm font-bold text-slate-900 mb-1">
                      {file ? file.name : 'PDF veya Belge Seçin'}
                    </span>
                    <span className="text-xs text-slate-500">
                      {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB - Hazır` : 'Dosyanızı buraya sürükleyin veya tıklayarak seçin'}
                    </span>
                  </label>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Excel veya PDF'den kopyaladığınız tablo metnini buraya yapıştırın:
                  </label>
                  <textarea
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder="Excel'den kopyaladığınız verileri buraya yapıştırın (Örn: Faaliyet Adı...  12.5... vs)"
                    rows={6}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              )}

              {/* Error Message */}
              {errorMsg && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Parse Action Button */}
              {!parsedResults && (
                <button
                  onClick={handleStartParsing}
                  disabled={loading}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Gemini AI Belgeyi Yapay Zeka ile Yapılandırıyor...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-emerald-100" />
                      <span>Yapay Zeka Yapılandırmayı Başlat ve Ayrıştır</span>
                    </>
                  )}
                </button>
              )}

              {/* Parsed Results Preview */}
              {parsedResults && (
                <div className="space-y-4 bg-slate-50 border border-emerald-300 rounded-2xl p-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      <span>{parsedResults.length} Adet İş Emri Başarıyla Ayrıştırıldı!</span>
                    </div>
                    <span className="text-xs bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
                      Hakediş No: {hakedisNoInput}
                    </span>
                  </div>

                  {/* Auto Duplicate Detection Alert */}
                  {autoMukerrerCount > 0 && (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        Önceki yüklemelerdeki aynı kayıtlarla eşleşen <strong>{autoMukerrerCount} adet mükerrer kayıt</strong> tespit edildi ve otomatik olarak <strong className="text-amber-900">SARI (Mükerrer)</strong> olarak vurgulandı.
                      </span>
                    </div>
                  )}

                  {/* Preview Table snippet */}
                  <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-slate-100 text-slate-600 text-[10px] uppercase font-semibold">
                        <tr>
                          <th className="p-2">Sıra</th>
                          <th className="p-2">İşemri No</th>
                          <th className="p-2">Mahalle</th>
                          <th className="p-2">Sokak</th>
                          <th className="p-2">Bina</th>
                          <th className="p-2">Konum</th>
                          <th className="p-2">Fotoğraflar</th>
                          <th className="p-2">Açıklama</th>
                          <th className="p-2">Metre</th>
                          <th className="p-2 text-center">Durum</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 font-mono">
                        {parsedResults.map((wo) => {
                          const photos = [
                            { label: 'Foto 1', url: wo.foto1 },
                            { label: 'Foto 2', url: wo.foto2 },
                            { label: 'Foto 3', url: wo.foto3 },
                          ].filter(f => Boolean(f.url));

                          return (
                            <tr key={wo.id} className={wo.isMukerrer ? 'bg-amber-100 text-amber-950 font-bold' : 'text-slate-800'}>
                              <td className="p-2">{wo.siraNo}</td>
                              <td className="p-2 font-bold">{wo.isemriNo}</td>
                              <td className="p-2">{wo.mahalle}</td>
                              <td className="p-2">{wo.sokak}</td>
                              <td className="p-2">
                                {(!wo.binaNo || !wo.binaNo.trim()) ? (
                                  <span className="px-1.5 py-0.5 bg-rose-600 text-white rounded text-[10px] font-extrabold animate-pulse">
                                    BOŞ
                                  </span>
                                ) : (
                                  wo.binaNo
                                )}
                              </td>
                              <td className="p-2">
                                {wo.konum ? (
                                  <a
                                    href={wo.konum.startsWith('http') ? wo.konum : `https://maps.google.com/?q=${encodeURIComponent(wo.konum)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-800 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded hover:underline cursor-pointer"
                                    onClick={(e) => openCompactPopup(wo.konum!, e)}
                                    title="Ortalanmış Pencerede Konumu Aç"
                                  >
                                    <MapPin className="w-3 h-3 text-blue-600" />
                                    <span>Konum</span>
                                  </a>
                                ) : (
                                  <span className="text-slate-400 text-[10px]">-</span>
                                )}
                              </td>
                              <td className="p-2">
                                {photos.length > 0 ? (
                                  <div className="flex items-center gap-1">
                                    {photos.map((f, i) => (
                                      <a
                                        key={i}
                                        href={f.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded text-[10px] font-bold hover:bg-indigo-100 hover:underline cursor-pointer"
                                        onClick={(e) => openCompactPopup(f.url, e)}
                                        title="Ortalanmış Pencerede Fotoğrafı Aç"
                                      >
                                        <span>{f.label}</span>
                                        <ExternalLink className="w-2.5 h-2.5" />
                                      </a>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-slate-400 text-[10px]">-</span>
                                )}
                              </td>
                              <td className="p-2 font-sans truncate max-w-[120px]">{wo.faaliyetAciklamasi}</td>
                              <td className="p-2 text-center">
                                {wo.isMukerrer ? (
                                  <span className="text-[9px] bg-amber-400 text-slate-950 border border-amber-500 px-1.5 py-0.5 rounded font-bold">MÜKERRER</span>
                                ) : (
                                  <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-semibold">YENİ</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Confirm Append Action */}
                  <div className="flex items-center justify-between pt-2">
                    <button
                      onClick={() => setParsedResults(null)}
                      className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Tekrar Tara
                    </button>

                    <button
                      onClick={handleConfirmImport}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md transition-all"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Listeye Ekle ({parsedResults.length} Kayıt)</span>
                    </button>
                  </div>

                </div>
              )}

            </div>
          )}

        </div>

      </div>
    </div>
  );
};
