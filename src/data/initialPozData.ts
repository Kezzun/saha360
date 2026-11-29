export interface DistrictData {
  arnavutkoy?: number;
  sultangazi?: number;
  gaziosman?: number;
  gorevlendirme?: number;
}

export interface PozRow {
  id: string;
  code?: string;
  description: string;
  hakedisData: Record<number, DistrictData>;
}

export const DEFAULT_HAKEDIS_DATES: Record<number, string> = {
  1: 'Mart 2026',
  2: 'Nisan 2026',
  3: 'Mayıs 2026',
  4: 'Haziran 2026',
  5: 'Temmuz 2026',
  6: 'Ağustos 2026',
  7: 'Eylül 2026',
  8: 'Ekim 2026',
  9: 'Kasım 2026',
  10: 'Aralık 2026',
  11: 'Ocak 2027',
  12: 'Şubat 2027',
  13: 'Mart 2027',
  14: 'Nisan 2027',
  15: 'Mayıs 2027',
  16: 'Haziran 2027',
  17: 'Temmuz 2027',
  18: 'Ağustos 2027',
  19: 'Eylül 2027',
  20: 'Ekim 2027',
  21: 'Kasım 2027',
  22: 'Aralık 2027',
  23: 'Ocak 2028',
  24: 'Şubat 2028',
};

export const INITIAL_BILGILER_POZ_LIST = [
  { id: '1', pozNo: 'A.01', pozAciklama: 'Ø300mm MBB Döşenmesi İşçiliği', toplamKesif: '17000', arnavutkoy: '10000', sultangazi: '4000', gaziosmanpasa: '3000', yukleniciFiyati: '315', iskiFiyati: '0' },
  { id: '2', pozNo: 'A.02', pozAciklama: 'Ø400mm MBB Döşenmesi İşçiliği', toplamKesif: '1050', arnavutkoy: '500', sultangazi: '350', gaziosmanpasa: '200', yukleniciFiyati: '440', iskiFiyati: '0' },
  { id: '3', pozNo: 'A.03', pozAciklama: 'Ø500mm MBB Döşenmesi İşçiliği', toplamKesif: '400', arnavutkoy: '200', sultangazi: '100', gaziosmanpasa: '100', yukleniciFiyati: '580', iskiFiyati: '0' },
];

