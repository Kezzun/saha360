export interface WorkOrder {
  id: string;
  hakedisNo: string | number;
  siraNo: number;
  isemriNo: string;
  ilce?: string;
  mahalle: string;
  sokak: string;
  binaNo: string;
  kayitTarihi: string;
  cevapTarihi: string;
  cagriTuru: string;
  faaliyetKodu: string;
  faaliyetAciklamasi: string;
  konum?: string;
  foto1?: string;
  foto2?: string;
  foto3?: string;
  onaylayan: string;
  isMukerrer: boolean;
  isIptal: boolean;
  createdAt: string;
  uploadBatchId?: string;
  metre?: number;
}

export interface DuplicateGroup {
  groupKey: string;
  duplicateType: 'address' | 'isemri' | 'both';
  title: string;
  mahalle?: string;
  sokak?: string;
  binaNo?: string;
  isemriNo?: string;
  items: WorkOrder[];
  hasMultipleHakedis: boolean;
}

export type ActiveTab = 'main' | 'brifingMain' | 'duplicates' | 'hakedis' | 'pozSummary' | 'gorevlendirme' | 'upload' | 'bilgiler' | 'subeIlerleme' | 'genelIlerleme' | 'genelIlerlemeTable' | 'olurSayfasi' | 'users';
