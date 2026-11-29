/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useFirestoreSync, publishAllToFirestore } from './lib/useFirestoreSync';
import { WorkOrder, ActiveTab } from './types';
import { INITIAL_WORK_ORDERS } from './data/initialData';
import { Header } from './components/Header';
import { WorkOrdersTable } from './components/WorkOrdersTable';
import { BrifingVerileri } from './components/BrifingVerileri';
import { DuplicateAnalysis } from './components/DuplicateAnalysis';
import { HakedisSummary } from './components/HakedisSummary';
import { PozIcmalSummary } from './components/PozIcmalSummary';
import { GorevlendirmeSummary } from './components/GorevlendirmeSummary';
import { Bilgiler } from './components/Bilgiler';
import { SubeIlerleme } from './components/SubeIlerleme';
import { GenelIlerleme } from './components/GenelIlerleme';
import { GenelIlerlemeTable } from './components/GenelIlerlemeTable';
import { PdfUploadModal } from './components/PdfUploadModal';
import { PhotoModal } from './components/PhotoModal';
import { LocationModal } from './components/LocationModal';
import { AddWorkOrderModal } from './components/AddWorkOrderModal';
import { DeleteHakedisModal } from './components/DeleteHakedisModal';
import { BrifingModal } from './components/BrifingModal';
import { useAuth } from './context/AuthContext';
import { LoginScreen } from './components/LoginScreen';
import { UserManagement } from './components/UserManagement';
import { OlurSayfasi } from './components/OlurSayfasi';
import { RotateCcw, ArrowUp, Trash2, BadgeTurkishLira } from 'lucide-react';

const EMPTY_WORK_ORDERS: WorkOrder[] = [];

