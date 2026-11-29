import fs from 'fs';
let code = fs.readFileSync('src/components/UserManagement.tsx', 'utf8');

// The block we added last time looks like:
// <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 mt-4">
// ...
// <span className="text-sm font-medium text-slate-700">Brifing Verileri Butonu Görebilir</span>
// </label>
// </div>
// </div>

const startMarker = '<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 mt-4">';
const startIndex = code.indexOf(startMarker);
if (startIndex !== -1) {
    const endMarker = '</div>\n          <div className="flex items-center gap-3 justify-end border-t border-slate-100 pt-4">';
    const endIndex = code.indexOf(endMarker, startIndex);
    
    if (endIndex !== -1) {
        // Just replace with the dropdown only
        const newBlock = `<div className="grid grid-cols-1 md:grid-cols-1 gap-4 mb-6 mt-4">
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
          `;
          
        code = code.substring(0, startIndex) + newBlock + code.substring(endIndex);
        fs.writeFileSync('src/components/UserManagement.tsx', code);
        console.log('patched');
    } else {
        console.log('end index not found');
    }
} else {
    console.log('start index not found');
}
