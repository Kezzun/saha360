import React, { useState, useEffect, useMemo } from 'react';
import { useFirestoreSync } from '../lib/useFirestoreSync';
import { useAuth } from '../context/AuthContext';
import { Save, Copy } from 'lucide-react';
import { PozRow, INITIAL_POZ_DATA } from '../data/initialPozData';
import { parseTurkishFloat, formatTurkishCurrencyInput } from '../utils/numberUtils';

interface BilgilerData {
  isBaslangicTarihi: string;
  hakedisTarihi: string;
  isinBitisTarihi: string;
  sozlesmeBedeli: string;
  fiyatFarkiEndeksi: string;
  gunlukKullanilanBedel: string;
  isKesfi?: string;
  ihaleSuresiGun: string;
  gerceklesenKirim: string;
  teklifKirim: string;
  calisilanGun: string;
  fiyatFarkiKatsayisi: string;
  hakedisNo: string;
  ilce1?: string;
  ilce2?: string;
  ilce3?: string;
  herHakedisteGirilecekBaslik?: string;
  sadece1KereGirilecekBaslik?: string;
  veriGirilmeyecekBaslik?: string;
  labelHakedisTarihi?: string;
  labelFiyatFarkiEndeksi?: string;
  labelCalisilacakIlceler?: string;
  labelIsBaslangicTarihi?: string;
  labelIhaleSuresiGun?: string;
  labelTeklifKirim?: string;
  labelFiyatFarkiKatsayisi?: string;
  labelHakedisNo?: string;
  labelIsinBitisTarihi?: string;
  labelSozlesmeBedeli?: string;
  labelGunlukKullanilanBedel?: string;
  labelGerceklesenKirim?: string;
  labelCalisilanGun?: string;
}

interface PozInfo {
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

const parseDateStr = (str: string): Date | null => {
  if (!str) return null;
  const trimmed = str.trim();
  if (trimmed.includes('-')) {
    const parts = trimmed.split('-');
    if (parts.length === 3) {
      const y = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      if (!isNaN(y) && !isNaN(m) && !isNaN(d) && y > 1900) return new Date(y, m, d);
    }
  } else if (trimmed.includes('.')) {
    const parts = trimmed.split('.');
    if (parts.length === 3) {
      const d = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10) - 1;
      const y = parseInt(parts[2], 10);
      if (!isNaN(y) && !isNaN(m) && !isNaN(d) && y > 1900) return new Date(y, m, d);
    }
  }
  return null;
};

const formatDateToIso = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

interface InputRowProps {
  label: string;
  name: keyof BilgilerData;
  type?: string;
  bgClass?: string;
  isCurrency?: boolean;
  labelKey?: keyof BilgilerData;
  data: Partial<BilgilerData>;
  handleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isViewer: boolean;
}

const InputRow = ({ label, name, type = 'text', bgClass = 'bg-white', isCurrency = false, labelKey, data, handleChange, isViewer }: InputRowProps) => {
  let rawVal = data[name] ?? '';
  if (type === 'date' && rawVal && typeof rawVal === 'string' && rawVal.includes('.')) {
    const parsed = parseDateStr(rawVal);
    if (parsed) rawVal = formatDateToIso(parsed);
  }

  const displayLabel = labelKey && data[labelKey] !== undefined ? (data[labelKey] as string) : label;

  return (
    <div className="flex flex-col">
      {labelKey ? (
        <input
          type="text"
          name={labelKey}
          value={displayLabel}
          onChange={handleChange}
          disabled={isViewer}
          placeholder={label}
          className={`w-full text-[10px] sm:text-xs font-bold text-center border border-slate-300 py-1 ${bgClass} text-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-500 placeholder-slate-500/50`}
        />
      ) : (
        <label className={`text-[10px] sm:text-xs font-bold text-center border border-slate-300 py-1 ${bgClass} text-slate-800`}>{displayLabel}</label>
      )}
      <div className="relative flex items-center justify-center">
        {isCurrency && (
          <span className="absolute left-2 text-xs font-bold text-slate-500 pointer-events-none select-none">₺</span>
        )}
        <input
          type={type}
          name={name}
          value={rawVal}
          onChange={handleChange}
          disabled={isViewer}
          className={`${isViewer ? 'bg-slate-50 opacity-80 cursor-not-allowed' : ''} w-full border border-t-0 border-slate-300 text-center ${type === 'date' ? 'text-center justify-center [&::-webkit-date-and-time-value]:text-center px-1' : ''} ${isCurrency ? 'pl-5 pr-1' : ''} py-1 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500`}
        />
      </div>
    </div>
  );
};

