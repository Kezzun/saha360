import fs from 'fs';
let code = fs.readFileSync('src/components/UserManagement.tsx', 'utf8');

// Update startAdd
code = code.replace(
  /allowedPages: \['main'\]\n\s*\}\);/,
  `allowedPages: ['main'],
      defaultPage: 'main',
      canSeeUserManagement: false,
      canSeeBrifing: false
    });`
);

// Update isMaster condition in togglePage mapping
code = code.replace(
  /const isMaster = formData\.role === 'master';/,
  `const isMaster = formData.id === 'master-1';`
);

const checkboxesBlock = `
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 mt-4">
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
            
            <div className="flex flex-col gap-1 justify-end">
              <label className="flex items-center gap-2 p-2 border rounded-lg cursor-pointer transition-colors bg-white border-slate-200 hover:bg-slate-50 h-[38px]">
                <input
                  type="checkbox"
                  className="accent-slate-800"
                  checked={!!formData.canSeeUserManagement}
                  disabled={formData.id === 'master-1'}
                  onChange={e => setFormData({ ...formData, canSeeUserManagement: e.target.checked })}
                />
                <span className="text-sm font-medium text-slate-700">Kullanıcı Yönetimi Menüsü Görebilir</span>
              </label>
            </div>
            
            <div className="flex flex-col gap-1 justify-end">
              <label className="flex items-center gap-2 p-2 border rounded-lg cursor-pointer transition-colors bg-white border-slate-200 hover:bg-slate-50 h-[38px]">
                <input
                  type="checkbox"
                  className="accent-slate-800"
                  checked={!!formData.canSeeBrifing}
                  disabled={formData.id === 'master-1'}
                  onChange={e => setFormData({ ...formData, canSeeBrifing: e.target.checked })}
                />
                <span className="text-sm font-medium text-slate-700">Brifing Verileri Butonu Görebilir</span>
              </label>
            </div>
          </div>
`;

// Insert after the grid of checkboxes for pages
// Let's find `<div className="flex items-center gap-3 justify-end border-t border-slate-100 pt-4">`
code = code.replace(
  /<div className="flex items-center gap-3 justify-end border-t border-slate-100 pt-4">/,
  checkboxesBlock + '\n          <div className="flex items-center gap-3 justify-end border-t border-slate-100 pt-4">'
);

fs.writeFileSync('src/components/UserManagement.tsx', code);
