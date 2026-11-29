const fs = require('fs');
let code = fs.readFileSync('src/components/GorevlendirmeSummary.tsx', 'utf8');

const regex = /const handleSaveCellEdit = \(\) => \{[\s\S]*?setEditingCell\(null\);\s*\};/;

const replacement = `const handleSaveCellEdit = () => {
    if (!editingCell) return;
    
    const numValue = parseFloat(editValue.replace(/\\./g, '').replace(',', '.'));
    const finalVal = isNaN(numValue) ? 0 : numValue;

    setPozList(prev => {
      const next = [...prev];
      const targetIndex = next.findIndex(p => p.id === editingCell.pozId);
      
      if (targetIndex !== -1) {
        const newPoz = { ...next[targetIndex], hakedisData: { ...next[targetIndex].hakedisData } };
        const currentHData = newPoz.hakedisData[1] || {};
        newPoz.hakedisData[1] = { ...currentHData, gorevlendirme: finalVal };
        next[targetIndex] = newPoz;
      } else {
        const originalIndex = editingCell.idx;
        while(next.length <= originalIndex && originalIndex < bilgilerPozList.length) {
          next.push({ id: \`poz-\${next.length}\`, description: '', hakedisData: {} });
        }
        if (originalIndex < next.length) {
          const newPoz = { ...next[originalIndex], hakedisData: { ...next[originalIndex].hakedisData } };
          const currentHData = newPoz.hakedisData[1] || {};
          newPoz.hakedisData[1] = { ...currentHData, gorevlendirme: finalVal };
          next[originalIndex] = newPoz;
        }
      }
      return next;
    });

    setEditingCell(null);
  };`;

code = code.replace(regex, replacement);

fs.writeFileSync('src/components/GorevlendirmeSummary.tsx', code);
