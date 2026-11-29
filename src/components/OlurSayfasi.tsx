import React, { useState, useMemo, useEffect } from 'react';
import { useFirestoreSync } from '../lib/useFirestoreSync';
import { useAuth } from '../context/AuthContext';
import { 
  FileSignature, 
  Copy, 
  Printer, 
  Download, 
  FileText, 
  Check, 
  RefreshCw, 
  Building2, 
  Calculator, 
  Users, 
  Eye, 
  Sparkles,
  CheckCircle2,
  TableProperties,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { parseTurkishFloat } from '../utils/numberUtils';
import { INITIAL_BILGILER_POZ_LIST, INITIAL_POZ_DATA } from '../data/initialPozData';

export const getBugunkuTarih = (): string => {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());
};

export interface UserDirectInput {
  mahalle: string;
  sokak: string;
  kanalCap: number; // 300, 400, 500
  uzunluk: number; // metre
  asfalt: number; // metre
  parke: number; // metre
  stabilize: number; // metre
  bacaAsfalt: number; // adet
  bacaParke: number; // adet
  bacaStabilize: number; // adet
  rabitAdedi: number; // adet
}

export interface OlurTemplateData {
  // Kurum & Evrak Başlığı
  kurumBaslik1: string;
  kurumBaslik2: string;
  kurumBaslik3: string;
  daireBaskanligi: string;
  subeMudurlugu: string;
  ebysNo: string;
  tarih: string;
  konu: string;
  hitapMakam: string;

  // Mahal & Sözleşme
  ilce: string;
  isinNevi: string;
  kaziDerinligiNotu: string;
  isinAdi: string;
  firmaAdi: string;

  // Kullanıcının Doğrudan Gireceği Veriler (Görseldeki Form)
  girdi: UserDirectInput;

  // İmzalar - Olur Yazısı
  subeMudurAd: string;
  subeMudurUnvan: string;
  daireBaskanAd: string;
  daireBaskanUnvan: string;

  // İmzalar - Ek-1 Maliyet Hesabı
  maliyetMuhendisAd: string;
  maliyetMuhendisUnvan: string;
  maliyetSefAd: string;
  maliyetSefUnvan: string;

  // Ekler Listesi
  ek1: string;
  ek2: string;
  ek3: string;
  ek4: string;

  // Ek-2 Teknik Gerekçeli Rapor Metni
  gerekceRaporuText?: string;

  // Altbilgi
  bilgiIcinAd: string;
  bilgiIcinUnvan: string;
  bilgiIcinTelefon: string;
  merkezAdres: string;
  faksNo: string;
  eposta: string;
  webAdres: string;
  kepAdresi: string;
}

const DEFAULT_OLUR_DATA: OlurTemplateData = {
  kurumBaslik1: 'T.C.',
  kurumBaslik2: 'İSTANBUL BÜYÜKŞEHİR BELEDİYESİ BAŞKANLIĞI',
  kurumBaslik3: 'İSKİ GENEL MÜDÜRLÜĞÜ',
  daireBaskanligi: 'Abone İşleri 1.Bölge Dairesi Başkanlığı',
  subeMudurlugu: 'Gaziosmanpaşa Şube Müdürlüğü',
  ebysNo: 'E-51252657-220.04.02-4379301',
  tarih: getBugunkuTarih(),
  konu: 'Atıksu Hattı Yenileme',
  hitapMakam: 'BAŞKANLIK MAKAMINA',

  ilce: 'Gaziosmanpaşa',
  isinNevi: 'Kanal Yenileme',
  kaziDerinligiNotu: 'Kazı derinliği 3,00 metre kabul edilerek hesaplama yapılmıştır.',
  isinAdi: '2025 Yılı Abone İşleri 1. Bölge Dairesi Başkanlığı Arnavutköy, Sultangazi ve Gaziosmanpaşa İlçeleri Atık Su ve İçme Suyu Hatlarında Yapım, Bakım ve Onarım İşi',
  firmaAdi: 'Teksev İnşaat Madencilik Sanayi Ve Ticaret Limited Şirketi - Rmr İnşaat İç ve Dış Ticaret Limited Şirketi İş Ortaklığı',

  // Kullanıcının girdiği başlangıç değerleri (Görseldeki tam liste)
  girdi: {
    mahalle: 'SARIGÖL',
    sokak: 'DEREYOLU',
    kanalCap: 300,
    uzunluk: 60,
    asfalt: 60,
    parke: 0,
    stabilize: 0,
    bacaAsfalt: 2,
    bacaParke: 0,
    bacaStabilize: 0,
    rabitAdedi: 10,
  },

  subeMudurAd: 'Nazlı UĞUR',
  subeMudurUnvan: 'Gaziosmanpaşa Şube Müdürü V.',
  daireBaskanAd: 'Berkay ÖTÜMLÜ',
  daireBaskanUnvan: 'Abone İşleri 1. Bölge Dairesi Başkanı',

  maliyetMuhendisAd: 'Ömer FURUNCU',
  maliyetMuhendisUnvan: 'Kontrol Mühendisi',
  maliyetSefAd: 'Mizgin KOÇ',
  maliyetSefUnvan: 'Su ve Kanal İşleri Şefi',

  ek1: '1- Maliyet Hesabı',
  ek2: '2- Gerekçe Raporu 1',
  ek3: '3- Gerekçe Raporu 2',
  ek4: '4- Atıksu Yenileme Güzergahı',

  gerekceRaporuText: '',

  bilgiIcinAd: 'Ömer FURUNCU',
  bilgiIcinUnvan: 'Mühendis',
  bilgiIcinTelefon: '+90 212 321 00 00',
  merkezAdres: 'Güzeltepe, Osman Paşa Caddesi No:7',
  faksNo: '+90 212 321 77 19',
  eposta: 'iski@iski.gov.tr',
  webAdres: 'https://www.iski.gov.tr',
  kepAdresi: 'iskigenelmudurlugu@hs01.kep.tr',
};

