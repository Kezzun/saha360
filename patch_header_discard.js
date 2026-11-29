import fs from 'fs';
let code = fs.readFileSync('src/components/Header.tsx', 'utf8');

// Move the Discard Draft button out of the user?.role !== 'viewer' block so viewers can also see it if they have a draft
code = code.replace(
  /\{user\?\.role !== 'viewer' && \(\n\s*<div className="flex items-center gap-2 bg-slate-50 p-1 rounded-xl border border-slate-200 shrink-0">\n\s*\{hasDraft && \(\n\s*<button\n\s*onClick=\{handleDiscardDraft\}\n\s*className="px-2\.5 py-1\.5 rounded-lg text-\[11px\] font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors flex items-center gap-1"\n\s*title="Yerel taslağı iptal edip son yayınlanan verileri sunucudan çeker"\n\s*>\n\s*<RefreshCw className="w-3\.5 h-3\.5" \/>\n\s*<span>Taslağı İptal Et<\/span>\n\s*<\/button>\n\s*\)\}/,
  `<div className="flex items-center gap-2 bg-slate-50 p-1 rounded-xl border border-slate-200 shrink-0">
                {hasDraft && (
                  <button
                    onClick={handleDiscardDraft}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors flex items-center gap-1"
                    title="Yerel taslağı iptal edip son yayınlanan verileri sunucudan çeker"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Taslağı İptal Et</span>
                  </button>
                )}
                {user?.role !== 'viewer' && (`
);

code = code.replace(
  /const handleDiscardDraft = \(\) => \{\n\s*if \(user\?\.role === 'viewer'\) return;/g,
  `const handleDiscardDraft = () => {`
);

fs.writeFileSync('src/components/Header.tsx', code);
