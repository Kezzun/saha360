import fs from 'fs';
let code = fs.readFileSync('src/components/BrifingVerileri.tsx', 'utf8');

const oldLogic = `      if (mutfakMatch && mutfakMatch.hakedisData) {
         orderedMonths.forEach(month => {
             let monthTotal = 0;
             for (let i = 1; i <= 24; i++) {
                 const dStr = hakedisDates?.[i] || hakedisDates?.[String(i)];
                 if (dStr && dStr.trim() === month) {
                     const hData = mutfakMatch.hakedisData[i] || mutfakMatch.hakedisData[String(i)];
                     if (hData) {
                         const val = hData['gaziosman'];
                         if (val && !isNaN(parseFloat(val))) {
                             monthTotal += parseFloat(val);
                         }
                     }
                 }
             }
             districtData[month] = monthTotal;
             totalForPoz += monthTotal;
         });
      }`;

const newLogic = `      if (mutfakMatch && mutfakMatch.hakedisData) {
         const rawCumulatives = {};
         
         // 1. Calculate raw value for each month
         orderedMonths.forEach(month => {
             let monthTotal = 0;
             for (let i = 1; i <= 24; i++) {
                 const dStr = hakedisDates?.[i] || hakedisDates?.[String(i)];
                 if (dStr && dStr.trim() === month) {
                     const hData = mutfakMatch.hakedisData[i] || mutfakMatch.hakedisData[String(i)];
                     if (hData) {
                         const val = hData['gaziosman'];
                         if (val && !isNaN(parseFloat(val))) {
                             monthTotal += parseFloat(val);
                         }
                     }
                 }
             }
             rawCumulatives[month] = monthTotal;
         });

         // 2. Calculate net values
         let maxPrev = 0;
         orderedMonths.forEach((month, index) => {
             const currentCumulative = rawCumulatives[month] || 0;
             let netValue = currentCumulative;
             
             if (index > 0) {
                 if (currentCumulative >= maxPrev && maxPrev > 0) {
                     netValue = currentCumulative - maxPrev;
                 } else if (currentCumulative > 0 && currentCumulative < maxPrev) {
                     // Rule: "bu kural sonraki ay önceki aydan büyükse hep geçerlidir."
                     // So if it is smaller, we don't subtract.
                     netValue = currentCumulative;
                 }
             }
             
             // Update maxPrev for the next iteration (only if current is valid and > 0)
             if (currentCumulative > maxPrev) {
                 maxPrev = currentCumulative;
             }
             
             districtData[month] = netValue;
             totalForPoz += netValue;
         });
      }`;

code = code.replace(oldLogic, newLogic);
fs.writeFileSync('src/components/BrifingVerileri.tsx', code);
