import React, { useState } from 'react';
import { useAuth, User, ALL_PAGES } from '../context/AuthContext';
import { Trash2, Edit2, Plus, Shield, ShieldCheck, Eye, Save, X } from 'lucide-react';

export const UserManagement: React.FC = () => {
  const { user, users, addUser, updateUser, deleteUser } = useAuth();
  
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState<Partial<User>>({});

  if (user?.role !== 'master' && !user?.canSeeUserManagement) {
    return (
      <div className="p-8 text-center text-rose-600 font-bold bg-white rounded-xl shadow-sm border border-rose-100">
        Bu sayfayı görüntüleme yetkiniz yok.
      </div>
    );
  }

  const PAGE_LABELS: Record<string, string> = {
    main: 'Ana Sayfa (İş Emirleri)',
    brifingMain: 'Brifing Verileri (Sayfa)',
    duplicates: 'Mükerrer Taraması',
    hakedis: 'Hakediş Bazlı',
    pozSummary: 'Mutfak (Poz İcmal)',
    gorevlendirme: 'Görevlendirme',
    bilgiler: 'Bilgiler',
    subeIlerleme: 'Şube İlerleme',
    genelIlerleme: 'Dashboard',
    genelIlerlemeTable: 'Genel İlerleme',
    olurSayfasi: 'Olur Sayfası (EBYS)',
    users: 'Kullanıcı Yönetimi'
  };

  const startEdit = (u: User) => {
    setIsEditing(u.id);
    setFormData({ ...u });
    setIsAdding(false);
  };

  const startAdd = () => {
    setIsAdding(true);
    setIsEditing(null);
    setFormData({
      name: '',
      phone: '',
      password: '',
      role: 'viewer',
      allowedPages: ['main'],
      defaultPage: 'main'
    });
  };

  const handleSave = () => {
    if (!formData.name?.trim() || !formData.phone?.trim()) return;
    
    if (isAdding) {
      const newUser: User = {
        id: `user-${Date.now()}`,
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        password: formData.password ? formData.password.trim() : '',
        role: (formData.role || 'viewer') as User['role'],
        allowedPages: formData.allowedPages && formData.allowedPages.length > 0 ? formData.allowedPages : ['main'],
        defaultPage: formData.defaultPage || 'main'
      };
      addUser(newUser);
      setIsAdding(false);
    } else if (isEditing) {
      updateUser(isEditing, {
        ...formData,
        name: formData.name?.trim(),
        phone: formData.phone?.trim(),
        password: formData.password ? formData.password.trim() : ''
      });
      setIsEditing(null);
    }
    setFormData({});
  };

  const togglePage = (page: string) => {
    setFormData(prev => {
      const current = prev.allowedPages || [];
      if (current.includes(page)) {
        return { ...prev, allowedPages: current.filter(p => p !== page) };
      } else {
        return { ...prev, allowedPages: [...current, page] };
      }
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <ShieldCheck className="w-7 h-7 text-emerald-600" />
          Kullanıcı Yönetimi
        </h2>
        {!isAdding && !isEditing && (
          <button
            onClick={startAdd}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Yeni Kullanıcı Ekle
          </button>
        )}
      </div>

      {(isAdding || isEditing) && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 mb-4 border-b border-slate-100 pb-2">
            {isAdding ? 'Yeni Kullanıcı' : 'Kullanıcı Düzenle'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-500">Ad Soyad</label>
              <input
                type="text"
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-slate-500"
                value={formData.name || ''}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-500">Telefon Numarası</label>
              <input
                type="text"
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-slate-500"
                value={formData.phone || ''}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-500">Şifre</label>
              <input
                type="text"
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-slate-500"
                value={formData.password || ''}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-500">Rol</label>
              <select
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-slate-500 bg-white"
                value={formData.role || 'viewer'}
                onChange={e => setFormData({ ...formData, role: e.target.value as User['role'] })}
                disabled={isEditing === 'master-1'} // cannot change master role
              >
                <option value="viewer">Görüntüleyici (Sadece Okur)</option>
                <option value="admin">Yönetici (Düzenleyebilir)</option>
                {formData.role === 'master' && <option value="master">Master</option>}
              </select>
            </div>
          </div>

          <div className="mb-6">
            <label className="text-xs font-bold text-slate-500 mb-2 block">Erişebildiği Sayfalar</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {ALL_PAGES.map(page => {
                // master user always gets all pages
                const isMaster = formData.id === 'master-1';
                const isSelected = isMaster || (formData.allowedPages || []).includes(page);
                return (
                  <label key={page} className={`flex items-center gap-2 p-2 border rounded-lg cursor-pointer transition-colors ${isSelected ? 'bg-slate-50 border-slate-300' : 'bg-white border-slate-100 hover:bg-slate-50'}`}>
                    <input
                      type="checkbox"
                      className="accent-slate-800"
                      checked={isSelected}
                      disabled={isMaster}
                      onChange={() => togglePage(page)}
                    />
                    <span className="text-sm font-medium text-slate-700">{PAGE_LABELS[page] || page}</span>
                  </label>
                );
              })}
            </div>
          </div>

          
          <div className="grid grid-cols-1 gap-4 mb-6 mt-4">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-slate-500">Ana Sayfa (Varsayılan Açılış)</label>
              <select
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-1 focus:ring-slate-500 bg-white"
                value={formData.defaultPage || 'main'}
                onChange={e => setFormData({ ...formData, defaultPage: e.target.value })}
              >
                {ALL_PAGES.map(page => (
                  <option key={page} value={page}>{PAGE_LABELS[page] || page}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-3 justify-end border-t border-slate-100 pt-4">
            <button
              onClick={() => { setIsAdding(false); setIsEditing(null); }}
              className="px-4 py-2 rounded-lg text-sm font-bold text-slate-600 hover:bg-slate-100 flex items-center gap-2"
            >
              <X className="w-4 h-4" />
              İptal
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 rounded-lg text-sm font-bold text-white bg-slate-800 hover:bg-slate-900 flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Kaydet
            </button>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-bold text-slate-600">Ad Soyad</th>
                <th className="px-4 py-3 font-bold text-slate-600">Telefon</th>
                <th className="px-4 py-3 font-bold text-slate-600">Şifre</th>
                <th className="px-4 py-3 font-bold text-slate-600">Rol</th>
                <th className="px-4 py-3 font-bold text-slate-600">Yetkili Sayfalar</th>
                <th className="px-4 py-3 font-bold text-slate-600 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map(u => (
                <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-4 py-3 font-semibold text-slate-800">{u.name}</td>
                  <td className="px-4 py-3 text-slate-600">{u.phone}</td>
                  <td className="px-4 py-3 text-slate-400 font-mono text-xs">{u.password || '-'}</td>
                  <td className="px-4 py-3">
                    {u.role === 'master' && <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded-md text-[10px] font-bold flex items-center w-max gap-1"><Shield className="w-3 h-3" /> Master</span>}
                    {u.role === 'admin' && <span className="bg-sky-100 text-sky-700 px-2 py-1 rounded-md text-[10px] font-bold flex items-center w-max gap-1"><ShieldCheck className="w-3 h-3" /> Yönetici</span>}
                    {u.role === 'viewer' && <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-md text-[10px] font-bold flex items-center w-max gap-1"><Eye className="w-3 h-3" /> Görüntüleyici</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {u.role === 'master' ? (
                        <span className="text-xs text-slate-500 italic">Tümü</span>
                      ) : (
                        u.allowedPages.map(p => (
                          <span key={p} className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px]">
                            {PAGE_LABELS[p] || p}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => startEdit(u)}
                        className="p-1.5 text-sky-600 hover:bg-sky-50 rounded"
                        title="Düzenle"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      {u.role !== 'master' && (
                        <button
                          onClick={() => {
                            if (window.confirm(`${u.name} kullanıcısını silmek istediğinize emin misiniz?`)) {
                              deleteUser(u.id);
                            }
                          }}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
                          title="Sil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
