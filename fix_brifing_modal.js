import fs from 'fs';
let code = fs.readFileSync('src/components/BrifingModal.tsx', 'utf8');

// Find the start of pozStats useMemo
const startIndex = code.indexOf('const pozStats = useMemo(() => {');
const endIndex = code.indexOf('return { stats, unmatchedCount: 0, unmatchedMeters: 0, unmatchedDetails: {} };', startIndex);

if (startIndex === -1 || endIndex === -1) {
    console.error("Could not find pozStats useMemo block!");
    process.exit(1);
}

const newBlock = `const pozStats = useMemo(() => {
    let coveredMonths: string[] = [];
    
    // First, let's extract all unique months mapped by hakedisDates in chronological order
    // Because hakediş 1 to 24 are chronological, we can just grab them in order.
    const orderedMonths: string[] = [];
    for (let i = 1; i <= 24; i++) {
        const dateStr = hakedisDates?.[i] || hakedisDates?.[String(i)];
        if (dateStr && dateStr.trim() && !orderedMonths.includes(dateStr.trim())) {
            orderedMonths.push(dateStr.trim());
        }
    }

    if (!startDate && !endDate) {
      coveredMonths = [...orderedMonths];
    } else {
      const sDt = startDate ? new Date(startDate) : new Date(0);
      const eDt = endDate ? new Date(endDate) : new Date();
      
      const monthsTr = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
      let curr = new Date(sDt.getFullYear(), sDt.getMonth(), 1);
      const end = new Date(eDt.getFullYear(), eDt.getMonth(), 1);
      
      while (curr <= end) {
          coveredMonths.push(\`\${monthsTr[curr.getMonth()]} \${curr.getFullYear()}\`);
          curr.setMonth(curr.getMonth() + 1);
      }
    }

    const totalCount = Math.max((bilgilerPozList || []).length, (pozList || []).length);
    const stats = [];

    for (let idx = 0; idx < totalCount; idx++) {
      const b = (bilgilerPozList || [])[idx] || {};
      const mutfakMatch = (pozList || [])[idx] || (pozList || []).find(p => p.description?.toLowerCase() === b.pozAciklama?.toLowerCase() || p.id === \`poz-\${b.id}\`);
      
      let totalMeters = 0;

      if (mutfakMatch && mutfakMatch.hakedisData) {
         const rawCumulatives: Record<string, number> = {};
         
         // 1. Calculate raw cumulative values per month for the selected district(s)
         orderedMonths.forEach(month => {
             let monthTotal = 0;
             for (let i = 1; i <= 24; i++) {
                 const dStr = hakedisDates?.[i] || hakedisDates?.[String(i)];
                 if (dStr && dStr.trim() === month) {
                     const hData = mutfakMatch.hakedisData[i] || mutfakMatch.hakedisData[String(i)];
                     if (hData) {
                         if (districtFilter === 'all') {
                             ['arnavutkoy', 'sultangazi', 'gaziosman'].forEach(d => {
                                 const val = hData[d];
                                 if (val && !isNaN(parseFloat(val))) monthTotal += parseFloat(val);
                             });
                         } else {
                             const districtKey = districtFilter === 'gaziosmanpasa' ? 'gaziosman' : districtFilter;
                             const val = hData[districtKey];
                             if (val && !isNaN(parseFloat(val))) monthTotal += parseFloat(val);
                         }
                     }
                 }
             }
             rawCumulatives[month] = monthTotal;
         });

         // 2. Calculate net values month by month
         let maxPrev = 0;
         orderedMonths.forEach((month, index) => {
             const currentCumulative = rawCumulatives[month] || 0;
             let netValue = currentCumulative;
             
             if (index > 0) {
                 if (currentCumulative >= maxPrev && maxPrev > 0) {
                     netValue = currentCumulative - maxPrev;
                 } else if (currentCumulative > 0 && currentCumulative < maxPrev) {
                     netValue = currentCumulative;
                 }
             }
             
             if (currentCumulative > maxPrev) {
                 maxPrev = currentCumulative;
             }
             
             // 3. If this month is within the user's selected date range, add to totalMeters
             if (coveredMonths.includes(month)) {
                 totalMeters += netValue;
             }
         });
      }

      stats.push({
        pozNo: b.pozNo || (mutfakMatch?.code) || '',
        pozAciklama: b.pozAciklama || mutfakMatch?.description || 'İsimsiz Poz',
        count: 0,
        meters: totalMeters
      });
    }

    `;

const finalCode = code.substring(0, startIndex) + newBlock + code.substring(endIndex);
fs.writeFileSync('src/components/BrifingModal.tsx', finalCode);
console.log("Successfully patched BrifingModal.tsx!");
