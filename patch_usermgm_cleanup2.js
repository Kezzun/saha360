import fs from 'fs';
let code = fs.readFileSync('src/components/UserManagement.tsx', 'utf8');

const startMarker = '<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 mt-4">';
const startIndex = code.indexOf(startMarker);

const endMarker = '          <div className="flex items-center gap-3 justify-end border-t border-slate-100 pt-4">';
const endIndex = code.indexOf(endMarker, startIndex);

const newBlock = `<div className="grid grid-cols-1 gap-4 mb-6 mt-4">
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
          </div>\n` + endMarker;

code = code.substring(0, startIndex) + newBlock + code.substring(endIndex + endMarker.length);
fs.writeFileSync('src/components/UserManagement.tsx', code);
