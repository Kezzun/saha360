import fs from 'fs';
let code = fs.readFileSync('src/components/BrifingModal.tsx', 'utf8');

const match = code.match(/const activeCategories = useMemo\(\(\) => \{[\s\S]*?\}, \[filteredOrders\]\);/);
if (match) {
    console.log("Found activeCategories!");
} else {
    console.log("Not found.");
}