export const INITIAL_POZ_DATA: PozRow[] = [
  { id: 'poz-1', description: 'Ø300mm MBB Döşenmesi İşçiliği', hakedisData: {} },
  { id: 'poz-2', description: 'Ø400mm MBB Döşenmesi İşçiliği', hakedisData: {} },
  { id: 'poz-3', description: 'Ø500mm MBB Döşenmesi İşçiliği', hakedisData: {} },
  { id: 'poz-4', description: 'Ø600mm MBB Döşenmesi İşçiliği', hakedisData: {} },
  { id: 'poz-5', description: 'Ø800mm BACA Kanalizasyon Borusu Döşenmesi', hakedisData: {} },
  { id: 'poz-6', description: 'Ø300mm HDPE Kanalizasyon Borusu Döşenmesi', hakedisData: {} },
  { id: 'poz-7', description: 'Ø300mm MBB ve HDPE Boru Tamiri / İyileştirmesi (Stabilize Dolgulu)', hakedisData: {} },
  { id: 'poz-8', description: 'Ø300mm MBB ile Parsel Bağlantısı Yapılması (Geri Dolgulu)', hakedisData: {} },
  { id: 'poz-9', description: 'Ø300mm MBB ile Parsel Bağlantısı Yapılması (Stabilize Dolgulu)', hakedisData: {} },
  { id: 'poz-10', description: 'Her Derinlikte Parsel Bacası İmalatı (Geri Dolgulu)', hakedisData: {} },
  { id: 'poz-11', description: 'Parsel Bacası Yükseltilmesi', hakedisData: {} },
  { id: 'poz-12', description: 'Parsel Baca Kapağının Yol Üst Seviyesine Getirilmesi', hakedisData: {} },
  { id: 'poz-13', description: 'Muayene Baca Kapağının Yol Üst Seviyesine Getirilmesi', hakedisData: {} },
  { id: 'poz-14', description: 'Parsel Bacasına Ek Ek Parçası Bağlanması (Yüklenici Malı)', hakedisData: {} },
  { id: 'poz-15', description: 'Ø100mm Font/Döküm Borularının Döşenmesi İşçiliği', hakedisData: {} },
  { id: 'poz-16', description: 'Ø150mm Font/Döküm Borularının Döşenmesi İşçiliği', hakedisData: {} },
  { id: 'poz-17', description: 'Ø200mm Font/Döküm Borularının Döşenmesi İşçiliği', hakedisData: {} },
  { id: 'poz-18', description: 'Ø250mm Font/Döküm Borularının Döşenmesi İşçiliği', hakedisData: {} },
  { id: 'poz-19', description: 'Ø300mm Font/Döküm Borularının Döşenmesi İşçiliği', hakedisData: {} },
  { id: 'poz-20', description: 'Ø300mm PE100 Boru Döşenmesi İşçiliği', hakedisData: {} },
  { id: 'poz-21', description: 'Her Çapta Vananın Yerine Konulması', hakedisData: {} },
  { id: 'poz-22', description: 'Mevcut Vananın Sökülmesi ve Yenisinin Montajı', hakedisData: {} },
  { id: 'poz-23', description: 'Yangın Hidrantı Montajı', hakedisData: {} },
  { id: 'poz-24', description: 'Mevcut Yangın Hidrantının Sökülüp Yerine Yeni Hidrantın Montajı', hakedisData: {} },
  { id: 'poz-25', description: 'Şebeke Borusu Onarımı (Nokta Kazı) (İdare Malı)', hakedisData: {} },
  { id: 'poz-26', description: 'Şebeke Borusu Onarımı (Nokta Kazı) (Yüklenici Malı)', hakedisData: {} },
  { id: 'poz-27', description: 'Vana veya Priz Bacasının Yol Üst Seviyesine Getirilmesi', hakedisData: {} },
  { id: 'poz-28', description: 'Ana Musluk (Priz) Tesis Edilmesi', hakedisData: {} },
  { id: 'poz-29', description: 'Abone Yolu Yapımı Veya Tamiri', hakedisData: {} },
  { id: 'poz-30', description: 'Şube Yolu Yapımı veya Tamiri', hakedisData: {} },
  { id: 'poz-31', description: 'Prizden Su Açma ve Kapama', hakedisData: {} },
  { id: 'poz-32', description: 'Su Sayaçlarının Sökülüp Yenisinin Takılması', hakedisData: {} },
  { id: 'poz-33', description: 'Mevcut Temiz Su ve Atıksu Sayaçlarının Sökülüp Yenisinin Takılması', hakedisData: {} },
  { id: 'poz-34', description: 'Parke Taşı, Adi Kaldırım ve Blokaj Sökülmesi', hakedisData: {} },
  { id: 'poz-35', description: 'Beton Yol Sökülmesi', hakedisData: {} },
  { id: 'poz-36', description: 'Asfalt Kaplama Kazılması', hakedisData: {} },
  { id: 'poz-37', description: 'İktisadi Hendek Kazısı Yapılması', hakedisData: {} },
  { id: 'poz-38', description: 'İksalı Hendek Kazısı Yapılması', hakedisData: {} },
  { id: 'poz-39', description: 'Toprak Sıkıştırması Yapılması', hakedisData: {} },
  { id: 'poz-40', description: 'Stabilize Malzeme İle Dolgu Yapılması', hakedisData: {} },
  { id: 'poz-41', description: 'Kazı Malzemesinden Dolgu Yapılması', hakedisData: {} },
  { id: 'poz-42', description: 'Taş Tozu Malzeme İle Dolgu Yapılması', hakedisData: {} },
  { id: 'poz-43', description: 'Robot İle Asfalt Serilmesi Ve Silindirle Sıkıştırılması', hakedisData: {} },
  { id: 'poz-44', description: 'Andezit, Granit, Bazalt veya Kuvars Taşlar İle Yol Kaplaması Yapılması', hakedisData: {} },
  { id: 'poz-45', description: 'Kazı Malzemesinin Yüklenmesi ve Dökülmesi', hakedisData: {} },
  { id: 'poz-46', description: 'Kazı Moloz Nakli', hakedisData: {} },
  { id: 'poz-47', description: 'Asfalt Nakli', hakedisData: {} },
  { id: 'poz-48', description: 'Noktasal GIS Projelendirme Bedeli', hakedisData: {} },
  { id: 'poz-49', description: '4x2 Mini Kamyonet Temizlik Aracı Kira Bedeli', hakedisData: {} },
  { id: 'poz-50', description: '14 Tonluk Kamyon Kira Bedeli', hakedisData: {} },
  { id: 'poz-51', description: 'Tıkanıklık Açma Aracı Kira Bedeli', hakedisData: {} },
  { id: 'poz-52', description: 'Tıkalı Rögarların Açılması', hakedisData: {} },
  { id: 'poz-53', description: 'Tıkalı Kanal Açılması', hakedisData: {} },
  { id: 'poz-54', description: 'Kombine Kanal Temizleme Aracı Kira Bedeli', hakedisData: {} },
  { id: 'poz-55', description: 'Vidanjör Çekimi', hakedisData: {} },
  { id: 'poz-56', description: 'Motopomp veya Dalgıç Pompa Çalıştırılması', hakedisData: {} },
  { id: 'poz-57', description: 'Kompresör Çalıştırılması', hakedisData: {} },
  { id: 'poz-58', description: 'Robot İle Asfalt Serilmesi Ve Kompaktörle Sıkıştırılması', hakedisData: {} },
];