export default function App() {
  const { user, logout } = useAuth();

  const [showScrollTop, setShowScrollTop] = useState(false);
  const [isDeleteHakedisModalOpen, setIsDeleteHakedisModalOpen] = useState(false);
  const [isBrifingModalOpen, setIsBrifingModalOpen] = useState(false);

  // Scroll listener for floating scroll-to-top button
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 250) {
        setShowScrollTop(true);
      } else {
        setShowScrollTop(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    

  return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const [workOrders, setWorkOrders] = useFirestoreSync<WorkOrder[]>('app_state/workOrders', EMPTY_WORK_ORDERS);
  const [brifingWorkOrders, setBrifingWorkOrders] = useFirestoreSync<WorkOrder[]>('app_state/brifingWorkOrders', EMPTY_WORK_ORDERS);


  const [activeTab, setActiveTab] = useState<ActiveTab>('subeIlerleme');

  useEffect(() => {
    if (user && user.defaultPage) {
      if ((user.defaultPage as string) === 'mutfakAdet') {
        setActiveTab('pozSummary');
      } else {
        setActiveTab(user.defaultPage as ActiveTab);
      }
    }
  }, [user?.id, user?.defaultPage]);

  const nextSiraNo = useMemo(() => {
    const max = workOrders.reduce((acc, o) => {
      const num = Number(o.siraNo);
      return !isNaN(num) && num > acc ? num : acc;
    }, 0);
    return max + 1;
  }, [workOrders]);

  const nextSiraNoBrifing = useMemo(() => {
    const max = brifingWorkOrders.reduce((acc, o) => {
      const num = Number(o.siraNo);
      return !isNaN(num) && num > acc ? num : acc;
    }, 0);
    return max + 1;
  }, [brifingWorkOrders]);

  // Modal States
  const [uploadTarget, setUploadTarget] = useState<'none' | 'main' | 'brifingMain'>('none');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<WorkOrder | null>(null);

  // Photo Lightbox state
  const [photoModalData, setPhotoModalData] = useState<{
    isOpen: boolean;
    photos: string[];
    title: string;
  }>({
    isOpen: false,
    photos: [],
    title: '',
  });

  // Location Map modal state
  const [locationModalData, setLocationModalData] = useState<{
    isOpen: boolean;
    location: string;
    addressInfo: string;
  }>({
    isOpen: false,
    location: '',
    addressInfo: '',
  });

  
  // Toggle Mükerrer status (Sarı highlight)
  const handleToggleMukerrer = (id: string) => {
    if (user?.role === 'viewer') return;
    setWorkOrders((prev) =>
      prev.map((wo) =>
        wo.id === id ? { ...wo, isMukerrer: !wo.isMukerrer } : wo
      )
    );
  };

  // Toggle İptal status (Kırmızı highlight)
  const handleToggleIptal = (id: string) => {
    if (user?.role === 'viewer') return;
    setWorkOrders((prev) =>
      prev.map((wo) =>
        wo.id === id ? { ...wo, isIptal: !wo.isIptal } : wo
      )
    );
  };

  const handleChangeMetre = (id: string, metre?: number) => {
    if (user?.role === 'viewer') return;
    setWorkOrders((prev) =>
      prev.map((wo) => (wo.id === id ? { ...wo, metre } : wo))
    );
  };

  // Delete single record
  const handleDeleteRecord = (id: string) => {
    if (user?.role === 'viewer') return;
    if (window.confirm('Bu iş emri kaydını silmek istediğinize emin misiniz?')) {
      setWorkOrders((prev) => prev.filter((wo) => wo.id !== id));
    }
  };

  // Bulk actions
  const handleBulkAction = (ids: string[], action: 'mukerrer' | 'iptal' | 'delete') => {
    if (user?.role === 'viewer') return;
    if (action === 'delete') {
      if (window.confirm(`${ids.length} adet kaydı silmek istediğinize emin misiniz?`)) {
        setWorkOrders((prev) => prev.filter((wo) => !ids.includes(wo.id)));
      }
    } else if (action === 'mukerrer') {
      setWorkOrders((prev) =>
        prev.map((wo) => (ids.includes(wo.id) ? { ...wo, isMukerrer: true } : wo))
      );
    } else if (action === 'iptal') {
      setWorkOrders((prev) =>
        prev.map((wo) => (ids.includes(wo.id) ? { ...wo, isIptal: true } : wo))
      );
    }
  };

  // Add parsed work orders from PDF upload (appends under existing records)
  const handleAddWorkOrders = (newOrders: WorkOrder[], hakedisNo: string) => {
    if (user?.role === 'viewer') return;
    setWorkOrders((prev) => [...prev, ...newOrders]);
    setActiveTab('main');

    // Notify WorkOrdersTable to reset filters so newly uploaded work orders show immediately
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('reset_table_filters', { detail: { hakedisNo } }));
    }, 50);

    // Auto-publish to Firestore so data persists and syncs to all users immediately
    setTimeout(() => {
      publishAllToFirestore().catch((err) =>
        console.warn('Auto publish error after PDF upload:', err)
      );
    }, 300);
  };

  // Save or edit manual record
  const handleSaveManualRecord = (record: WorkOrder) => {
    if (user?.role === 'viewer') return;
    setWorkOrders((prev) => {
      const exists = prev.some((w) => w.id === record.id);
      if (exists) {
        return prev.map((w) => (w.id === record.id ? record : w));
      }
      return [...prev, record];
    });
  };

  const handleToggleMukerrerBrifing = (id: string) => {
    if (user?.role === 'viewer') return;
    setBrifingWorkOrders((prev) =>
      prev.map((wo) =>
        wo.id === id ? { ...wo, isMukerrer: !wo.isMukerrer } : wo
      )
    );
  };

  const handleToggleIptalBrifing = (id: string) => {
    if (user?.role === 'viewer') return;
    setBrifingWorkOrders((prev) =>
      prev.map((wo) =>
        wo.id === id ? { ...wo, isIptal: !wo.isIptal } : wo
      )
    );
  };

  const handleChangeMetreBrifing = (id: string, metre?: number) => {
    if (user?.role === 'viewer') return;
    setBrifingWorkOrders((prev) =>
      prev.map((wo) => (wo.id === id ? { ...wo, metre } : wo))
    );
  };

  const handleDeleteRecordBrifing = (id: string) => {
    if (user?.role === 'viewer') return;
    if (window.confirm('Bu iş emri kaydını silmek istediğinize emin misiniz?')) {
      setBrifingWorkOrders((prev) => prev.filter((wo) => wo.id !== id));
    }
  };

  const handleBulkActionBrifing = (ids: string[], action: 'mukerrer' | 'iptal' | 'delete') => {
    if (user?.role === 'viewer') return;
    if (action === 'delete') {
      if (window.confirm(`${ids.length} adet kaydı silmek istediğinize emin misiniz?`)) {
        setBrifingWorkOrders((prev) => prev.filter((wo) => !ids.includes(wo.id)));
      }
    } else if (action === 'mukerrer') {
      setBrifingWorkOrders((prev) =>
        prev.map((wo) => (ids.includes(wo.id) ? { ...wo, isMukerrer: true } : wo))
      );
    } else if (action === 'iptal') {
      setBrifingWorkOrders((prev) =>
        prev.map((wo) => (ids.includes(wo.id) ? { ...wo, isIptal: true } : wo))
      );
    }
  };

  const handleAddWorkOrdersBrifing = (newOrders: WorkOrder[], hakedisNo: string) => {
    if (user?.role === 'viewer') return;
    setBrifingWorkOrders((prev) => [...prev, ...newOrders]);
    setActiveTab('brifingMain');
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('reset_table_filters', { detail: { hakedisNo } }));
    }, 50);
    setTimeout(() => {
      publishAllToFirestore().catch((err) =>
        console.warn('Auto publish error after PDF upload:', err)
      );
    }, 300);
  };

  const handleSaveManualRecordBrifing = (record: WorkOrder) => {
    if (user?.role === 'viewer') return;
    setBrifingWorkOrders((prev) => {
      const exists = prev.some((w) => w.id === record.id);
      if (exists) {
        return prev.map((w) => (w.id === record.id ? record : w));
      }
      return [...prev, record];
    });
  };

  // Export to PDF Format with Printable Document
  const handleExportPDF = (specificHakedisNo?: string) => {
    const listToExport = specificHakedisNo
      ? workOrders.filter((w) => String(w.hakedisNo) === specificHakedisNo)
      : workOrders;

    if (listToExport.length === 0) {
      alert('Dışa aktarılacak kayıt bulunamadı.');
      return;
    }

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    const rowsHtml = listToExport.map((item, idx) => `
      <tr style="${item.isIptal ? 'background-color: #ffe4e6;' : item.isMukerrer ? 'background-color: #fef3c7;' : ''}">
        <td style="padding: 6px; border: 1px solid #cbd5e1; text-align: center;">${idx + 1}</td>
        <td style="padding: 6px; border: 1px solid #cbd5e1; text-align: center;"><b>${item.hakedisNo}</b></td>
        <td style="padding: 6px; border: 1px solid #cbd5e1; text-align: center;"><b>${item.siraNo}</b></td>
        <td style="padding: 6px; border: 1px solid #cbd5e1; font-weight: bold;">${item.isemriNo}</td>
        <td style="padding: 6px; border: 1px solid #cbd5e1;">${item.mahalle}</td>
        <td style="padding: 6px; border: 1px solid #cbd5e1;">${item.sokak} No:${item.binaNo}</td>
        <td style="padding: 6px; border: 1px solid #cbd5e1;">${item.kayitTarihi}</td>
        <td style="padding: 6px; border: 1px solid #cbd5e1;"><b>${item.faaliyetKodu}</b> - ${item.cagriTuru}</td>
        <td style="padding: 6px; border: 1px solid #cbd5e1;">${item.faaliyetAciklamasi}</td>
        <td style="padding: 6px; border: 1px solid #cbd5e1;">${item.konum ? `<a href="${item.konum.startsWith('http') ? item.konum : 'https://maps.google.com/?q='+encodeURIComponent(item.konum)}" target="_blank">Harita Konumu</a>` : '-'}</td>
        <td style="padding: 6px; border: 1px solid #cbd5e1;">${[item.foto1, item.foto2, item.foto3].filter(Boolean).map((f, i) => `<a href="${f}" target="_blank">Foto ${i+1}</a>`).join(', ') || '-'}</td>
        <td style="padding: 6px; border: 1px solid #cbd5e1;">${item.onaylayan}</td>
        <td style="padding: 6px; border: 1px solid #cbd5e1; text-align: center; font-weight: bold;">${item.isIptal ? 'İPTAL' : item.isMukerrer ? 'MÜKERRER' : 'GEÇERLİ'}</td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>İş Emri & Hakediş Raporu - PDF</title>
          <meta charset="utf-8" />
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; font-size: 10px; padding: 15px; color: #0f172a; }
            .header-bar { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 15px; }
            h1 { font-size: 18px; margin: 0; color: #0f172a; font-weight: bold; }
            .meta { font-size: 11px; color: #475569; }
            table { width: 100%; border-collapse: collapse; font-size: 10px; }
            th { background-color: #0f172a; color: #ffffff; padding: 8px 5px; font-size: 9px; text-transform: uppercase; border: 1px solid #0f172a; }
            td { word-break: break-word; }
            tr:nth-child(even) { background-color: #f8fafc; }
            @media print {
              @page { size: A4 landscape; margin: 8mm; }
              body { padding: 0; }
            }
          </style>
        </head>
        <body>
          <div class="header-bar">
            <div>
              <h1>İş Emri & Hakediş Portalı — PDF Raporu</h1>
              <div class="meta">Canlı Sistem Veri Çıktısı | ${specificHakedisNo ? `Hakediş No: ${specificHakedisNo} | ` : ''}Tarih: ${new Date().toLocaleDateString('tr-TR')}</div>
            </div>
            <div class="meta" style="text-align: right;">
              <b>Toplam Kayıt:</b> ${listToExport.length} Adet
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>HAKEDİŞ</th>
                <th>SIRA NO</th>
                <th>İŞEMRİ NO</th>
                <th>MAHALLE</th>
                <th>SOKAK / BİNA NO</th>
                <th>KAYIT TARİHİ</th>
                <th>ÇAĞRI / FAALİYET KODU</th>
                <th>FAALİYET AÇIKLAMASI</th>
                <th>KONUM</th>
                <th>FOTOĞRAFLAR</th>
                <th>ONAYLAYAN</th>
                <th>DURUM</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
          <script>
            window.onload = function() {
              setTimeout(() => {
                window.print();
              }, 200);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Delete all work orders belonging to a specific Hakedis No
  const handleDeleteHakedis = (hakedisNo: string) => {
    if (user?.role === 'viewer') return;
    const targetStr = String(hakedisNo ?? '').trim();
    if (!targetStr) return;

    const targetNum = Number(targetStr);
    const targetDigits = targetStr.replace(/\D+/g, '');

    setWorkOrders((prev) => {
      return prev.filter((wo) => {
        if (wo.hakedisNo === undefined || wo.hakedisNo === null) return true;
        const itemStr = String(wo.hakedisNo).trim();
        if (itemStr === targetStr) return false;

        const itemNum = Number(itemStr);
        if (!isNaN(targetNum) && !isNaN(itemNum) && targetNum === itemNum) return false;

        const itemDigits = itemStr.replace(/\D+/g, '');
        if (targetDigits && itemDigits && targetDigits === itemDigits) return false;

        return true;
      });
    });

    // Auto-publish to Firestore so change persists to all users
    setTimeout(() => {
      publishAllToFirestore().catch((err) =>
        console.warn('Auto publish error after deleting hakedis:', err)
      );
    }, 100);
  };

  const handleDeleteHakedisBrifing = (hakedisNo: string) => {
    if (user?.role === 'viewer') return;
    const targetStr = String(hakedisNo ?? '').trim();
    if (!targetStr) return;

    const targetNum = Number(targetStr);
    const targetDigits = targetStr.replace(/\D+/g, '');

    setBrifingWorkOrders((prev) => {
      return prev.filter((wo) => {
        if (wo.hakedisNo === undefined || wo.hakedisNo === null) return true;
        const itemStr = String(wo.hakedisNo).trim();
        if (itemStr === targetStr) return false;

        const itemNum = Number(itemStr);
        if (!isNaN(targetNum) && !isNaN(itemNum) && targetNum === itemNum) return false;

        const itemDigits = itemStr.replace(/\D+/g, '');
        if (targetDigits && itemDigits && targetDigits === itemDigits) return false;

        return true;
      });
    });

    // Auto-publish to Firestore so change persists to all users
    setTimeout(() => {
      publishAllToFirestore().catch((err) =>
        console.warn('Auto publish error after deleting hakedis:', err)
      );
    }, 100);
  };

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-emerald-500 selection:text-white">
      
      {/* Top Header Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab === 'upload') {
            setUploadTarget('main');
          } else {
            setActiveTab(tab);
          }
        }}
        workOrders={workOrders}
        brifingWorkOrders={brifingWorkOrders}
        onOpenBrifingModal={() => setIsBrifingModalOpen(true)}
      />

      {/* Main View Container */}
      <main id="app-page-content" className="max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Tab Content Renderer */}
        {activeTab === 'main' && (
          <WorkOrdersTable
            workOrders={workOrders}
            onToggleMukerrer={handleToggleMukerrer}
            onToggleIptal={handleToggleIptal}
            onDeleteRecord={handleDeleteRecord}
            onOpenPhotoModal={(photos, title) =>
              setPhotoModalData({ isOpen: true, photos, title })
            }
            onOpenLocationModal={(location, addressInfo) =>
              setLocationModalData({ isOpen: true, location, addressInfo })
            }
            onEditRecord={(record) => {
              setEditingRecord(record);
              setIsAddModalOpen(true);
            }}
            onBulkAction={handleBulkAction}
            onOpenUpload={() => setUploadTarget('main')}
            onChangeMetre={handleChangeMetre}
          />
        )}

        {activeTab === 'brifingMain' && (
          <BrifingVerileri />
        )}

        {activeTab === 'duplicates' && (
          <DuplicateAnalysis
            workOrders={workOrders}
            onToggleMukerrer={handleToggleMukerrer}
            onToggleIptal={handleToggleIptal}
            onOpenPhotoModal={(photos, title) =>
              setPhotoModalData({ isOpen: true, photos, title })
            }
            onEditRecord={(record) => {
              setEditingRecord(record);
              setIsAddModalOpen(true);
            }}
            onOpenUpload={() => setUploadTarget('main')}
            onExportExcel={() => handleExportPDF()}
          />
        )}

        {activeTab === 'hakedis' && (
          <HakedisSummary
            workOrders={workOrders}
            onSelectHakedisFilter={() => {
              setActiveTab('main');
            }}
            onExportHakedis={(hakedisNo) => handleExportPDF(hakedisNo)}
          />
        )}

        {activeTab === 'pozSummary' && (
          <PozIcmalSummary />
        )}

        {activeTab === 'gorevlendirme' && (
          <GorevlendirmeSummary />
        )}

        {activeTab === 'bilgiler' && (
          <Bilgiler />
        )}

        {activeTab === 'subeIlerleme' && (
          <SubeIlerleme />
        )}

        {activeTab === 'genelIlerleme' && (
          <GenelIlerleme />
        )}

        {activeTab === 'genelIlerlemeTable' && (
          <GenelIlerlemeTable />
        )}

        {activeTab === 'olurSayfasi' && (
          <OlurSayfasi />
        )}

        {activeTab === 'users' && (
          <UserManagement />
        )}

        {/* Global Clear / Hakediş Delete Footer */}
        <div className="mt-12 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-medium text-slate-600 text-xs">
            <BadgeTurkishLira className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>© 2026 Ömer FURUNCU Tüm hakları saklıdır.</span>
          </div>
          {activeTab === 'main' && workOrders.length > 0 && user?.role !== 'viewer' && (
            <button
              onClick={() => setIsDeleteHakedisModalOpen(true)}
              className="flex items-center gap-1.5 text-rose-600 hover:text-rose-800 font-bold transition-colors bg-rose-50 border border-rose-200 hover:border-rose-300 px-3 py-1.5 rounded-xl shadow-2xs shrink-0"
              title="Seçilen hakediş numarasına ait tüm iş emirlerini siler"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
              <span>Hakedişteki İşleri Sil</span>
            </button>
          )}
        </div>

      </main>

      {/* PDF Upload Modal */}
      <PdfUploadModal
        isOpen={uploadTarget !== 'none'}
        onClose={() => setUploadTarget('none')}
        existingOrders={uploadTarget === 'brifingMain' ? brifingWorkOrders : workOrders}
        onAddWorkOrders={uploadTarget === 'brifingMain' ? handleAddWorkOrdersBrifing : handleAddWorkOrders}
      />

      {/* Photo Lightbox Modal */}
      <PhotoModal
        isOpen={photoModalData.isOpen}
        onClose={() => setPhotoModalData((prev) => ({ ...prev, isOpen: false }))}
        photos={photoModalData.photos}
        title={photoModalData.title}
      />

      {/* Location Map Modal */}
      <LocationModal
        isOpen={locationModalData.isOpen}
        onClose={() => setLocationModalData((prev) => ({ ...prev, isOpen: false }))}
        location={locationModalData.location}
        addressInfo={locationModalData.addressInfo}
      />

      {/* Add/Edit Work Order Modal */}
      <AddWorkOrderModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingRecord(null);
        }}
        onSave={activeTab === 'brifingMain' ? handleSaveManualRecordBrifing : handleSaveManualRecord}
        editRecord={editingRecord}
        nextSiraNo={activeTab === 'brifingMain' ? nextSiraNoBrifing : nextSiraNo}
      />

      {/* Delete Hakediş Modal */}
      <DeleteHakedisModal
        isOpen={isDeleteHakedisModalOpen}
        onClose={() => setIsDeleteHakedisModalOpen(false)}
        workOrders={activeTab === 'brifingMain' ? (brifingWorkOrders || []) : workOrders}
        onDeleteHakedis={activeTab === 'brifingMain' ? handleDeleteHakedisBrifing : handleDeleteHakedis}
      />

      {/* Brifing Modal */}
      <BrifingModal
        isOpen={isBrifingModalOpen}
        onClose={() => setIsBrifingModalOpen(false)}
        workOrders={brifingWorkOrders || []}
      />

      {/* Floating Scroll-to-Top Button */}
      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-6 right-6 z-50 bg-emerald-600 hover:bg-emerald-700 text-white p-3.5 rounded-full shadow-2xl hover:shadow-emerald-600/40 transition-all duration-300 flex items-center justify-center hover:scale-110 active:scale-95 border-2 border-white/80"
          title="Sayfa Başına Dön (En Üste Çık)"
          aria-label="En Üste Çık"
        >
          <ArrowUp className="w-6 h-6 stroke-[2.5]" />
        </button>
      )}

    </div>
  );
}