export const Bilgiler: React.FC = () => {
  const { user } = useAuth();
  const isViewer = user?.role === 'viewer';
  const [data, setData] = useFirestoreSync<BilgilerData>('app_state/bilgiler_data', {
    isBaslangicTarihi: '21.05.2024',
    hakedisTarihi: '31.10.2024',
    isinBitisTarihi: '06.07.2025',
    sozlesmeBedeli: '675.000.000,00',
    fiyatFarkiEndeksi: '1,15',
    gunlukKullanilanBedel: '1.200.000,00',
    isKesfi: '675.000.000',
    hakedisNo: '4',
    ihaleSuresiGun: '400',
    gerceklesenKirim: '0',
    teklifKirim: '0',
    calisilanGun: '0',
    fiyatFarkiKatsayisi: '1'
  });

  const [pozList, setPozList] = useFirestoreSync<PozInfo[]>('app_state/bilgiler_poz_list', [
      { id: '1', pozNo: 'A.01', pozAciklama: 'Ø300mm MBB Döşenmesi İşçiliği', toplamKesif: '17.000', arnavutkoy: '10.000', sultangazi: '4.000', gaziosmanpasa: '3.000', yukleniciFiyati: '315', iskiFiyati: '0' },
      { id: '2', pozNo: 'A.02', pozAciklama: 'Ø400mm MBB Döşenmesi İşçiliği', toplamKesif: '1.050', arnavutkoy: '500', sultangazi: '350', gaziosmanpasa: '200', yukleniciFiyati: '440', iskiFiyati: '0' },
      { id: '3', pozNo: 'A.03', pozAciklama: 'Ø500mm MBB Döşenmesi İşçiliği', toplamKesif: '400', arnavutkoy: '200', sultangazi: '100', gaziosmanpasa: '100', yukleniciFiyati: '580', iskiFiyati: '0' },
    ]);

  const [mutfakPozList] = useFirestoreSync<PozRow[]>('app_state/poz_icmal_data', INITIAL_POZ_DATA);
  const [gorevlendirmePozList] = useFirestoreSync<PozRow[]>('app_state/gorevlendirme_data', INITIAL_POZ_DATA);

  // Determine highest hakedis number in Mutfak (poz_icmal_data) that has non-zero total
  const maxMutfakHakedis = useMemo(() => {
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

  useEffect(() => {
    if (data && String(maxMutfakHakedis) !== String(data.hakedisNo)) {
      setData(prev => ({ ...prev, hakedisNo: String(maxMutfakHakedis) }));
    }
  }, [maxMutfakHakedis, data?.hakedisNo, setData]);

  const totalYukleniciFiyatlari = useMemo(() => {
    if (!pozList || pozList.length === 0) return 0;
    return pozList.reduce((acc, curr) => {
      const topKesif = parseTurkishFloat(curr.toplamKesif);
      const arn = parseTurkishFloat(curr.arnavutkoy);
      const sul = parseTurkishFloat(curr.sultangazi);
      const gaz = parseTurkishFloat(curr.gaziosmanpasa);
      const distSum = arn + sul + gaz;
      const kesif = topKesif > 0 ? topKesif : distSum;
      const yFiyat = parseTurkishFloat(curr.yukleniciFiyati);
      return acc + (kesif * yFiyat);
    }, 0);
  }, [pozList]);

  useEffect(() => {
    if (totalYukleniciFiyatlari > 0) {
      const formattedStr = totalYukleniciFiyatlari.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      setData(prev => {
        if (!prev) return prev;
        if (prev.sozlesmeBedeli === formattedStr) return prev;
        return {
          ...prev,
          sozlesmeBedeli: formattedStr
        };
      });
    }
  }, [totalYukleniciFiyatlari]);

  useEffect(() => {
    if (!data) return;
    const startDate = parseDateStr(data.isBaslangicTarihi);
    const hakedisDate = parseDateStr(data.hakedisTarihi);
    if (startDate && hakedisDate) {
      const diffTime = hakedisDate.getTime() - startDate.getTime();
      const rawDiff = Math.round(diffTime / (1000 * 60 * 60 * 24));
      const diffDays = rawDiff >= 0 ? rawDiff + 1 : 0;
      const diffDaysStr = String(diffDays);
      if (data.calisilanGun !== diffDaysStr) {
        setData(prev => ({ ...prev, calisilanGun: diffDaysStr }));
      }
    } else {
      if (data.calisilanGun !== '0') {
        setData(prev => ({ ...prev, calisilanGun: '0' }));
      }
    }
  }, [data?.isBaslangicTarihi, data?.hakedisTarihi, data?.calisilanGun, setData]);

  // Sube Ilerlemesi GENEL "Yapilan Para" calculation
  const subeIlerlemeGenelDoneMoney = useMemo(() => {
    if (!pozList || pozList.length === 0) return 0;
    const currentHNo = Number(data?.hakedisNo) || maxMutfakHakedis || 1;
    let sum = 0;

    pozList.forEach((bilgi, index) => {
      const fiyat = parseTurkishFloat(bilgi.yukleniciFiyati);
      if (!fiyat) return;

      const mutfak = mutfakPozList[index] || mutfakPozList.find(m => 
        (m.pozNo && m.pozNo === bilgi.pozNo) || 
        (m.description && m.description === bilgi.pozAciklama)
      );
      const gorevlendirme = gorevlendirmePozList[index] || gorevlendirmePozList.find(g => 
        (g.pozNo && g.pozNo === bilgi.pozNo) || 
        (g.description && g.description === bilgi.pozAciklama)
      );

      let arnDone = 0;
      let sulDone = 0;
      let gazDone = 0;
      let gorDone = 0;

      if (mutfak && mutfak.hakedisData) {
        const hd = mutfak.hakedisData[currentHNo] || mutfak.hakedisData[String(currentHNo)];
        if (hd) {
          arnDone = parseTurkishFloat(hd.arnavutkoy) || 0;
          sulDone = parseTurkishFloat(hd.sultangazi) || 0;
          gazDone = parseTurkishFloat(hd.gaziosman) || 0;
        }
      }

      if (gorevlendirme && gorevlendirme.hakedisData) {
        const hd = gorevlendirme.hakedisData[1] || gorevlendirme.hakedisData['1'];
        if (hd) {
          gorDone = parseTurkishFloat(hd.gorevlendirme) || 0;
        }
      }

      sum += (arnDone + sulDone + gazDone + gorDone) * fiyat;
    });

    return sum;
  }, [pozList, mutfakPozList, gorevlendirmePozList, data?.hakedisNo, maxMutfakHakedis]);

  // Sube Ilerlemesi GENEL "Yapilan Para" calculation with ISKI Fiyati
  const subeIlerlemeGenelDoneMoneyIski = useMemo(() => {
    if (!pozList || pozList.length === 0) return 0;
    const currentHNo = Number(data?.hakedisNo) || maxMutfakHakedis || 1;
    let sum = 0;

    pozList.forEach((bilgi, index) => {
      const fiyat = parseTurkishFloat(bilgi.iskiFiyati);
      if (!fiyat) return;

      const mutfak = mutfakPozList[index] || mutfakPozList.find(m => 
        (m.pozNo && m.pozNo === bilgi.pozNo) || 
        (m.description && m.description === bilgi.pozAciklama)
      );
      const gorevlendirme = gorevlendirmePozList[index] || gorevlendirmePozList.find(g => 
        (g.pozNo && g.pozNo === bilgi.pozNo) || 
        (g.description && g.description === bilgi.pozAciklama)
      );

      let arnDone = 0;
      let sulDone = 0;
      let gazDone = 0;
      let gorDone = 0;

      if (mutfak && mutfak.hakedisData) {
        const hd = mutfak.hakedisData[currentHNo] || mutfak.hakedisData[String(currentHNo)];
        if (hd) {
          arnDone = parseTurkishFloat(hd.arnavutkoy) || 0;
          sulDone = parseTurkishFloat(hd.sultangazi) || 0;
          gazDone = parseTurkishFloat(hd.gaziosman) || 0;
        }
      }

      if (gorevlendirme && gorevlendirme.hakedisData) {
        const hd = gorevlendirme.hakedisData[1] || gorevlendirme.hakedisData['1'];
        if (hd) {
          gorDone = parseTurkishFloat(hd.gorevlendirme) || 0;
        }
      }

      sum += (arnDone + sulDone + gazDone + gorDone) * fiyat;
    });

    return sum;
  }, [pozList, mutfakPozList, gorevlendirmePozList, data?.hakedisNo, maxMutfakHakedis]);

  useEffect(() => {
    if (!data) return;
    let formatted = '0';
    if (subeIlerlemeGenelDoneMoneyIski > 0) {
      const kirim = (1 - (subeIlerlemeGenelDoneMoney / subeIlerlemeGenelDoneMoneyIski)) * 100;
      formatted = kirim.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    if (data.gerceklesenKirim !== formatted) {
      setData(prev => ({ ...prev, gerceklesenKirim: formatted }));
    }
  }, [subeIlerlemeGenelDoneMoney, subeIlerlemeGenelDoneMoneyIski, data?.gerceklesenKirim, setData]);

  useEffect(() => {
    if (!data) return;
    const days = parseTurkishFloat(data.calisilanGun);
    if (subeIlerlemeGenelDoneMoney > 0 && days > 0) {
      const dailyAmount = subeIlerlemeGenelDoneMoney / days;
      const formatted = dailyAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      if (data.gunlukKullanilanBedel !== formatted) {
        setData(prev => ({ ...prev, gunlukKullanilanBedel: formatted }));
      }
    } else {
      if (data.gunlukKullanilanBedel !== '0,00') {
        setData(prev => ({ ...prev, gunlukKullanilanBedel: '0,00' }));
      }
    }
  }, [subeIlerlemeGenelDoneMoney, data?.calisilanGun, data?.gunlukKullanilanBedel, setData]);

  useEffect(() => {
    if (!data) return;
    const sozlesme = parseTurkishFloat(data.sozlesmeBedeli);
    const gunluk = parseTurkishFloat(data.gunlukKullanilanBedel);
    const startDate = parseDateStr(data.isBaslangicTarihi);

    if (sozlesme > 0 && gunluk > 0 && startDate) {
      const durationDays = Math.round(sozlesme / gunluk);
      const endDate = new Date(startDate.getTime());
      endDate.setDate(endDate.getDate() + durationDays);
      const newBitisTarihi = formatDateToIso(endDate);
      if (data.isinBitisTarihi !== newBitisTarihi) {
        setData(prev => ({
          ...prev,
          isinBitisTarihi: newBitisTarihi
        }));
      }
    } else if (gunluk <= 0 && startDate) {
      // If there is no daily speed, the estimated end date cannot be calculated this way.
      // We can fallback to the initial estimate (iş başlangıç + ihaleSuresiGun)
      const ihaleSuresi = parseInt(data.ihaleSuresiGun || '0', 10);
      if (!isNaN(ihaleSuresi) && ihaleSuresi > 0) {
        const endDate = new Date(startDate.getTime());
        endDate.setDate(endDate.getDate() + ihaleSuresi);
        const fallbackBitisTarihi = formatDateToIso(endDate);
        if (data.isinBitisTarihi !== fallbackBitisTarihi) {
           setData(prev => ({
            ...prev,
            isinBitisTarihi: fallbackBitisTarihi
          }));
        }
      }
    }
  }, [data?.sozlesmeBedeli, data?.gunlukKullanilanBedel, data?.isBaslangicTarihi, data?.ihaleSuresiGun, setData]);

  const [bulkPasteModal, setBulkPasteModal] = useState<{
    isOpen: boolean;
    type: 'pozNo' | 'pozAciklama' | 'toplamKesif' | 'ilceler' | 'fiyatlar';
  }>({ isOpen: false, type: 'pozNo' });
  const [bulkPasteText, setBulkPasteText] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isViewer) return;
    const { name, value } = e.target;
    if (['sozlesmeBedeli', 'gunlukKullanilanBedel', 'gerceklesenKirim'].includes(name)) {
      const formatted = formatTurkishCurrencyInput(value);
      setData(prev => ({ ...prev, [name]: formatted }));
    } else {
      setData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handlePozChange = (id: string, field: keyof PozInfo, value: string) => {
    if (isViewer) return;
    let newValue = value;
    if (['toplamKesif', 'arnavutkoy', 'sultangazi', 'gaziosmanpasa', 'yukleniciFiyati', 'iskiFiyati'].includes(field)) {
      newValue = formatTurkishCurrencyInput(value);
    }
    setPozList(prev => prev.map(p => p.id === id ? { ...p, [field]: newValue } : p));
  };

  const handleAddRow = () => {
    if (isViewer) return;
    setPozList(prev => [
      ...prev,
      { id: Date.now().toString(), pozNo: '', pozAciklama: '', toplamKesif: '0', arnavutkoy: '0', sultangazi: '0', gaziosmanpasa: '0', yukleniciFiyati: '0', iskiFiyati: '0' }
    ]);
  };

  const handleRemoveRow = (id: string) => {
    if (isViewer) return;
    setPozList(prev => prev.filter(p => p.id !== id));
  };

  const handleSaveBulkPaste = () => {
    if (isViewer) return;
    if (!bulkPasteText.trim()) {
      setBulkPasteModal({ ...bulkPasteModal, isOpen: false });
      return;
    }

    const rows = bulkPasteText.split(/\r?\n/);
    if (rows.length > 0 && rows[rows.length - 1] === '') {
      rows.pop();
    }
    
    setPozList(prev => {
      const next = [...prev];
      rows.forEach((row, idx) => {
        let currentItem = next[idx] ? { ...next[idx] } : { id: `auto-${Date.now()}-${idx}`, pozNo: '', pozAciklama: '', toplamKesif: '0', arnavutkoy: '0', sultangazi: '0', gaziosmanpasa: '0', yukleniciFiyati: '0', iskiFiyati: '0' };
        
        const cols = row.split('\t');
        if (bulkPasteModal.type === 'pozNo') {
          currentItem.pozNo = cols[0] ? cols[0].trim() : '';
        } else if (bulkPasteModal.type === 'pozAciklama') {
          currentItem.pozAciklama = cols[0] ? cols[0].trim() : '';
        } else if (bulkPasteModal.type === 'toplamKesif') {
          let val = cols[0] ? cols[0].trim() : '';
          if (val === '-' || val === '—') val = '';
          currentItem.toplamKesif = val === '' ? '0' : formatTurkishCurrencyInput(val);
        } else if (bulkPasteModal.type === 'ilceler') {
          let v0 = cols[0] ? cols[0].trim() : '';
          let v1 = cols[1] ? cols[1].trim() : '';
          let v2 = cols[2] ? cols[2].trim() : '';
          if (v0 === '-' || v0 === '—') v0 = '';
          if (v1 === '-' || v1 === '—') v1 = '';
          if (v2 === '-' || v2 === '—') v2 = '';
          currentItem.arnavutkoy = v0 === '' ? '0' : formatTurkishCurrencyInput(v0);
          currentItem.sultangazi = v1 === '' ? '0' : formatTurkishCurrencyInput(v1);
          currentItem.gaziosmanpasa = v2 === '' ? '0' : formatTurkishCurrencyInput(v2);
        } else if (bulkPasteModal.type === 'fiyatlar') {
          let v0 = cols[0] ? cols[0].trim() : '';
          let v1 = cols[1] ? cols[1].trim() : '';
          if (v0 === '-' || v0 === '—') v0 = '';
          if (v1 === '-' || v1 === '—') v1 = '';
          currentItem.yukleniciFiyati = v0 === '' ? '0' : formatTurkishCurrencyInput(v0);
          currentItem.iskiFiyati = v1 === '' ? '0' : formatTurkishCurrencyInput(v1);
        }
        next[idx] = currentItem;
      });
      return next;
    });

    setBulkPasteModal({ ...bulkPasteModal, isOpen: false });
    setBulkPasteText('');
  };



  return (
    <div className="flex flex-col gap-4 h-full w-full">
      
      {/* Top Info Panels - Side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 w-full">
        
        {/* HER HAKEDİŞTE GİRİLECEK BİLGİLER */}
        <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-2.5 flex flex-col gap-2">
          <input
            type="text"
            name="herHakedisteGirilecekBaslik"
            value={data.herHakedisteGirilecekBaslik ?? 'Her Hakedişte Girilecek Bilgiler'}
            onChange={handleChange}
            disabled={isViewer}
            className="w-full bg-amber-200 border border-amber-300 py-1 px-2 text-center rounded-lg uppercase tracking-wider text-[11px] font-black text-amber-900 focus:outline-none focus:ring-2 focus:ring-amber-500 placeholder-amber-700/50"
            placeholder="Her Hakedişte Girilecek Bilgiler"
          />

          <div className="grid grid-cols-2 gap-2">
            <InputRow data={data || {}} handleChange={handleChange} isViewer={isViewer} label="Hakediş Tarihi" name="hakedisTarihi" type="text" bgClass="bg-yellow-100" labelKey="labelHakedisTarihi" />
            <InputRow data={data || {}} handleChange={handleChange} isViewer={isViewer} label="Fiyat Farkı Endeksi" name="fiyatFarkiEndeksi" bgClass="bg-yellow-100" labelKey="labelFiyatFarkiEndeksi" />
          </div>
        </div>

        {/* SADECE 1 KERE GİRİLECEK BİLGİLER */}
        <div className="bg-slate-50 border border-slate-300 rounded-xl p-2.5 flex flex-col gap-2">
          <input
            type="text"
            name="sadece1KereGirilecekBaslik"
            value={data.sadece1KereGirilecekBaslik ?? 'Sadece 1 Kere Girilecek Bilgiler'}
            onChange={handleChange}
            disabled={isViewer}
            className="w-full bg-slate-200 border border-slate-300 py-1 px-2 text-center rounded-lg uppercase tracking-wider text-[11px] font-black text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-500 placeholder-slate-500/50"
            placeholder="Sadece 1 Kere Girilecek Bilgiler"
          />

          {/* District list */}
          <div className="flex flex-col">
            <input
              type="text"
              name="labelCalisilacakIlceler"
              value={data.labelCalisilacakIlceler ?? 'Çalışılacak İlçeler'}
              onChange={handleChange}
              disabled={isViewer}
              placeholder="Çalışılacak İlçeler"
              className="w-full text-[10px] sm:text-xs font-bold text-center border border-slate-300 py-0.5 bg-slate-200 text-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-500 placeholder-slate-500/50"
            />
            <div className="grid grid-cols-3 border border-t-0 border-slate-300 bg-white p-1 gap-1">
              <input
                type="text"
                name="ilce1"
                value={data.ilce1 ?? 'ARNAVUTKÖY'}
                onChange={handleChange}
                disabled={isViewer}
                placeholder="1. İlçe"
                className="w-full border border-slate-200 text-center py-1 px-0.5 text-[10px] sm:text-[11px] font-bold bg-slate-50 uppercase focus:outline-none focus:ring-1 focus:ring-sky-500 rounded"
              />
              <input
                type="text"
                name="ilce2"
                value={data.ilce2 ?? 'SULTANGAZİ'}
                onChange={handleChange}
                disabled={isViewer}
                placeholder="2. İlçe"
                className="w-full border border-slate-200 text-center py-1 px-0.5 text-[10px] sm:text-[11px] font-bold bg-slate-50 uppercase focus:outline-none focus:ring-1 focus:ring-sky-500 rounded"
              />
              <input
                type="text"
                name="ilce3"
                value={data.ilce3 ?? 'GAZİOSMANPAŞA'}
                onChange={handleChange}
                disabled={isViewer}
                placeholder="3. İlçe"
                className="w-full border border-slate-200 text-center py-1 px-0.5 text-[10px] sm:text-[11px] font-bold bg-slate-50 uppercase focus:outline-none focus:ring-1 focus:ring-sky-500 rounded"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <InputRow data={data || {}} handleChange={handleChange} isViewer={isViewer} label="İş Başlangıç Tarihi" name="isBaslangicTarihi" type="text" bgClass="bg-slate-200" labelKey="labelIsBaslangicTarihi" />
            <InputRow data={data || {}} handleChange={handleChange} isViewer={isViewer} label="İhale Süresi Gün" name="ihaleSuresiGun" bgClass="bg-slate-200" labelKey="labelIhaleSuresiGun" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <InputRow data={data || {}} handleChange={handleChange} isViewer={isViewer} label="Teklif Kırım" name="teklifKirim" bgClass="bg-slate-200" labelKey="labelTeklifKirim" />
            <InputRow data={data || {}} handleChange={handleChange} isViewer={isViewer} label="Fiyat Farkı Katsayısı" name="fiyatFarkiKatsayisi" bgClass="bg-slate-200" labelKey="labelFiyatFarkiKatsayisi" />
          </div>
        </div>

        {/* VERİ GİRİLMEYECEK (OTOMATİK) */}
        <div className="bg-sky-50/50 border border-sky-200 rounded-xl p-2.5 flex flex-col gap-2">
          <input
            type="text"
            name="veriGirilmeyecekBaslik"
            value={data.veriGirilmeyecekBaslik ?? 'Veri Girilmeyecek (Otomatik)'}
            onChange={handleChange}
            disabled={isViewer}
            className="w-full bg-sky-100 border border-sky-300 py-1 px-2 text-center rounded-lg uppercase tracking-wider text-[11px] font-black text-sky-900 focus:outline-none focus:ring-2 focus:ring-sky-500 placeholder-sky-700/50"
            placeholder="Veri Girilmeyecek (Otomatik)"
          />

          <div className="grid grid-cols-2 gap-2">
            <InputRow data={data || {}} handleChange={handleChange} isViewer={isViewer} label="Hakediş No" name="hakedisNo" bgClass="bg-sky-100" labelKey="labelHakedisNo" />
            <InputRow data={data || {}} handleChange={handleChange} isViewer={isViewer} label="İşin Bitiş Tarihi" name="isinBitisTarihi" type="date" bgClass="bg-sky-100" labelKey="labelIsinBitisTarihi" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <InputRow data={data || {}} handleChange={handleChange} isViewer={isViewer} label="Sözleşme Bedeli" name="sozlesmeBedeli" bgClass="bg-sky-100" isCurrency labelKey="labelSozlesmeBedeli" />
            <InputRow data={data || {}} handleChange={handleChange} isViewer={isViewer} label="Günlük Kull. Bedel" name="gunlukKullanilanBedel" bgClass="bg-sky-100" isCurrency labelKey="labelGunlukKullanilanBedel" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <InputRow data={data || {}} handleChange={handleChange} isViewer={isViewer} label="Gerçekleşen Kırım" name="gerceklesenKirim" bgClass="bg-sky-100" labelKey="labelGerceklesenKirim" />
            <InputRow data={data || {}} handleChange={handleChange} isViewer={isViewer} label="Çalışılan Gün" name="calisilanGun" bgClass="bg-sky-100" labelKey="labelCalisilanGun" />
          </div>
        </div>

      </div>

      {/* Bottom Panel - Table */}
      <div className="w-full bg-white border border-slate-200 shadow-sm rounded-xl overflow-hidden flex flex-col min-w-0">
        <div className="w-full overflow-hidden">
          <table className="w-full text-left border-collapse text-xs table-fixed">
            <thead>
              <tr className="bg-sky-500 text-white border-b border-slate-300">
                <th 
                  className="py-1.5 px-1 border-r border-sky-400 text-center font-semibold cursor-pointer hover:bg-sky-600 group relative text-[11px] w-[6%]" 
                  rowSpan={2}
                  onClick={() => setBulkPasteModal({ isOpen: true, type: 'pozNo' })}
                >
                  <div className="flex items-center justify-center gap-0.5">
                    <span>Poz No</span>
                    <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 shrink-0" />
                  </div>
                </th>
                <th 
                  className="py-1.5 px-2 border-r border-sky-400 text-center font-semibold cursor-pointer hover:bg-sky-600 group relative text-[11px] w-[34%]" 
                  rowSpan={2}
                  onClick={() => setBulkPasteModal({ isOpen: true, type: 'pozAciklama' })}
                >
                  <div className="flex items-center justify-center gap-0.5">
                    <span>Poz Açıklama</span>
                    <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 shrink-0" />
                  </div>
                </th>
                <th 
                  className="py-1.5 px-1 border-r border-sky-400 text-center font-semibold cursor-pointer hover:bg-sky-600 group relative text-[11px] w-[7%]" 
                  rowSpan={2}
                  onClick={() => setBulkPasteModal({ isOpen: true, type: 'toplamKesif' })}
                >
                  <div className="flex items-center justify-center gap-0.5">
                    <span>Toplam Keşif</span>
                    <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 shrink-0" />
                  </div>
                </th>
                <th 
                  className="py-1 px-1 border-r border-sky-400 text-center font-semibold border-b border-sky-400 cursor-pointer hover:bg-sky-600 group relative text-[11px] w-[22%]" 
                  colSpan={3}
                  onClick={() => setBulkPasteModal({ isOpen: true, type: 'ilceler' })}
                >
                  <div className="flex items-center justify-center gap-0.5">
                    <span>İlçe Keşifleri</span>
                    <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 shrink-0" />
                  </div>
                </th>
                <th 
                  className="py-1 px-1 border-r border-sky-400 text-center font-semibold border-b border-sky-400 cursor-pointer hover:bg-sky-600 group relative text-[11px] w-[14%]" 
                  colSpan={2}
                  onClick={() => setBulkPasteModal({ isOpen: true, type: 'fiyatlar' })}
                >
                  <div className="flex items-center justify-center gap-0.5">
                    <span>Fiyatlar (₺)</span>
                    <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 shrink-0" />
                  </div>
                </th>
                <th className="py-1 px-1 border-r border-sky-400 text-center font-semibold border-b border-sky-400 text-[11px] w-[17%]" colSpan={2}>Fiyatlar Toplam (₺)</th>
              </tr>
              <tr className="bg-sky-600 text-white border-b border-slate-300">
                <th className="py-1 px-1 border-r border-sky-500 text-center font-semibold text-[10px] uppercase truncate w-[7%]">{data.ilce1 || 'ARNAVUTKÖY'}</th>
                <th className="py-1 px-1 border-r border-sky-500 text-center font-semibold text-[10px] uppercase truncate w-[7%]">{data.ilce2 || 'SULTANGAZİ'}</th>
                <th className="py-1 px-1 border-r border-sky-500 text-center font-semibold text-[10px] uppercase truncate w-[8%]">{data.ilce3 || 'GAZİOSMANPAŞA'}</th>
                <th className="py-1 px-1 border-r border-sky-500 text-center font-semibold text-[10px] bg-sky-700 w-[7%]">Yüklenici Fiyatları (₺)</th>
                <th className="py-1 px-1 border-r border-sky-500 text-center font-semibold text-[10px] bg-sky-700 w-[7%]">İSKİ Fiyatları (₺)</th>
                <th className="py-1 px-1 border-r border-sky-500 text-center font-semibold text-[10px] bg-sky-800 w-[8.5%]">Yüklenici Fiyatları Toplam (₺)</th>
                <th className="py-1 px-1 border-r border-sky-500 text-center font-semibold text-[10px] bg-sky-800 w-[8.5%]">İSKİ Fiyatları Toplam (₺)</th>
              </tr>
            </thead>
            <tbody>
              {pozList.map((poz) => {
                const kesif = parseTurkishFloat(poz.toplamKesif);
                const yFiyat = parseTurkishFloat(poz.yukleniciFiyati);
                const iFiyat = parseTurkishFloat(poz.iskiFiyati);
                const yToplam = kesif * yFiyat;
                const iToplam = kesif * iFiyat;

                return (
                  <tr key={poz.id} className="border-b border-slate-200 hover:bg-slate-50 group">
                    <td className="p-0 border-r border-slate-200">
                      <input type="text" value={poz.pozNo} onChange={e => handlePozChange(poz.id, 'pozNo', e.target.value)} className="w-full px-1 py-1 focus:outline-none focus:bg-sky-50 text-center text-[11px] font-mono" />
                    </td>
                    <td className="p-0 border-r border-slate-200">
                      <input type="text" value={poz.pozAciklama} onChange={e => handlePozChange(poz.id, 'pozAciklama', e.target.value)} className="w-full px-1.5 py-1 focus:outline-none focus:bg-sky-50 text-xs" />
                    </td>
                    <td className="p-0 border-r border-slate-200">
                      <input type="text" value={formatTurkishCurrencyInput(poz.toplamKesif)} onChange={e => handlePozChange(poz.id, 'toplamKesif', e.target.value)} className="w-full px-1 py-1 focus:outline-none focus:bg-sky-50 text-right text-[11px]" />
                    </td>
                    <td className="p-0 border-r border-slate-200 bg-slate-50/50">
                      <input type="text" value={formatTurkishCurrencyInput(poz.arnavutkoy)} onChange={e => handlePozChange(poz.id, 'arnavutkoy', e.target.value)} className="w-full px-1 py-1 focus:outline-none focus:bg-sky-50 text-right bg-transparent text-[11px]" />
                    </td>
                    <td className="p-0 border-r border-slate-200 bg-slate-50/50">
                      <input type="text" value={formatTurkishCurrencyInput(poz.sultangazi)} onChange={e => handlePozChange(poz.id, 'sultangazi', e.target.value)} className="w-full px-1 py-1 focus:outline-none focus:bg-sky-50 text-right bg-transparent text-[11px]" />
                    </td>
                    <td className="p-0 border-r border-slate-200 bg-slate-50/50">
                      <input type="text" value={formatTurkishCurrencyInput(poz.gaziosmanpasa)} onChange={e => handlePozChange(poz.id, 'gaziosmanpasa', e.target.value)} className="w-full px-1 py-1 focus:outline-none focus:bg-sky-50 text-right bg-transparent text-[11px]" />
                    </td>
                    <td className="p-0 border-r border-slate-200 font-semibold bg-slate-100">
                      <div className="flex items-center w-full px-1">
                        <span className="text-[10px] font-bold text-slate-500 shrink-0 select-none mr-0.5">₺</span>
                        <input type="text" value={formatTurkishCurrencyInput(poz.yukleniciFiyati)} onChange={e => handlePozChange(poz.id, 'yukleniciFiyati', e.target.value)} className="w-full py-1 focus:outline-none focus:bg-sky-50 text-right bg-transparent text-[11px]" />
                      </div>
                    </td>
                    <td className="p-0 border-r border-slate-200 font-semibold bg-slate-100">
                      <div className="flex items-center w-full px-1">
                        <span className="text-[10px] font-bold text-slate-500 shrink-0 select-none mr-0.5">₺</span>
                        <input type="text" value={formatTurkishCurrencyInput(poz.iskiFiyati)} onChange={e => handlePozChange(poz.id, 'iskiFiyati', e.target.value)} className="w-full py-1 focus:outline-none focus:bg-sky-50 text-right bg-transparent text-[11px]" />
                      </div>
                    </td>
                    <td className="px-1 py-1 border-r border-slate-200 text-right font-bold text-[11px] text-slate-700 bg-slate-100/80">
                      ₺{yToplam.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-1 py-1 border-r border-slate-200 text-right font-bold text-[11px] text-slate-700 bg-slate-100/80">
                      ₺{iToplam.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bulk Paste Modal */}
      {bulkPasteModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              Toplu Veri Ekleme ({
                bulkPasteModal.type === 'pozNo' ? 'Poz No' :
                bulkPasteModal.type === 'pozAciklama' ? 'Poz Açıklama' :
                bulkPasteModal.type === 'toplamKesif' ? 'Toplam Keşif' :
                bulkPasteModal.type === 'ilceler' ? 'İlçe Keşifleri (3 Sütun)' :
                'Fiyatlar (2 Sütun)'
              })
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Excel'den ilgili veriyi kopyalayıp buraya yapıştırabilirsiniz. 
              {bulkPasteModal.type === 'ilceler' && ' Arnavutköy, Sultangazi ve Gaziosmanpaşa verilerini yan yana seçip kopyalayın.'}
              {bulkPasteModal.type === 'fiyatlar' && ' Yüklenici ve İSKİ fiyatlarını yan yana seçip kopyalayın.'}
            </p>
            <textarea
              value={bulkPasteText}
              onChange={(e) => setBulkPasteText(e.target.value)}
              placeholder="Excel verilerini buraya yapıştırın..."
              className="w-full h-64 p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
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
                Verileri Yapıştır
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
