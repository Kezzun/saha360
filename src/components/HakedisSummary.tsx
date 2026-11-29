import React, { useMemo } from 'react';
import { WorkOrder } from '../types';
import { 
  Layers, 
  FileSpreadsheet, 
  Download, 
  Calendar
} from 'lucide-react';

interface HakedisSummaryProps {
  workOrders: WorkOrder[];
  onSelectHakedisFilter: (hakedisNo: string) => void;
  onExportHakedis: (hakedisNo: string) => void;
}

export const HakedisSummary: React.FC<HakedisSummaryProps> = ({
  workOrders,
  onSelectHakedisFilter,
  onExportHakedis,
}) => {
  // Group metrics by Hakedis No
  const hakedisGroups = useMemo(() => {
    const map = new Map<string, WorkOrder[]>();

    workOrders.forEach((wo) => {
      const hNo = String(wo.hakedisNo || '').trim();
      if (!hNo || hNo === '0' || hNo === 'undefined') return;
      if (!map.has(hNo)) {
        map.set(hNo, []);
      }
      map.get(hNo)!.push(wo);
    });

    const list = Array.from(map.entries()).map(([hakedisNo, items]) => {
      const total = items.length;
      const mukerrer = items.filter((i) => i.isMukerrer).length;
      const iptal = items.filter((i) => i.isIptal).length;
      const gecerli = total - (mukerrer + iptal);

      // Date range
      const dates = items.map((i) => i.kayitTarihi).filter(Boolean);

      return {
        hakedisNo,
        total,
        mukerrer,
        iptal,
        gecerli,
        items,
        firstDate: dates[0] || '-',
        lastDate: dates[dates.length - 1] || '-',
      };
    });

    return list.sort((a, b) => Number(a.hakedisNo) - Number(b.hakedisNo));
  }, [workOrders]);

  return (
    <div className="space-y-6">
      
      {/* Header Banner */}
      <div className="bg-white border border-purple-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-purple-100 border border-purple-200 rounded-xl text-purple-700">
              <Layers className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Hakediş Dönemleri İnceleme ve Raporlama
              </h2>
              <p className="text-xs text-slate-600 mt-1 max-w-xl">
                Yüklenen tüm PDF ve belgelerdeki işler ilgili **Hakediş Numarasına** göre gruplanır. Her hakediş dönemindeki geçerli, mükerrer ve iptal iş miktarları bağımsız incelenebilir.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-center">
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Toplam Dönem</div>
              <div className="text-base font-bold text-purple-800">{hakedisGroups.length} Hakediş</div>
            </div>
            <div className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-center">
              <div className="text-[10px] text-slate-500 uppercase font-semibold">Toplam Kayıt</div>
              <div className="text-base font-bold text-emerald-700">{workOrders.length} İş</div>
            </div>
          </div>
        </div>
      </div>

      {/* Hakediş Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {hakedisGroups.map((group) => {
          const gecerliRatio = group.total > 0 ? Math.round((group.gecerli / group.total) * 100) : 0;

          return (
            <div 
              key={group.hakedisNo}
              className="bg-white border border-slate-200 hover:border-purple-300 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between"
            >
              <div>
                {/* Hakediş Card Header */}
                <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-purple-100 border border-purple-200 text-purple-800 font-bold font-mono text-base flex items-center justify-center">
                      #{group.hakedisNo}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Hakediş No: {group.hakedisNo}
                      </h3>
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        <span>Kayıt Dönemi: {group.firstDate} - {group.lastDate}</span>
                      </div>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-800 font-mono text-xs font-bold rounded-lg">
                    {group.total} İş
                  </span>
                </div>

                {/* Progress ratio bar */}
                <div className="space-y-1.5 mb-4">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600 font-medium">Geçerli İş Oranı:</span>
                    <span className="text-emerald-700 font-bold">{gecerliRatio}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden flex">
                    <div 
                      className="bg-emerald-500 h-full transition-all" 
                      style={{ width: `${(group.gecerli / group.total) * 100}%` }}
                      title={`Geçerli: ${group.gecerli}`}
                    />
                    <div 
                      className="bg-amber-400 h-full transition-all" 
                      style={{ width: `${(group.mukerrer / group.total) * 100}%` }}
                      title={`Mükerrer: ${group.mukerrer}`}
                    />
                    <div 
                      className="bg-rose-500 h-full transition-all" 
                      style={{ width: `${(group.iptal / group.total) * 100}%` }}
                      title={`İptal: ${group.iptal}`}
                    />
                  </div>
                </div>

                {/* Breakdown Stats */}
                <div className="grid grid-cols-3 gap-2 text-center mb-5">
                  <div className="bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl">
                    <div className="text-[10px] text-emerald-800 font-semibold uppercase">Geçerli</div>
                    <div className="text-base font-extrabold text-emerald-700">{group.gecerli}</div>
                  </div>

                  <div className="bg-amber-50 border border-amber-200 p-2.5 rounded-xl">
                    <div className="text-[10px] text-amber-800 font-semibold uppercase">Mükerrer</div>
                    <div className="text-base font-extrabold text-amber-900">{group.mukerrer}</div>
                  </div>

                  <div className="bg-rose-50 border border-rose-200 p-2.5 rounded-xl">
                    <div className="text-[10px] text-rose-800 font-semibold uppercase">İptal</div>
                    <div className="text-base font-extrabold text-rose-700">{group.iptal}</div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                <button
                  onClick={() => onSelectHakedisFilter(group.hakedisNo)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tabloda İncele</span>
                </button>

                <button
                  onClick={() => onExportHakedis(group.hakedisNo)}
                  className="px-3 py-1.5 bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Rapor İndir</span>
                </button>
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
};
