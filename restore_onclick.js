import fs from 'fs';
let code = fs.readFileSync('src/components/PozIcmalSummary.tsx', 'utf8');

const regex = /onClick=\{\(\) \=\> \{\s*\/\/ Editing disabled\, it is synced from Brifing automatically\.\s*\}\}/;
const replacement = `onClick={() => {
                                if (isViewer) return;
                                setEditingCell({ pozId: poz.id, hakedisNo: hNo, district: 'gaziosman', idx: poz.originalIndex });
                                setEditValue(String(getCellVal(poz, hNo, 'gaziosman') || ''));
                              }}`;

if (regex.test(code)) {
    code = code.replace(regex, replacement);
    code = code.replace(/title=\{isViewer \? undefined \: \"Bu değer Brifing tablosundan otomatik hesaplanır\"\}/, 'title={isViewer ? undefined : "Değeri düzenlemek için tıklayın"}');
    fs.writeFileSync('src/components/PozIcmalSummary.tsx', code);
    console.log("Restored Gaziosmanpasa onClick handler.");
} else {
    console.log("Could not find disabled onClick.");
}