export const OlurSayfasi: React.FC = () => {
  const { user } = useAuth();
  const isViewer = user?.role === 'viewer';

  // Firestore sync for Olur Template Data
  const [data, setData] = useFirestoreSync<OlurTemplateData>(
    'app_state/olur_sayfasi_template_v4',
    DEFAULT_OLUR_DATA
  );

  // Live System State Listeners from other pages
  const [bilgilerData] = useFirestoreSync<any>('app_state/bilgiler_data', {});
  const [bilgilerPozList] = useFirestoreSync<any[]>('app_state/bilgiler_poz_list', INITIAL_BILGILER_POZ_LIST as any);
  const [mutfakPozList] = useFirestoreSync<any[]>('app_state/poz_icmal_data', INITIAL_POZ_DATA);
  const [gorevlendirmePozList] = useFirestoreSync<any[]>('app_state/gorevlendirme_data', INITIAL_POZ_DATA);

  // Active Document Preview: 'olur' | 'ek1' | 'ek2' | 'all'
  const [activeDocumentView, setActiveDocumentView] = useState<'olur' | 'ek1' | 'ek2' | 'all'>('olur');
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [showAdvanceSettings, setShowAdvanceSettings] = useState<boolean>(false);

  // AI Gerekçeli Rapor Hazırlama State
  const [aiOzet, setAiOzet] = useState<string>('');
  const [isGeneratingRapor, setIsGeneratingRapor] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccessMsg, setAiSuccessMsg] = useState<string | null>(null);
  const [showGerekceEditor, setShowGerekceEditor] = useState<boolean>(false);

  // Eski varsayılan olan '25 Eylül 2026' veya boş tarihi bugünkü güncel tarihe otomatik eşitle
  useEffect(() => {
    if (!data.tarih || data.tarih.trim() === '25 Eylül 2026') {
      setData((prev) => ({
        ...prev,
        tarih: getBugunkuTarih(),
      }));
    }
  }, [data.tarih, setData]);

  // Yapay Zeka ile Gerekçe Raporu Oluşturucu
  const handleGenerateAiGerekceRaporu = async (customText?: string) => {
    if (isViewer) return;
    const ozetToSend = (customText !== undefined ? customText : aiOzet).trim();
    
    if (!ozetToSend) {
      setAiError('Lütfen önce kutuya saha durumunu, tespitlerinizi veya arıza özetini yazınız.');
      return;
    }

    setIsGeneratingRapor(true);
    setAiError(null);
    setAiSuccessMsg(null);

    try {
      const res = await fetch('/api/generate-gerekce-raporu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ozet: ozetToSend,
          mahalle: data.girdi.mahalle,
          sokak: data.girdi.sokak,
          uzunluk: data.girdi.uzunluk,
          kanalCap: data.girdi.kanalCap,
          ilce: data.ilce,
        }),
      });

      const json = await res.json();
      if (json && json.rapor) {
        setData((prev) => ({
          ...prev,
          tarih: getBugunkuTarih(),
          gerekceRaporuText: json.rapor,
        }));
        setAiSuccessMsg('Teknik Gerekçeli Rapor yapay zeka tarafından başarıyla oluşturuldu!');
        setActiveDocumentView('ek2');
        setTimeout(() => setAiSuccessMsg(null), 5000);
      } else {
        throw new Error(json.error || 'Rapor oluşturulamadı.');
      }
    } catch (e: any) {
      console.error(e);
      setAiError(e.message || 'Yapay zeka ile rapor oluşturulurken bir hata meydana geldi.');
    } finally {
      setIsGeneratingRapor(false);
    }
  };

  // Update girdi values
  const updateGirdi = <K extends keyof UserDirectInput>(key: K, val: UserDirectInput[K]) => {
    if (isViewer) return;
    setData((prev) => ({
      ...prev,
      girdi: {
        ...prev.girdi,
        [key]: val,
      },
    }));
  };

  /**
   * Poz birim fiyatını Bilgiler sayfasındaki `yukleniciFiyati` kolonundan otomatik alır
   */
  const getYukleniciFiyati = (pozNo: string, defaultFiyat: number): number => {
    const cleanNo = (pozNo || '').trim().toUpperCase();
    const match = (bilgilerPozList || []).find((p: any) => {
      const pNo = (p.pozNo || '').trim().toUpperCase();
      return pNo === cleanNo || pNo.replace('.', '') === cleanNo.replace('.', '');
    });
    if (match && match.yukleniciFiyati !== undefined && match.yukleniciFiyati !== '') {
      const parsed = parseTurkishFloat(match.yukleniciFiyati);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
    return defaultFiyat;
  };

  // Son aktif hakediş numarasını tespit et
  const activeHakedisNo = useMemo(() => {
    let lastHNo = 1;
    if (mutfakPozList && Array.isArray(mutfakPozList)) {
      for (let h = 1; h <= 24; h++) {
        let totalForH = 0;
        mutfakPozList.forEach((row: any) => {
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
    }
    const bilgilerH = parseInt(bilgilerData?.hakedisNo || '1', 10);
    if (!isNaN(bilgilerH) && bilgilerH > lastHNo && bilgilerH <= 24) {
      lastHNo = bilgilerH;
    }
    try {
      const saved = localStorage.getItem('sube_ilerleme_selected_hakedis');
      if (saved) {
        const p = parseInt(saved, 10);
        if (!isNaN(p) && p > lastHNo) lastHNo = p;
      }
    } catch (e) {}

    return Math.max(lastHNo, 5);
  }, [mutfakPozList, bilgilerData?.hakedisNo]);

  // Çapa göre seçilen boru poz numarası
  const kanalPozNo = useMemo(() => {
    const cap = Number(data.girdi?.kanalCap) || 300;
    if (cap === 400) return 'A.02';
    if (cap === 500) return 'A.03';
    return 'A.01';
  }, [data.girdi?.kanalCap]);

  // Bilgiler sayfasından eşleşen poz bilgisi (Keşif miktarları)
  const selectedPozBilgi = useMemo(() => {
    const cleanNo = (kanalPozNo || '').trim().toUpperCase();
    return (bilgilerPozList || []).find((p: any) => {
      const pNo = (p.pozNo || '').trim().toUpperCase();
      return pNo === cleanNo || pNo.replace('.', '') === cleanNo.replace('.', '');
    });
  }, [bilgilerPozList, kanalPozNo]);

  // İlçe anahtarları
  const distKey = useMemo<'gaziosman' | 'arnavutkoy' | 'sultangazi'>(() => {
    const d = (data.ilce || '').toLowerCase();
    if (d.includes('arnavut')) return 'arnavutkoy';
    if (d.includes('sultan')) return 'sultangazi';
    return 'gaziosman';
  }, [data.ilce]);

  const distBilgiKey = useMemo<'gaziosmanpasa' | 'arnavutkoy' | 'sultangazi'>(() => {
    const d = (data.ilce || '').toLowerCase();
    if (d.includes('arnavut')) return 'arnavutkoy';
    if (d.includes('sultan')) return 'sultangazi';
    return 'gaziosmanpasa';
  }, [data.ilce]);

  // 1. İMALATIN TOPLAM KEŞİFTEKİ MİKTARI:
  // - Sözleşme Toplamı: Bilgiler sayfasındaki toplam keşif
  // - İlçe: Bilgiler sayfasındaki o ilçenin keşfi
  const sozlesmeToplamKesif = useMemo(() => {
    if (selectedPozBilgi && selectedPozBilgi.toplamKesif) {
      const parsed = parseTurkishFloat(selectedPozBilgi.toplamKesif);
      if (parsed > 0) return parsed;
    }
    const cap = Number(data.girdi?.kanalCap) || 300;
    if (cap === 400) return 1050;
    if (cap === 500) return 400;
    return 17000;
  }, [selectedPozBilgi, data.girdi?.kanalCap]);

  const subeKesif = useMemo(() => {
    if (selectedPozBilgi && selectedPozBilgi[distBilgiKey]) {
      const parsed = parseTurkishFloat(selectedPozBilgi[distBilgiKey]);
      if (parsed > 0) return parsed;
    }
    const cap = Number(data.girdi?.kanalCap) || 300;
    if (distBilgiKey === 'arnavutkoy') return cap === 300 ? 10000 : cap === 400 ? 500 : 200;
    if (distBilgiKey === 'sultangazi') return cap === 300 ? 4000 : cap === 400 ? 350 : 100;
    return cap === 300 ? 3000 : cap === 400 ? 200 : 100;
  }, [selectedPozBilgi, distBilgiKey, data.girdi?.kanalCap]);

  // 2. HAKEDİŞE BAĞLANAN İMALAT MİKTARI:
  // - Sözleşme Toplamı: Genel İlerleme sayfasındaki toplam o işin metrajı (arnDone + sulDone + gazDone + gorDone)
  // - İlçe: Şube İlerleme sayfasındaki o ilçenin yapılan hakedişe bağlanan metrajı
  const { sozlesmeHakediseBaglanan, subeHakediseBaglanan } = useMemo(() => {
    let sBaglanan = 0;
    let distBaglanan = 0;

    const cleanNo = (kanalPozNo || '').trim().toUpperCase();
    const cap = Number(data.girdi?.kanalCap) || 300;

    const mutfakRow = (mutfakPozList || []).find((m: any) => 
      (m.pozNo && m.pozNo.trim().toUpperCase() === cleanNo) ||
      (m.description && m.description.includes(cap.toString()))
    );

    const gorRow = (gorevlendirmePozList || []).find((g: any) => 
      (g.pozNo && g.pozNo.trim().toUpperCase() === cleanNo) ||
      (g.description && g.description.includes(cap.toString()))
    );

    if (mutfakRow && mutfakRow.hakedisData) {
      const hd = mutfakRow.hakedisData[activeHakedisNo] || mutfakRow.hakedisData[String(activeHakedisNo)];
      if (hd) {
        const arnDone = parseTurkishFloat(hd.arnavutkoy) || 0;
        const sulDone = parseTurkishFloat(hd.sultangazi) || 0;
        const gazDone = parseTurkishFloat(hd.gaziosman) || 0;
        let gorDone = 0;
        if (gorRow && gorRow.hakedisData) {
          const ghd = gorRow.hakedisData[1] || gorRow.hakedisData['1'] || gorRow.hakedisData[activeHakedisNo];
          if (ghd) gorDone = parseTurkishFloat(ghd.gorevlendirme) || 0;
        }

        sBaglanan = arnDone + sulDone + gazDone + gorDone;
        distBaglanan = distKey === 'arnavutkoy' ? arnDone : distKey === 'sultangazi' ? sulDone : gazDone;
      }
    }

    // Belgedeki resmi referans değerler (veri girilmemişse veya 0 ise)
    if (sBaglanan <= 0) sBaglanan = 7811;
    if (distBaglanan <= 0) distBaglanan = distKey === 'gaziosman' ? 922 : distKey === 'arnavutkoy' ? 4500 : 2389;

    return {
      sozlesmeHakediseBaglanan: sBaglanan,
      subeHakediseBaglanan: distBaglanan,
    };
  }, [mutfakPozList, gorevlendirmePozList, kanalPozNo, data.girdi?.kanalCap, activeHakedisNo, distKey]);

  // 3. YAPILMASI GEREKEN İMALAT YÜZDESİ:
  // "yapılması gereken imalat yüzdesi dashboraddda beklenen gerçekleşme oranı olacak."
  const beklenenGerceklesmeOrani = useMemo(() => {
    const pct = (100 / 24) * activeHakedisNo;
    return pct.toFixed(2).replace('.', ',');
  }, [activeHakedisNo]);

  // 4. YAPILMASI İSTENİLEN İMALAT MİKTARI:
  // "yapılması gereken imalat elle girilecek." -> Kullanıcının formda girdiği Uzunluk (g.uzunluk)
  const yapilmasiIstenilen = Number(data.girdi?.uzunluk) || 0;

  // 5. & 6. FORMÜLLER:
  // - Hakedişe Bağlanan İmalat Yüzdesi = (Hakedişe Bağlanan İmalat Miktarı / Keşif) * 100
  // - Yapıldıktan Sonraki İmalat Yüzdesi = ((Hakedişe Bağlanan İmalat Miktarı + Yapılması Gereken İmalat) / Keşif) * 100
  const tableCalculations = useMemo(() => {
    // Sözleşme Toplamı Satırı
    const sKesif = sozlesmeToplamKesif;
    const sBaglanan = sozlesmeHakediseBaglanan;
    const sBaglananPct = sKesif > 0 ? (sBaglanan / sKesif) * 100 : 0;
    const sSonrakiPct = sKesif > 0 ? ((sBaglanan + yapilmasiIstenilen) / sKesif) * 100 : 0;

    // İlçe Şube Müdürlüğü Satırı
    const subeK = subeKesif;
    const subeB = subeHakediseBaglanan;
    const subeBaglananPct = subeK > 0 ? (subeB / subeK) * 100 : 0;
    const subeSonrakiPct = subeK > 0 ? ((subeB + yapilmasiIstenilen) / subeK) * 100 : 0;

    return {
      sozlesmeKesifFormatted: sKesif.toLocaleString('tr-TR'),
      sozlesmeBaglananFormatted: sBaglanan.toLocaleString('tr-TR'),
      sozlesmeBeklenenPct: beklenenGerceklesmeOrani,
      sozlesmeBaglananPct: sBaglananPct.toFixed(2).replace('.', ','),
      sozlesmeSonrakiPct: sSonrakiPct.toFixed(2).replace('.', ','),

      subeKesifFormatted: subeK.toLocaleString('tr-TR'),
      subeBaglananFormatted: subeB.toLocaleString('tr-TR'),
      subeBeklenenPct: beklenenGerceklesmeOrani,
      subeBaglananPct: subeBaglananPct.toFixed(2).replace('.', ','),
      subeSonrakiPct: subeSonrakiPct.toFixed(2).replace('.', ','),
    };
  }, [
    sozlesmeToplamKesif,
    sozlesmeHakediseBaglanan,
    subeKesif,
    subeHakediseBaglanan,
    yapilmasiIstenilen,
    beklenenGerceklesmeOrani,
  ]);

  /**
   * KULLANICININ GİRDİĞİ DEĞERLERE GÖRE OTOMATİK HESAPLANAN MALİYET CETVELİ
   */
  const hesaplananMaliyet = useMemo(() => {
    const g = data.girdi || DEFAULT_OLUR_DATA.girdi;
    const L = Number(g.uzunluk) || 0;
    const cap = Number(g.kanalCap) || 300;
    const asf = Number(g.asfalt) || 0;
    const prk = Number(g.parke) || 0;
    const stb = Number(g.stabilize) || 0;

    const bAsf = Number(g.bacaAsfalt) || 0;
    const bPrk = Number(g.bacaParke) || 0;
    const bStb = Number(g.bacaStabilize) || 0;
    const bToplam = bAsf + bPrk + bStb;

    const rabit = Number(g.rabitAdedi) || 0;

    // Kanal borusu poz no seçimi (çapa göre)
    let kanalPozTarif = 'Ø300mm MBB Döşenmesi İşçiliği';
    if (cap === 400) {
      kanalPozTarif = 'Ø400mm MBB Döşenmesi İşçiliği';
    } else if (cap === 500) {
      kanalPozTarif = 'Ø500mm MBB Döşenmesi İşçiliği';
    }

    // 1. BÖLÜM: ATIKSU KANALI İMALATI KALEMLERİ
    const kanalKazisi = L * 1.0 * 3.0; // 3m derinlik hendek kazısı (180 m³)
    const kanalStabilize = Math.round(L * 2.8); // 168 m³
    const kanalAsfalt = Math.round(asf * 0.10); // 6 m³
    const kanalBeton = Math.round(L * 0.20); // 12 m³
    const kanalNakil = Math.round(kanalKazisi * 2.0); // 360 ton

    const kanalItems = [
      { siraNo: 1, pozNo: kanalPozNo, tarif: kanalPozTarif, birim: 'metre', miktar: L, birimFiyat: getYukleniciFiyati(kanalPozNo, 315) },
      { siraNo: 5, pozNo: 'A.35', tarif: 'Parke Taşı, Adi Kaldırım ve Blokaj Sökülmesi', birim: 'm²', miktar: prk, birimFiyat: getYukleniciFiyati('A.35', 150) },
      { siraNo: 6, pozNo: 'A.37', tarif: 'Asfalt Kesilmesi ve Sökülmesi', birim: 'm³', miktar: kanalAsfalt, birimFiyat: getYukleniciFiyati('A.37', 1400) },
      { siraNo: 7, pozNo: 'A.39', tarif: 'İksalı Hendek Kazısı Yapılması', birim: 'm³', miktar: kanalKazisi, birimFiyat: getYukleniciFiyati('A.39', 800) },
      { siraNo: 8, pozNo: 'A.41', tarif: 'Stabilize Malzeme İle Dolgu Yapılması', birim: 'm³', miktar: kanalStabilize, birimFiyat: getYukleniciFiyati('A.41', 899.3571) },
      { siraNo: 9, pozNo: 'A.43', tarif: 'Mevcut Parke Taşlar ile Yol Kaplaması Yapılması', birim: 'm²', miktar: prk, birimFiyat: getYukleniciFiyati('A.43', 350) },
      { siraNo: 10, pozNo: 'A.46', tarif: 'C20/25 Hazır Beton Hazırlanması ve Dökülmesi', birim: 'm³', miktar: kanalBeton, birimFiyat: getYukleniciFiyati('A.46', 2700) },
      { siraNo: 11, pozNo: 'A.47', tarif: 'Kazı Moloz Nakli', birim: 'ton', miktar: kanalNakil, birimFiyat: getYukleniciFiyati('A.47', 220) },
      { siraNo: 12, pozNo: 'A.48', tarif: 'GİS Projelendirme Bedeli', birim: 'metre', miktar: L, birimFiyat: getYukleniciFiyati('A.48', 180) },
    ].map(item => ({
      ...item,
      toplamFiyat: Math.round(item.miktar * item.birimFiyat),
    }));

    // 2. BÖLÜM: MUAYENE BACASI, RABİT VE PARSEL BACASI İMALATI KALEMLERİ (EXCEL İLE BİREBİR AYNI FORMÜLLER)
    const bacaMetresi = Math.round(bToplam * 3.0); // 2 baca x 3.0m = 6m (3m derinlik kabulü)
    const rabitMetresi = Math.round(rabit * 5.0); // 10 rabıt x 5.0m = 50m
    const parselBacasiMetre = Math.round(rabit * 2.5); // 10 rabıt x 2.5m = 25m

    const bacaAsfHacim = bAsf > 0 ? Number((bAsf * 0.4).toFixed(1)) : 0; // 2 baca x 0.4 = 0.8 m³ (yuvarlama 1 m³)
    const bacaKazisi = Number((bToplam * 3.6 + rabit * 1.6).toFixed(1)); // 2 x 3.6 + 10 x 1.6 = 23.2 m³ (yuvarlama 23 m³)
    const bacaStabilize = Number((bacaKazisi * 0.7).toFixed(2)); // Kazının %70'i = 16.24 m³ (yuvarlama 16 m³)
    const bacaBeton = Number((bToplam * 0.8).toFixed(1)); // 2 x 0.8 = 1.6 m³ (yuvarlama 2 m³)
    const bacaNakil = Number((bacaKazisi * 2.0).toFixed(1)); // Kazı x 2.0 ton/m³ = 46.4 ton (yuvarlama 46 ton)
    const gisNokta = rabit; // Rabıt adedi kadar = 10 Adet

    const bacaItems = [
      { siraNo: 1, pozNo: 'A.06', tarif: 'Her Derinlikte Parsel Bacası İmalatı (Stabilize Dolgulu)', birim: 'metre', miktar: bacaMetresi, birimFiyat: getYukleniciFiyati('A.06', 4640), toplamFiyat: Math.round(bacaMetresi * getYukleniciFiyati('A.06', 4640)) },
      { siraNo: 2, pozNo: 'A.07', tarif: 'Ø200mm MBB ile Parsel Bağlantısı Yapımı (Stabilize Dolgulu)', birim: 'metre', miktar: rabitMetresi, birimFiyat: getYukleniciFiyati('A.07', 6400), toplamFiyat: Math.round(rabitMetresi * getYukleniciFiyati('A.07', 6400)) },
      { siraNo: 3, pozNo: 'A.09', tarif: 'Her Derinlikte Parsel Bacası İmalatı (Stabilize Dolgulu)', birim: 'metre', miktar: parselBacasiMetre, birimFiyat: getYukleniciFiyati('A.09', 4800), toplamFiyat: Math.round(parselBacasiMetre * getYukleniciFiyati('A.09', 4800)) },
      { siraNo: 4, pozNo: 'A.35', tarif: 'Parke Taşı, Adi Kaldırım ve Blokaj Sökülmesi', birim: 'm2', miktar: Math.round(bPrk * 3.0), birimFiyat: getYukleniciFiyati('A.35', 150), toplamFiyat: Math.round(Math.round(bPrk * 3.0) * getYukleniciFiyati('A.35', 150)) },
      { siraNo: 5, pozNo: 'A.37', tarif: 'Asfalt Kesilmesi ve Sökülmesi', birim: 'm3', miktar: Math.round(bacaAsfHacim), birimFiyat: getYukleniciFiyati('A.37', 1400), toplamFiyat: Math.round(bacaAsfHacim * getYukleniciFiyati('A.37', 1400)) },
      { siraNo: 6, pozNo: 'A.39', tarif: 'İksalı Hendek Kazısı Yapılması', birim: 'm3', miktar: Math.round(bacaKazisi), birimFiyat: getYukleniciFiyati('A.39', 800), toplamFiyat: Math.round(bacaKazisi * getYukleniciFiyati('A.39', 800)) },
      { siraNo: 7, pozNo: 'A.41', tarif: 'Stabilize Malzeme İle Dolgu Yapılması', birim: 'm3', miktar: Math.round(bacaStabilize), birimFiyat: getYukleniciFiyati('A.41', 900), toplamFiyat: Math.round(bacaStabilize * getYukleniciFiyati('A.41', 900)) },
      { siraNo: 8, pozNo: 'A.43', tarif: 'Mevcut Parke Taşlar ile Yol Kaplaması Yapılması', birim: 'm2', miktar: Math.round(bPrk * 3.0), birimFiyat: getYukleniciFiyati('A.43', 350), toplamFiyat: Math.round(Math.round(bPrk * 3.0) * getYukleniciFiyati('A.43', 350)) },
      { siraNo: 9, pozNo: 'A.46', tarif: 'C20/25 Hazır Beton Hazırlanması ve Dökülmesi', birim: 'm3', miktar: Math.round(bacaBeton), birimFiyat: getYukleniciFiyati('A.46', 2700), toplamFiyat: Math.round(bacaBeton * getYukleniciFiyati('A.46', 2700)) },
      { siraNo: 10, pozNo: 'A.47', tarif: 'Kazı Moloz Nakli', birim: 'ton', miktar: Math.round(bacaNakil), birimFiyat: getYukleniciFiyati('A.47', 220), toplamFiyat: Math.round(bacaNakil * getYukleniciFiyati('A.47', 220)) },
      { siraNo: 11, pozNo: 'A.49', tarif: 'Noktasal GİS Projelendirme Bedeli', birim: 'Adet', miktar: gisNokta, birimFiyat: getYukleniciFiyati('A.49', 390), toplamFiyat: Math.round(gisNokta * getYukleniciFiyati('A.49', 390)) },
    ];

    const araToplamKanal = kanalItems.reduce((acc, curr) => acc + curr.toplamFiyat, 0);
    const araToplamBaca = bacaItems.reduce((acc, curr) => acc + curr.toplamFiyat, 0);
    const genelToplam = araToplamKanal + araToplamBaca;

    return {
      kanalItems,
      bacaItems,
      araToplamKanal,
      araToplamBaca,
      genelToplam,
      genelToplamFormatted: genelToplam.toLocaleString('tr-TR') + '-TL',
      kanalPozTarif,
      kanalCapStr: `Ø${cap}mm MBB`,
    };
  }, [data.girdi, kanalPozNo, bilgilerPozList]);

  // Generate HTML for Olur Yazısı (Sayfa 1)
  const getOlurYazisiHtml = () => `
    <div style="font-family: Arial, sans-serif; font-size: 10.5pt; color: #000; line-height: 1.35; padding: 10px;">
      <!-- Antet -->
      <table style="width: 100%; border: none; margin-bottom: 25px; border-collapse: collapse;">
        <tr>
          <td style="width: 70px; vertical-align: top; text-align: left; border: none;">
            <div style="font-size: 9pt; font-weight: bold; color: #1e3a8a; text-align: center; border: 1.5px solid #1e3a8a; border-radius: 50%; width: 55px; height: 55px; display: flex; align-items: center; justify-content: center;">
              İBB
            </div>
          </td>
          <td style="text-align: center; vertical-align: top; border: none;">
            <div style="font-weight: bold; font-size: 11pt; line-height: 1.25;">
              <div>${data.kurumBaslik1}</div>
              <div>${data.kurumBaslik2}</div>
              <div>${data.kurumBaslik3}</div>
              <div style="margin-top: 4px;">${data.daireBaskanligi}</div>
            </div>
          </td>
          <td style="width: 70px; vertical-align: top; text-align: right; border: none;">
            <div style="font-size: 14pt; font-weight: bold; color: #0284c7; text-align: right;">
              İSKİ
            </div>
          </td>
        </tr>
      </table>

      <!-- Sayı, Konu & Tarih -->
      <table style="width: 100%; border: none; margin-bottom: 30px; border-collapse: collapse; font-size: 10.5pt;">
        <tr>
          <td style="border: none; width: 60%; vertical-align: top;">
            <div><b>Sayı</b> : ${data.ebysNo}</div>
            <div style="margin-top: 4px;"><b>Konu</b> : ${data.konu}</div>
          </td>
          <td style="border: none; width: 40%; text-align: right; vertical-align: top;">
            <b>${data.tarih}</b>
          </td>
        </tr>
      </table>

      <!-- Makam -->
      <div style="text-align: center; font-weight: bold; font-size: 11.5pt; margin: 30px 0 20px 0; letter-spacing: 0.5px;">
        ${data.hitapMakam}
      </div>

      <!-- Paragraf 1 -->
      <p style="text-indent: 32px; text-align: justify; margin: 0 0 14px 0;">
        ${data.subeMudurlugu} mesuliyet sahasında bulunan ${data.ilce} İlçesi, ${data.girdi.mahalle} Mahallesi, ${data.girdi.sokak} Sokakta yer alan atıksu hattının, ekli gerekçe raporunda belirtilen sebepler doğrultusunda yenilenmesine ihtiyaç duyulmaktadır. Söz konusu hatta yaklaşık ${data.girdi.uzunluk} mt atıksu hattı yenileme imalatı yapılması Müdürlüğümüzce uygun mütalaa edilmektedir.
      </p>

      <!-- Paragraf 2 -->
      <p style="text-indent: 32px; text-align: justify; margin: 0 0 14px 0;">
        Makamınızca da uygun görülmesi halinde yukarıda açıklanan söz konusu imalatın “<b>${data.isinAdi}</b>” kapsamında yüklenici <b>${data.firmaAdi}</b> firmasına yaptırılması hususunu;
      </p>

      <p style="text-indent: 32px; margin: 0 0 20px 0;">
        Olurlarınıza arz ederim.
      </p>

      <!-- Keşif Bilgileri Özet -->
      <div style="margin: 20px 0 12px 0; line-height: 1.4;">
        <b>Yapılacak İmalatın Keşif Bilgileri:</b><br/>
        İşin Nevi : ${data.isinNevi}<br/>
        Döşenecek Borunun Boyu / Çapı / Cinsi : ${data.girdi.uzunluk} mt / ${hesaplananMaliyet.kanalCapStr}<br/>
        Adres : ${data.girdi.mahalle} Mahallesi ${data.girdi.sokak} Sokak<br/>
        Yaklaşık Maliyet : ${hesaplananMaliyet.genelToplamFormatted}
      </div>

      <!-- 7 Sütunlu Resmi Tablo -->
      <table style="width: 100%; border-collapse: collapse; margin: 18px 0 35px 0; font-size: 9pt; border: 1px solid #000;">
        <thead>
          <tr style="background-color: #ffffff; text-align: left;">
            <th style="border: 1px solid #000; padding: 5px; width: 22%;">Yapılacak İmalatın Keşif Bilgileri</th>
            <th style="border: 1px solid #000; padding: 5px; text-align: center; width: 13%;">İmalatın Keşifteki Toplam Miktarı</th>
            <th style="border: 1px solid #000; padding: 5px; text-align: center; width: 13%;">Hakedişe Bağlanan İmalatın Miktarı</th>
            <th style="border: 1px solid #000; padding: 5px; text-align: center; width: 14%;">İş Programına Göre Yapılması Gereken İmalat Yüzdesi</th>
            <th style="border: 1px solid #000; padding: 5px; text-align: center; width: 12%;">Yapılması İstenilen İmalatın Miktarı</th>
            <th style="border: 1px solid #000; padding: 5px; text-align: center; width: 13%;">Hakedişe Bağlanan İmalatın Yüzdesi</th>
            <th style="border: 1px solid #000; padding: 5px; text-align: center; width: 13%;">Yapıldıktan Sonraki İmalatın Yüzdesi</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="border: 1px solid #000; padding: 5px; font-weight: bold;">Sözleşme Toplamı</td>
            <td style="border: 1px solid #000; padding: 5px; text-align: center;">${tableCalculations.sozlesmeKesifFormatted}</td>
            <td style="border: 1px solid #000; padding: 5px; text-align: center;">${tableCalculations.sozlesmeBaglananFormatted}</td>
            <td style="border: 1px solid #000; padding: 5px; text-align: center;">% ${tableCalculations.sozlesmeBeklenenPct}</td>
            <td style="border: 1px solid #000; padding: 5px; text-align: center;">${yapilmasiIstenilen} mt</td>
            <td style="border: 1px solid #000; padding: 5px; text-align: center;">% ${tableCalculations.sozlesmeBaglananPct}</td>
            <td style="border: 1px solid #000; padding: 5px; text-align: center;">% ${tableCalculations.sozlesmeSonrakiPct}</td>
          </tr>
          <tr>
            <td style="border: 1px solid #000; padding: 5px; font-weight: bold;">${data.subeMudurlugu}</td>
            <td style="border: 1px solid #000; padding: 5px; text-align: center;">${tableCalculations.subeKesifFormatted}</td>
            <td style="border: 1px solid #000; padding: 5px; text-align: center;">${tableCalculations.subeBaglananFormatted}</td>
            <td style="border: 1px solid #000; padding: 5px; text-align: center;">% ${tableCalculations.subeBeklenenPct}</td>
            <td style="border: 1px solid #000; padding: 5px; text-align: center;">${yapilmasiIstenilen} mt</td>
            <td style="border: 1px solid #000; padding: 5px; text-align: center;">% ${tableCalculations.subeBaglananPct}</td>
            <td style="border: 1px solid #000; padding: 5px; text-align: center;">% ${tableCalculations.subeSonrakiPct}</td>
          </tr>
        </tbody>
      </table>

      <!-- İmza: Şube Müdürü -->
      <table style="width: 100%; border: none; margin-top: 25px; margin-bottom: 40px; border-collapse: collapse;">
        <tr>
          <td style="width: 55%; border: none;"></td>
          <td style="width: 45%; text-align: center; border: none;">
            <div style="font-weight: bold; font-size: 11pt;">${data.subeMudurAd}</div>
            <div style="font-size: 10pt;">${data.subeMudurUnvan}</div>
          </td>
        </tr>
      </table>

      <!-- OLUR: Daire Başkanı -->
      <div style="text-align: center; margin-top: 45px; margin-bottom: 50px;">
        <div style="font-weight: bold; font-size: 11.5pt; letter-spacing: 1px; margin-bottom: 4px;">OLUR</div>
        <div style="font-weight: bold; font-size: 11pt;">${data.daireBaskanAd}</div>
        <div style="font-size: 10pt;">${data.daireBaskanUnvan}</div>
      </div>

      <!-- Ekler Listesi -->
      <div style="font-size: 10pt; margin-top: 40px; margin-bottom: 25px; line-height: 1.35;">
        <b>Ek:</b><br/>
        ${data.ek1}<br/>
        ${data.ek2}<br/>
        ${data.ek3}<br/>
        ${data.ek4}
      </div>

      <!-- Footer -->
      <div style="font-size: 8.5pt; color: #dc2626; text-align: center; margin-top: 30px; margin-bottom: 5px;">
        Bu belge, güvenli elektronik imza ile imzalanmıştır.
      </div>
      <hr style="border: none; border-top: 1px solid #000; margin: 4px 0 10px 0;" />

      <table style="width: 100%; border: none; font-size: 8pt; color: #1e293b; line-height: 1.3; border-collapse: collapse;">
        <tr>
          <td style="width: 60%; vertical-align: top; border: none; padding: 0;">
            <div>${data.merkezAdres}</div>
            <div>Telefon No.: Faks No:${data.faksNo}</div>
            <div>e-posta:${data.eposta} İnternet Adresi:${data.webAdres}</div>
            <div>Kep Adresi:${data.kepAdresi}</div>
          </td>
          <td style="width: 40%; text-align: right; vertical-align: top; border: none; padding: 0;">
            <div>Bilgi İçin: <b>${data.bilgiIcinAd}</b></div>
            <div>${data.bilgiIcinUnvan}</div>
            <div>Telefon No.: ${data.bilgiIcinTelefon}</div>
          </td>
        </tr>
      </table>
    </div>
  `;

  // Generate HTML for Ek-1: Atıksu Kanalı Yaklaşık Maliyet Hesabı (Cetvel)
  const getEk1MaliyetHesabiHtml = () => `
    <div style="font-family: Arial, sans-serif; font-size: 9.5pt; color: #000; line-height: 1.3; padding: 10px;">
      <!-- Başlık Çerçevesi -->
      <div style="border: 1px solid #000; text-align: center; font-weight: bold; font-size: 10.5pt; padding: 6px; margin-bottom: 2px;">
        ${data.isinAdi}
      </div>
      <div style="border: 1px solid #000; text-align: center; font-weight: bold; font-size: 10pt; padding: 5px; margin-bottom: 2px;">
        ${data.firmaAdi}
      </div>
      <div style="border: 1px solid #000; text-align: center; font-weight: bold; font-size: 11pt; padding: 5px; margin-bottom: 4px; background-color: #f8fafc;">
        ATIKSU KANALI YAKLAŞIK MALİYET HESABI
      </div>

      <!-- İlçe / Mahalle / Cadde Bilgileri Tablosu -->
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 8px; border: 1px solid #000;">
        <tr>
          <td style="border: 1px solid #000; width: 18%; font-weight: bold; padding: 4px;">İLÇE</td>
          <td style="border: 1px solid #000; width: 32%; padding: 4px; font-weight: bold;">${data.ilce.toUpperCase()}</td>
          <td style="border: 1px solid #000; width: 50%; font-style: italic; text-align: right; padding: 4px;" rowspan="3">
            ${data.kaziDerinligiNotu}
          </td>
        </tr>
        <tr>
          <td style="border: 1px solid #000; font-weight: bold; padding: 4px;">MAHALLE</td>
          <td style="border: 1px solid #000; padding: 4px; font-weight: bold;">${data.girdi.mahalle.toUpperCase()}</td>
        </tr>
        <tr>
          <td style="border: 1px solid #000; font-weight: bold; padding: 4px;">CADDE / SOKAK</td>
          <td style="border: 1px solid #000; padding: 4px; font-weight: bold;">${data.girdi.sokak.toUpperCase()}</td>
        </tr>
      </table>

      <!-- 1. BÖLÜM: ATIKSU KANALI İMALATI -->
      <div style="border: 1px solid #000; border-bottom: none; text-align: center; font-weight: bold; padding: 5px; background-color: #f1f5f9; font-size: 10pt;">
        ATIKSU KANALI İMALATI
      </div>
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 9pt;">
        <thead>
          <tr style="background-color: #e2e8f0; font-weight: bold; text-align: center;">
            <th style="border: 1px solid #000; width: 6%; padding: 4px;">SIRA NO</th>
            <th style="border: 1px solid #000; width: 9%; padding: 4px;">POZ NO</th>
            <th style="border: 1px solid #000; width: 43%; text-align: left; padding: 4px;">TARİF</th>
            <th style="border: 1px solid #000; width: 9%; padding: 4px;">BİRİM</th>
            <th style="border: 1px solid #000; width: 10%; padding: 4px;">MİKTAR</th>
            <th style="border: 1px solid #000; width: 11%; padding: 4px;">BİRİM FİYAT</th>
            <th style="border: 1px solid #000; width: 12%; padding: 4px;">TOPLAM FİYAT</th>
          </tr>
        </thead>
        <tbody>
          ${hesaplananMaliyet.kanalItems.map((k) => `
            <tr>
              <td style="border: 1px solid #000; text-align: center; padding: 3px;">${k.siraNo}</td>
              <td style="border: 1px solid #000; text-align: center; font-weight: bold; padding: 3px;">${k.pozNo}</td>
              <td style="border: 1px solid #000; padding: 3px 6px;">${k.tarif}</td>
              <td style="border: 1px solid #000; text-align: center; padding: 3px;">${k.birim}</td>
              <td style="border: 1px solid #000; text-align: center; font-weight: bold; padding: 3px;">${k.miktar.toLocaleString('tr-TR')}</td>
              <td style="border: 1px solid #000; text-align: right; padding: 3px 6px;">${k.birimFiyat.toLocaleString('tr-TR')}</td>
              <td style="border: 1px solid #000; text-align: right; font-weight: bold; padding: 3px 6px;">${k.toplamFiyat.toLocaleString('tr-TR')}</td>
            </tr>
          `).join('')}
          <tr style="background-color: #f8fafc; font-weight: bold;">
            <td colspan="6" style="border: 1px solid #000; text-align: right; padding: 5px 8px; font-size: 9.5pt;">ARA TOPLAM</td>
            <td style="border: 1px solid #000; text-align: right; padding: 5px 8px; font-size: 10pt; color: #0f172a;">
              ${hesaplananMaliyet.araToplamKanal.toLocaleString('tr-TR')}
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 2. BÖLÜM: MUAYENE BACASI, RABİT VE PARSEL BACASI İMALATI -->
      <div style="border: 1px solid #000; border-bottom: none; border-top: 2px solid #000; text-align: center; font-weight: bold; padding: 5px; margin-top: 10px; background-color: #f1f5f9; font-size: 10pt;">
        MUAYENE BACASI, RABİT VE PARSEL BACASI İMALATI
      </div>
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; font-size: 9pt;">
        <thead>
          <tr style="background-color: #e2e8f0; font-weight: bold; text-align: center;">
            <th style="border: 1px solid #000; width: 6%; padding: 4px;">SIRA NO</th>
            <th style="border: 1px solid #000; width: 9%; padding: 4px;">POZ NO</th>
            <th style="border: 1px solid #000; width: 43%; text-align: left; padding: 4px;">TARİF</th>
            <th style="border: 1px solid #000; width: 9%; padding: 4px;">BİRİM</th>
            <th style="border: 1px solid #000; width: 10%; padding: 4px;">MİKTAR</th>
            <th style="border: 1px solid #000; width: 11%; padding: 4px;">BİRİM FİYAT</th>
            <th style="border: 1px solid #000; width: 12%; padding: 4px;">TOPLAM FİYAT</th>
          </tr>
        </thead>
        <tbody>
          ${hesaplananMaliyet.bacaItems.map((b) => `
            <tr>
              <td style="border: 1px solid #000; text-align: center; padding: 3px;">${b.siraNo}</td>
              <td style="border: 1px solid #000; text-align: center; font-weight: bold; padding: 3px;">${b.pozNo}</td>
              <td style="border: 1px solid #000; padding: 3px 6px;">${b.tarif}</td>
              <td style="border: 1px solid #000; text-align: center; padding: 3px;">${b.birim}</td>
              <td style="border: 1px solid #000; text-align: center; font-weight: bold; padding: 3px;">${b.miktar.toLocaleString('tr-TR')}</td>
              <td style="border: 1px solid #000; text-align: right; padding: 3px 6px;">${b.birimFiyat.toLocaleString('tr-TR')}</td>
              <td style="border: 1px solid #000; text-align: right; font-weight: bold; padding: 3px 6px;">${b.toplamFiyat.toLocaleString('tr-TR')}</td>
            </tr>
          `).join('')}
          <tr style="background-color: #f8fafc; font-weight: bold;">
            <td colspan="6" style="border: 1px solid #000; text-align: right; padding: 5px 8px; font-size: 9.5pt;">ARA TOPLAM</td>
            <td style="border: 1px solid #000; text-align: right; padding: 5px 8px; font-size: 10pt; color: #0f172a;">
              ${hesaplananMaliyet.araToplamBaca.toLocaleString('tr-TR')}
            </td>
          </tr>
        </tbody>
      </table>

      <!-- GENEL TOPLAM SATIRI -->
      <table style="width: 100%; border-collapse: collapse; margin-top: 10px; border: 1.5px solid #000;">
        <tr style="background-color: #ffffff; font-weight: bold;">
          <td style="border: none; text-align: right; padding: 7px 12px; font-size: 10.5pt; width: 75%;">
            GENEL TOPLAM
          </td>
          <td style="border: 1.5px solid #000; text-align: right; padding: 7px 12px; font-size: 11pt; color: #b91c1c; width: 25%; background-color: #f8fafc;">
            ${hesaplananMaliyet.genelToplam.toLocaleString('tr-TR')}
          </td>
        </tr>
      </table>

      <!-- İMZALAR (MÜHENDİS & ŞEF) -->
      <table style="width: 100%; border: none; margin-top: 40px; margin-bottom: 25px; border-collapse: collapse;">
        <tr>
          <td style="width: 50%; text-align: center; border: none; vertical-align: top;">
            <div style="font-weight: bold; font-size: 10.5pt;">${data.maliyetMuhendisAd}</div>
            <div style="font-size: 9.5pt; color: #334155;">${data.maliyetMuhendisUnvan}</div>
          </td>
          <td style="width: 50%; text-align: center; border: none; vertical-align: top;">
            <div style="font-weight: bold; font-size: 10.5pt;">${data.maliyetSefAd}</div>
            <div style="font-size: 9.5pt; color: #334155;">${data.maliyetSefUnvan}</div>
          </td>
        </tr>
      </table>
    </div>
  `;

  // Generate HTML for Ek-2: Teknik Gerekçeli Rapor
  const getGerekceRaporuHtml = () => {
    const rawText = (data.gerekceRaporuText || '').trim();

    // Convert raw text into well-formatted official report HTML
    const formattedParagraphs = !rawText
      ? `
        <div style="margin: 40px 0; text-align: center; padding: 35px 25px; background-color: #f8fafc; border: 2px dashed #94a3b8; border-radius: 10px;">
          <div style="font-weight: bold; font-size: 12pt; color: #1e3a8a; margin-bottom: 8px;">
            TEKNİK GEREKÇELİ RAPOR HENÜZ OLUŞTURULMADI
          </div>
          <div style="font-size: 10pt; color: #475569; max-width: 520px; margin: 0 auto; line-height: 1.55;">
            Yukarıdaki özet kutusuna saha tespitlerinizi veya arıza notlarınızı yazıp <b>"Yapay Zeka ile Gerekçe Raporu Oluştur"</b> butonuna basınız.<br/>
            Yapay zeka, yazdığınız metindeki tüm yazım hatalarını düzelterek resmi 4 maddelik teknik raporu otomatik olarak buraya dolduracaktır.
          </div>
        </div>
      `
      : rawText
          .split('\n')
          .map((line: string) => {
            const trimmed = line.trim();
            if (!trimmed) return '<div style="height: 8px;"></div>';
            if (trimmed.startsWith('TEKNİK GEREKÇELİ RAPOR')) {
              return `<div style="text-align: center; font-weight: bold; font-size: 12.5pt; margin-bottom: 16px; letter-spacing: 0.5px; text-decoration: underline;">${trimmed}</div>`;
            }
            if (trimmed.startsWith('Konu:')) {
              return `<div style="font-weight: bold; font-size: 10.5pt; margin-bottom: 14px; background-color: #f1f5f9; padding: 6px 10px; border-left: 4px solid #1e3a8a;">${trimmed}</div>`;
            }
            if (/^\d+\.\s+/.test(trimmed)) {
              return `<div style="font-weight: bold; font-size: 11pt; margin-top: 14px; margin-bottom: 6px; color: #0f172a; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px;">${trimmed}</div>`;
            }
            if (trimmed.startsWith('•') || trimmed.startsWith('-')) {
              return `<div style="margin-left: 20px; text-indent: -12px; margin-bottom: 5px; font-size: 10pt; line-height: 1.45;">• ${trimmed.replace(/^[•\-]\s*/, '')}</div>`;
            }
            if (trimmed.includes('___')) {
              return `<hr style="border: none; border-top: 1px dashed #94a3b8; margin: 12px 0;" />`;
            }
            return `<p style="text-indent: 28px; text-align: justify; margin: 0 0 9px 0; font-size: 10pt; line-height: 1.5;">${trimmed}</p>`;
          })
          .join('');

    return `
      <div style="font-family: Arial, sans-serif; font-size: 10pt; color: #000; line-height: 1.4; padding: 10px;">
        <!-- Sadece Tarih (Başlığın Üstünde) -->
        <div style="text-align: right; font-weight: bold; font-size: 10pt; margin-bottom: 25px;">
          Tarih: ${data.tarih}
        </div>

        <!-- Rapor Metni (TEKNİK GEREKÇELİ RAPOR Başlığı İle Başlar) -->
        <div style="margin: 0 0 35px 0;">
          ${formattedParagraphs}
        </div>

        <!-- İmzalar: Kontrol Mühendisi & Su ve Kanal İşleri Şefi -->
        <table style="width: 100%; border: none; margin-top: 45px; margin-bottom: 25px; border-collapse: collapse;">
          <tr>
            <td style="width: 50%; text-align: center; border: none; vertical-align: top;">
              <div style="font-weight: bold; font-size: 10.5pt;">${data.maliyetMuhendisAd}</div>
              <div style="font-size: 9.5pt; color: #334155;">${data.maliyetMuhendisUnvan}</div>
            </td>
            <td style="width: 50%; text-align: center; border: none; vertical-align: top;">
              <div style="font-weight: bold; font-size: 10.5pt;">${data.maliyetSefAd}</div>
              <div style="font-size: 9.5pt; color: #334155;">${data.maliyetSefUnvan}</div>
            </td>
          </tr>
        </table>
      </div>
    `;
  };

  const activeExportHtml = useMemo(() => {
    if (activeDocumentView === 'olur') return getOlurYazisiHtml();
    if (activeDocumentView === 'ek1') return getEk1MaliyetHesabiHtml();
    if (activeDocumentView === 'ek2') return getGerekceRaporuHtml();
    return `
      ${getOlurYazisiHtml()}
      <div style="page-break-before: always; margin-top: 40px;"></div>
      ${getEk1MaliyetHesabiHtml()}
      <div style="page-break-before: always; margin-top: 40px;"></div>
      ${getGerekceRaporuHtml()}
    `;
  }, [activeDocumentView, data, tableCalculations, hesaplananMaliyet]);

  // Copy Feature
  const handleCopyToClipboard = async () => {
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        const blobHtml = new Blob([activeExportHtml], { type: 'text/html' });
        const blobPlain = new Blob([activeExportHtml.replace(/<[^>]+>/g, ' ')], { type: 'text/plain' });
        const item = new ClipboardItem({
          'text/html': blobHtml,
          'text/plain': blobPlain,
        });
        await navigator.clipboard.write([item]);
        setCopyStatus('rich');
      } else {
        await navigator.clipboard.writeText(activeExportHtml.replace(/<[^>]+>/g, ' '));
        setCopyStatus('plain');
      }
      setTimeout(() => setCopyStatus(null), 4000);
    } catch (e) {
      alert('Panoya kopyalama yapılamadı.');
    }
  };

  // Word .doc Document Download
  const handleDownloadWordDoc = () => {
    const docTitle = 
      activeDocumentView === 'ek1' ? 'Ek1_Maliyet_Hesabi' :
      activeDocumentView === 'ek2' ? 'Ek2_Gerekce_Raporu' :
      activeDocumentView === 'all' ? 'Tum_Resmi_Evraklar' :
      'Olur_Yazisi';

    const documentCompleteHtml = `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' 
      xmlns:w='urn:schemas-microsoft-com:office:word' 
      xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset='utf-8'>
  <title>${data.ebysNo} - ${docTitle}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page Section1 {
      size: 595.3pt 841.9pt; /* A4 */
      margin: 45pt 45pt 45pt 45pt;
      mso-header-margin: 35.4pt;
      mso-footer-margin: 35.4pt;
    }
    div.Section1 { page: Section1; }
    body {
      font-family: Arial, sans-serif;
      font-size: 10pt;
      color: #000000;
    }
    table {
      border-collapse: collapse;
      width: 100%;
    }
    th, td {
      border: 1px solid #000000;
      padding: 4pt;
      font-size: 8.5pt;
    }
  </style>
</head>
<body>
<div class="Section1">
  ${activeExportHtml}
</div>
</body>
</html>`;

    const blob = new Blob(['\ufeff', documentCompleteHtml], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.ebysNo}_${activeDocumentView === 'ek1' ? 'Ek1_Maliyet_Hesabi' : 'Olur_Yazisi'}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Print Window
  const handlePrintDocument = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Yazdırma penceresi açılamadı.');
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${data.ebysNo}</title>
          <meta charset="utf-8" />
          <style>
            @page {
              size: A4 portrait;
              margin: 12mm 15mm 12mm 15mm;
            }
            body {
              font-family: Arial, sans-serif;
              font-size: 9.5pt;
              color: #000;
              margin: 0;
              padding: 0;
            }
            table {
              border-collapse: collapse;
              width: 100%;
            }
            th, td {
              border: 1px solid #000;
              font-size: 8pt;
              padding: 3.5px;
            }
            @media print {
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          ${activeExportHtml}
          <script>
            window.onload = function() {
              setTimeout(() => {
                window.print();
              }, 250);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const g = data.girdi || DEFAULT_OLUR_DATA.girdi;

  return (
    <div className="flex flex-col gap-6">
      
      {/* Top Banner & Export Actions */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-950 text-white rounded-2xl p-5 shadow-lg border border-slate-700/60 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-blue-600/40 rounded-xl border border-blue-400/30 text-blue-300">
              <FileSignature className="w-6 h-6" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black tracking-tight text-white">
                  Olur Sayfası & Otomatik Maliyet Hesabı
                </h2>
                <span className="bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Otomatik Hesaplama
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Sadece soldaki basit formu doldurun; tüm maliyet cetveli, birim fiyatlar ve resmi Olur Yazısı otomatik hesaplanır.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <button
            onClick={handleCopyToClipboard}
            className={`px-4 py-2.5 rounded-xl font-black text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer ${
              copyStatus === 'rich'
                ? 'bg-emerald-500 text-white ring-2 ring-emerald-300 scale-105'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white hover:scale-102 ring-2 ring-emerald-400/70 animate-pulse'
            }`}
            title="Biçimlendirilmiş Word/HTML metnini panoya kopyalar; PDF metin editörüne veya Word belgenize doğrudan (Ctrl+V) yapıştırabilirsiniz"
          >
            {copyStatus === 'rich' ? (
              <>
                <Check className="w-4 h-4 text-white" />
                <span>KOPYALANDI! (Ctrl+V Yapın)</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-emerald-100" />
                <span>Word / PDF Editörüne Kopyala</span>
              </>
            )}
          </button>

          <button
            onClick={handleDownloadWordDoc}
            className="px-3.5 py-2.5 rounded-xl font-bold text-xs bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            title="Microsoft Word (.doc) olarak indirir"
          >
            <Download className="w-3.5 h-3.5 text-blue-200" />
            <span>Word Olarak İndir (.doc)</span>
          </button>

          <button
            onClick={handlePrintDocument}
            className="px-3 py-2.5 rounded-xl font-bold text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 flex items-center gap-1.5 transition-all cursor-pointer"
            title="Yazdırır veya PDF olarak kaydeder"
          >
            <Printer className="w-3.5 h-3.5 text-slate-400" />
            <span>Yazdır / PDF</span>
          </button>
        </div>
      </div>

      {/* Copy Alert Banner */}
      {copyStatus && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-xl flex items-center justify-between text-xs font-semibold shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              Resmi belge tablosu ve biçimlendirmesiyle panoya kopyalandı! <b>Microsoft Word, Adobe Acrobat PDF yazı editörü veya EBYS sisteminize doğrudan (Ctrl + V)</b> tuşlarına basarak yapıştırabilirsiniz.
            </span>
          </div>
          <span className="text-[11px] bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded font-mono font-bold">
            Ctrl + V
          </span>
        </div>
      )}

      {/* Main Grid: Left Clean Form (User Screenshot) / Right Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN (COL 4): SADECE KULLANICININ GİRECEĞİ TEMİZ FORM (GÖRSELİN AYNISI) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          
          {/* USER SCREENSHOT EXACT FORM CARD */}
          <div className="bg-white rounded-2xl border-2 border-slate-800 shadow-md p-5 flex flex-col gap-4">
            
            <div className="border-b-2 border-slate-800 pb-2 flex items-center justify-between">
              <div>
                <h3 className="font-black text-slate-900 text-sm tracking-tight uppercase">
                  İmalat Veri Girişi
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">
                  Değerleri girin, tüm hesaplamalar otomatik yapılsın
                </p>
              </div>
              <span className="bg-blue-100 text-blue-900 text-[10px] font-black px-2 py-0.5 rounded border border-blue-300">
                GİRİŞ FORMU
              </span>
            </div>

            {/* Exact Table 1 from Screenshot */}
            <div className="border border-black rounded-lg overflow-hidden shadow-2xs">
              <table className="w-full text-xs border-collapse">
                <tbody>
                  <tr className="border-b border-black">
                    <td className="w-1/2 p-2 font-bold bg-slate-100 border-r border-black text-slate-800">İlçe</td>
                    <td className="w-1/2 p-1">
                      <select
                        disabled={isViewer}
                        value={data.ilce}
                        onChange={(e) => {
                          const dist = e.target.value;
                          setData((prev) => ({
                            ...prev,
                            ilce: dist,
                            subeMudurlugu: `${dist} Şube Müdürlüğü`,
                            subeMudurUnvan: `${dist} Şube Müdürü V.`,
                          }));
                        }}
                        className="w-full px-2 py-1 font-black text-indigo-950 bg-white focus:bg-amber-50 focus:outline-none cursor-pointer"
                      >
                        <option value="Gaziosmanpaşa">Gaziosmanpaşa</option>
                        <option value="Arnavutköy">Arnavutköy</option>
                        <option value="Sultangazi">Sultangazi</option>
                      </select>
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="w-1/2 p-2 font-bold bg-slate-50 border-r border-black text-slate-800">Mahalle</td>
                    <td className="w-1/2 p-1">
                      <input
                        type="text"
                        disabled={isViewer}
                        value={g.mahalle}
                        onChange={(e) => updateGirdi('mahalle', e.target.value)}
                        placeholder="SARIGÖL"
                        className="w-full px-2 py-1 font-bold text-slate-900 uppercase focus:bg-amber-50 focus:outline-none"
                      />
                    </td>
                  </tr>
                  <tr className="border-b-2 border-black">
                    <td className="p-2 font-bold bg-slate-50 border-r border-black text-slate-800">Sokak</td>
                    <td className="p-1">
                      <input
                        type="text"
                        disabled={isViewer}
                        value={g.sokak}
                        onChange={(e) => updateGirdi('sokak', e.target.value)}
                        placeholder="DEREYOLU"
                        className="w-full px-2 py-1 font-bold text-slate-900 uppercase focus:bg-amber-50 focus:outline-none"
                      />
                    </td>
                  </tr>

                  <tr className="border-b border-black">
                    <td className="p-2 font-bold bg-slate-50 border-r border-black text-slate-800">Kanal Çap</td>
                    <td className="p-1">
                      <select
                        disabled={isViewer}
                        value={g.kanalCap}
                        onChange={(e) => updateGirdi('kanalCap', parseInt(e.target.value, 10) || 300)}
                        className="w-full px-2 py-1 font-bold text-blue-900 bg-white focus:bg-amber-50 focus:outline-none"
                      >
                        <option value={300}>300 (Ø300mm MBB)</option>
                        <option value={400}>400 (Ø400mm MBB)</option>
                        <option value={500}>500 (Ø500mm MBB)</option>
                      </select>
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2 font-bold bg-slate-50 border-r border-black text-slate-800">Uzunluk</td>
                    <td className="p-1">
                      <input
                        type="number"
                        disabled={isViewer}
                        value={g.uzunluk || ''}
                        onChange={(e) => updateGirdi('uzunluk', parseFloat(e.target.value) || 0)}
                        placeholder="60"
                        className="w-full px-2 py-1 font-black text-blue-800 text-center focus:bg-amber-50 focus:outline-none"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2 font-bold bg-slate-50 border-r border-black text-slate-800">Asfalt</td>
                    <td className="p-1">
                      <input
                        type="number"
                        disabled={isViewer}
                        value={g.asfalt || ''}
                        onChange={(e) => updateGirdi('asfalt', parseFloat(e.target.value) || 0)}
                        placeholder="60"
                        className="w-full px-2 py-1 font-bold text-slate-900 text-center focus:bg-amber-50 focus:outline-none"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2 font-bold bg-slate-50 border-r border-black text-slate-800">Parke</td>
                    <td className="p-1">
                      <input
                        type="number"
                        disabled={isViewer}
                        value={g.parke || ''}
                        onChange={(e) => updateGirdi('parke', parseFloat(e.target.value) || 0)}
                        placeholder=""
                        className="w-full px-2 py-1 font-bold text-slate-900 text-center focus:bg-amber-50 focus:outline-none"
                      />
                    </td>
                  </tr>
                  <tr className="border-b-2 border-black">
                    <td className="p-2 font-bold bg-slate-50 border-r border-black text-slate-800">Stabilize</td>
                    <td className="p-1">
                      <input
                        type="number"
                        disabled={isViewer}
                        value={g.stabilize || ''}
                        onChange={(e) => updateGirdi('stabilize', parseFloat(e.target.value) || 0)}
                        placeholder=""
                        className="w-full px-2 py-1 font-bold text-slate-900 text-center focus:bg-amber-50 focus:outline-none"
                      />
                    </td>
                  </tr>

                  {/* Baca Adedi Section */}
                  <tr className="border-b border-black bg-slate-200">
                    <td colSpan={2} className="p-1.5 text-center font-black text-slate-900 tracking-wide">
                      Baca Adedi
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2 font-bold bg-slate-50 border-r border-black text-slate-800">Asfalt</td>
                    <td className="p-1">
                      <input
                        type="number"
                        disabled={isViewer}
                        value={g.bacaAsfalt || ''}
                        onChange={(e) => updateGirdi('bacaAsfalt', parseFloat(e.target.value) || 0)}
                        placeholder="2"
                        className="w-full px-2 py-1 font-black text-purple-900 text-center focus:bg-amber-50 focus:outline-none"
                      />
                    </td>
                  </tr>
                  <tr className="border-b border-black">
                    <td className="p-2 font-bold bg-slate-50 border-r border-black text-slate-800">Parke</td>
                    <td className="p-1">
                      <input
                        type="number"
                        disabled={isViewer}
                        value={g.bacaParke || ''}
                        onChange={(e) => updateGirdi('bacaParke', parseFloat(e.target.value) || 0)}
                        placeholder=""
                        className="w-full px-2 py-1 font-bold text-slate-900 text-center focus:bg-amber-50 focus:outline-none"
                      />
                    </td>
                  </tr>
                  <tr className="border-b-2 border-black">
                    <td className="p-2 font-bold bg-slate-50 border-r border-black text-slate-800">Stabilize</td>
                    <td className="p-1">
                      <input
                        type="number"
                        disabled={isViewer}
                        value={g.bacaStabilize || ''}
                        onChange={(e) => updateGirdi('bacaStabilize', parseFloat(e.target.value) || 0)}
                        placeholder=""
                        className="w-full px-2 py-1 font-bold text-slate-900 text-center focus:bg-amber-50 focus:outline-none"
                      />
                    </td>
                  </tr>

                  {/* Rabıt Adedi Section */}
                  <tr>
                    <td className="p-2 font-bold bg-slate-50 border-r border-black text-slate-800">Rabıt Adedi</td>
                    <td className="p-1">
                      <input
                        type="number"
                        disabled={isViewer}
                        value={g.rabitAdedi || ''}
                        onChange={(e) => updateGirdi('rabitAdedi', parseFloat(e.target.value) || 0)}
                        placeholder="10"
                        className="w-full px-2 py-1 font-black text-emerald-900 text-center focus:bg-amber-50 focus:outline-none"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Otomatik Hesaplanan Canlı Sonuç Kartı */}
            <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white p-4 rounded-xl shadow-xs flex flex-col gap-2">
              <div className="text-[10px] text-slate-300 uppercase tracking-wider font-bold">
                Otomatik Hesaplanan Maliyet:
              </div>
              <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono tracking-tight">
                {hesaplananMaliyet.genelToplamFormatted}
              </div>
              <div className="flex justify-between items-center text-[10px] text-slate-300 pt-2 border-t border-slate-700">
                <span>Kanal İmalatı: <b>{hesaplananMaliyet.araToplamKanal.toLocaleString('tr-TR')} ₺</b></span>
                <span>Baca & Rabıt: <b>{hesaplananMaliyet.araToplamBaca.toLocaleString('tr-TR')} ₺</b></span>
              </div>
            </div>

            {/* Gelişmiş Ayarlar Aç/Kapat Butonu (Evrak No, Tarih, İmzalar) */}
            <button
              type="button"
              onClick={() => setShowAdvanceSettings(!showAdvanceSettings)}
              className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center justify-between p-2 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <span>Evrak No, Tarih ve İmzalar (İsteğe Bağlı)</span>
              {showAdvanceSettings ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {/* Gelişmiş Ayarlar Alanı */}
            {showAdvanceSettings && (
              <div className="flex flex-col gap-2.5 p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs animate-in fade-in">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">EBYS No:</label>
                    <input
                      type="text"
                      disabled={isViewer}
                      value={data.ebysNo}
                      onChange={(e) => setData((p) => ({ ...p, ebysNo: e.target.value }))}
                      className="w-full px-2 py-1 text-[11px] font-mono border border-slate-300 rounded bg-white"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-0.5">
                      <label className="text-[10px] font-bold text-slate-600 block">Tarih:</label>
                      <button
                        type="button"
                        onClick={() => setData((p) => ({ ...p, tarih: getBugunkuTarih() }))}
                        className="text-[9px] text-blue-600 hover:text-blue-800 underline font-bold cursor-pointer"
                        title="Bugünün güncel tarihini atar"
                      >
                        Bugün Yap
                      </button>
                    </div>
                    <input
                      type="text"
                      disabled={isViewer}
                      value={data.tarih}
                      onChange={(e) => setData((p) => ({ ...p, tarih: e.target.value }))}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Şube Müdürü:</label>
                    <input
                      type="text"
                      disabled={isViewer}
                      value={data.subeMudurAd}
                      onChange={(e) => setData((p) => ({ ...p, subeMudurAd: e.target.value }))}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-0.5">Daire Başkanı:</label>
                    <input
                      type="text"
                      disabled={isViewer}
                      value={data.daireBaskanAd}
                      onChange={(e) => setData((p) => ({ ...p, daireBaskanAd: e.target.value }))}
                      className="w-full px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Reset */}
            <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-xs text-slate-400">
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Girdi değerlerini varsayılana sıfırlamak istiyor musunuz?')) {
                    setData(DEFAULT_OLUR_DATA);
                  }
                }}
                disabled={isViewer}
                className="hover:text-rose-600 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Sıfırla</span>
              </button>
              <span className="text-[10px] text-slate-400 font-mono">Otomatik Çıktı</span>
            </div>
          </div>

          {/* AI TEKNİK GEREKÇELİ RAPOR KARTI */}
          <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 text-white rounded-2xl p-5 shadow-md border-2 border-indigo-700/60 flex flex-col gap-3.5">
            <div className="flex items-center justify-between border-b border-indigo-800/60 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-indigo-500/30 rounded-lg text-indigo-300">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <h4 className="text-xs sm:text-sm font-black text-white uppercase tracking-tight">
                    Teknik Gerekçeli Rapor
                  </h4>
                  <p className="text-[10px] text-indigo-200">
                    Özet yazın, yapay zeka resmi 4 maddelik raporu oluştursun
                  </p>
                </div>
              </div>
              <span className="text-[9px] bg-purple-500/30 text-purple-200 px-2 py-0.5 rounded-full font-bold border border-purple-400/40 uppercase">
                Gemini AI
              </span>
            </div>

            {/* Saha Özeti Giriş Kutusu */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                <span>Saha Durumu / Sorun Özeti:</span>
              </div>
              <textarea
                rows={3}
                value={aiOzet}
                onChange={(e) => setAiOzet(e.target.value)}
                placeholder="Örn: Hatta borular kırılmış, kanal tıkalı su basıyor, 80m hat kot kurtarmadığı için derinden yenilenmeli..."
                className="w-full text-xs p-2.5 rounded-xl bg-slate-950/80 border border-indigo-400/40 text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-400 resize-none font-sans"
              />
              <p className="text-[10px] text-indigo-300 italic">
                * Yazım veya harf hatalarınız olsa bile yapay zeka bunları resmi teknik dile düzeltir; sadece yazdığınız konuları ele alır.
              </p>
            </div>

            {/* AI Oluştur Butonu */}
            <button
              type="button"
              onClick={handleGenerateAiGerekceRaporu}
              disabled={isGeneratingRapor}
              className="w-full py-2.5 px-3 bg-gradient-to-r from-indigo-500 via-purple-600 to-indigo-600 hover:from-indigo-400 hover:to-purple-500 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 shadow-md hover:scale-[1.01] transition-all cursor-pointer disabled:opacity-50"
            >
              {isGeneratingRapor ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
                  <span>Yapay Zeka Raporu Hazırlıyor...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Yapay Zeka ile Gerekçe Raporu Oluştur</span>
                </>
              )}
            </button>

            {aiSuccessMsg && (
              <div className="text-[11px] bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 p-2 rounded-lg font-medium flex items-center gap-1.5 animate-in fade-in">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>{aiSuccessMsg}</span>
              </div>
            )}

            {aiError && (
              <div className="text-[11px] bg-rose-500/20 border border-rose-400/40 text-rose-200 p-2 rounded-lg font-medium">
                {aiError}
              </div>
            )}

            {/* Rapor Metnini Canlı Düzenleme Akordiyonu */}
            <div className="pt-2 border-t border-indigo-800/60">
              <button
                type="button"
                onClick={() => setShowGerekceEditor(!showGerekceEditor)}
                className="text-[11px] font-bold text-indigo-300 hover:text-white flex items-center justify-between w-full transition-colors cursor-pointer"
              >
                <span>Rapor Metnini Elle Düzenle</span>
                {showGerekceEditor ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {showGerekceEditor && (
                <div className="mt-2 flex flex-col gap-1.5 animate-in fade-in">
                  <textarea
                    rows={8}
                    value={data.gerekceRaporuText || ''}
                    onChange={(e) => setData((p) => ({ ...p, gerekceRaporuText: e.target.value }))}
                    className="w-full text-[11px] p-2.5 rounded-xl bg-slate-950/90 border border-slate-700 text-slate-100 font-mono leading-relaxed focus:outline-none focus:ring-1 focus:ring-indigo-400 resize-y"
                    placeholder="Teknik gerekçeli rapor metni..."
                  />
                  <p className="text-[9px] text-slate-400 italic">
                    Burada yapacağınız düzenlemeler sağdaki resmi A4 önizleme ve Word çıktısına anında yansır.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (COL 8): CANLI RESMİ BELGELER (WORD & PDF ÇIKTILARI) */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          
          {/* Document View Selector Tabs */}
          <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                onClick={() => setActiveDocumentView('olur')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  activeDocumentView === 'olur'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-blue-400" />
                <span>Olur Yazısı (Sayfa 1)</span>
              </button>

              <button
                onClick={() => setActiveDocumentView('ek1')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  activeDocumentView === 'ek1'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <TableProperties className="w-3.5 h-3.5 text-emerald-400" />
                <span>Ek-1: Maliyet Hesabı (Cetvel)</span>
              </button>

              <button
                onClick={() => setActiveDocumentView('ek2')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  activeDocumentView === 'ek2'
                    ? 'bg-indigo-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>Ek-2: Teknik Gerekçeli Rapor</span>
              </button>

              <button
                onClick={() => setActiveDocumentView('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  activeDocumentView === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Eye className="w-3.5 h-3.5 text-amber-400" />
                <span>Tüm Belgeler (Olur + Ek-1 + Ek-2)</span>
              </button>
            </div>

            <button
              onClick={handleCopyToClipboard}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer shrink-0"
              title="Açık olan belgeyi Word ve PDF editörüne yapıştırmak için panoya kopyalar"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Panoya Kopyala</span>
            </button>
          </div>

          {/* DOCUMENT PREVIEW CONTAINER */}
          <div className="bg-slate-300/80 p-4 sm:p-6 rounded-2xl border border-slate-300 shadow-inner flex flex-col items-center gap-6 overflow-x-auto">
            
            {/* ÜST KUTU: YAPAY ZEKA İLE TEKNİK GEREKÇELİ RAPOR OLUŞTURUCU */}
            {(activeDocumentView === 'ek2' || activeDocumentView === 'all') && (
              <div className="w-full max-w-[760px] bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 text-white rounded-2xl p-5 shadow-2xl border-2 border-indigo-500/80 flex flex-col gap-3.5 animate-in fade-in">
                <div className="flex items-center justify-between border-b border-indigo-800/80 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 bg-indigo-500/30 rounded-xl text-indigo-300 border border-indigo-400/30">
                      <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
                    </span>
                    <div>
                      <h4 className="text-sm font-black text-white uppercase tracking-tight flex items-center gap-2">
                        <span>Teknik Gerekçeli Rapor - Saha Durumu ve Arıza Özeti</span>
                        <span className="text-[10px] bg-purple-500/40 text-purple-200 px-2 py-0.5 rounded-full font-bold border border-purple-400/40">
                          Gemini AI
                        </span>
                      </h4>
                      <p className="text-[11px] text-indigo-200">
                        Kutuya saha notlarınızı veya taslağınızı yazın; yapay zeka imla yanlışlarını düzelterek resmi 4 maddelik teknik raporu hazırlasın.
                      </p>
                    </div>
                  </div>
                  {data.gerekceRaporuText && (
                    <button
                      type="button"
                      onClick={() => setShowGerekceEditor(!showGerekceEditor)}
                      className="text-xs font-bold text-indigo-300 hover:text-white px-3 py-1.5 rounded-lg bg-indigo-900/60 hover:bg-indigo-800 transition-colors border border-indigo-700 cursor-pointer"
                    >
                      {showGerekceEditor ? 'Düzenleyiciyi Kapat' : 'Metni Elle Düzenle'}
                    </button>
                  )}
                </div>

                {/* Saha Özeti Giriş Kutusu */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                    <span>Saha Durumu / Arıza Notları (Kendi cümlelerinizle yazabilirsiniz):</span>
                  </div>
                  <textarea
                    rows={3}
                    value={aiOzet}
                    onChange={(e) => setAiOzet(e.target.value)}
                    placeholder="Örnek: Hatta çökmeler olmuş, borular kırılmış ve tıkanmış, yağışta binaları su basıyor, 290m hat kot kurtarmadığı için derinden yenilenmeli..."
                    className="w-full text-xs p-3 rounded-xl bg-slate-950/90 border border-indigo-400/50 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none font-sans leading-relaxed"
                  />
                  <div className="text-[10px] text-indigo-300 flex items-center justify-between">
                    <span>💡 <b>Kesin Kural:</b> Yapay zeka sadece bu kutuda belirttiğiniz arızaları işler, eski hazır şablonları kullanmaz ve yazım yanlışlarını tamamen düzeltir.</span>
                  </div>
                </div>

                {/* AI Oluştur Butonu */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleGenerateAiGerekceRaporu()}
                    disabled={isGeneratingRapor}
                    className="flex-1 py-2.5 px-4 bg-gradient-to-r from-indigo-500 via-purple-600 to-indigo-600 hover:from-indigo-400 hover:to-purple-500 text-white font-black text-xs rounded-xl flex items-center justify-center gap-2 shadow-lg hover:scale-[1.01] transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isGeneratingRapor ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-white" />
                        <span>Yapay Zeka Raporu Hazırlıyor...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>Yapay Zeka ile Gerekçe Raporu Oluştur</span>
                      </>
                    )}
                  </button>

                  {data.gerekceRaporuText && (
                    <button
                      type="button"
                      onClick={handleCopyToClipboard}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-md transition-all cursor-pointer whitespace-nowrap"
                      title="Word ve PDF editörüne yapıştırmak için panoya kopyalar"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Raporu Kopyala (Ctrl+V)</span>
                    </button>
                  )}
                </div>

                {aiSuccessMsg && (
                  <div className="text-xs bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 p-2.5 rounded-xl font-medium flex items-center gap-2 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                    <span>{aiSuccessMsg}</span>
                  </div>
                )}

                {aiError && (
                  <div className="text-xs bg-rose-500/20 border border-rose-400/50 text-rose-200 p-2.5 rounded-xl font-medium">
                    {aiError}
                  </div>
                )}

                {/* Inline Düzenleyici */}
                {showGerekceEditor && (
                  <div className="mt-1 flex flex-col gap-1.5 bg-slate-900/90 p-3 rounded-xl border border-indigo-700/60 animate-in fade-in">
                    <div className="flex items-center justify-between text-[11px] font-bold text-indigo-200">
                      <span>Rapor Metnini Canlı Düzenle (Aşağıdaki A4 Çıktısına Anında Yansır):</span>
                    </div>
                    <textarea
                      rows={10}
                      value={data.gerekceRaporuText || ''}
                      onChange={(e) => setData((p) => ({ ...p, gerekceRaporuText: e.target.value }))}
                      className="w-full text-xs p-2.5 rounded-lg bg-black/70 border border-slate-700 text-slate-100 font-mono leading-relaxed focus:outline-none focus:ring-1 focus:ring-indigo-400 resize-y"
                    />
                  </div>
                )}
              </div>
            )}

            {/* VIEW 1: OLUR YAZISI (SAYFA 1) */}
            {(activeDocumentView === 'olur' || activeDocumentView === 'all') && (
              <div 
                className="w-full max-w-[760px] bg-white text-black p-8 sm:p-12 shadow-2xl border border-slate-400 rounded-xs font-sans leading-normal relative select-text"
                style={{ minHeight: '1080px' }}
                dangerouslySetInnerHTML={{ __html: getOlurYazisiHtml() }}
              />
            )}

            {/* VIEW 2: EK-1 MALİYET HESABI CETVELİ */}
            {(activeDocumentView === 'ek1' || activeDocumentView === 'all') && (
              <div 
                className="w-full max-w-[760px] bg-white text-black p-8 sm:p-10 shadow-2xl border border-slate-400 rounded-xs font-sans leading-normal relative select-text"
                style={{ minHeight: '1080px' }}
                dangerouslySetInnerHTML={{ __html: getEk1MaliyetHesabiHtml() }}
              />
            )}

            {/* VIEW 3: EK-2 TEKNİK GEREKÇELİ RAPOR */}
            {(activeDocumentView === 'ek2' || activeDocumentView === 'all') && (
              <div 
                className="w-full max-w-[760px] bg-white text-black p-8 sm:p-10 shadow-2xl border border-slate-400 rounded-xs font-sans leading-normal relative select-text"
                style={{ minHeight: '1080px' }}
                dangerouslySetInnerHTML={{ __html: getGerekceRaporuHtml() }}
              />
            )}

          </div>

        </div>
      </div>

    </div>
  );
};
