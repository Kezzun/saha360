const { parseTurkishFloat } = require('./dist/server.cjs'); // or we can just mock it

function parse(val) {
  if (val === undefined || val === null) return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const str = String(val).trim();
  if (!str || str === '-' || str === '—') return 0;

  // Keep digits, minus sign, comma and dot
  let cleaned = str.replace(/[^\d.,-]/g, '');
  if (!cleaned) return 0;

  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  if (hasComma && hasDot) {
    const lastComma = cleaned.lastIndexOf(',');
    const lastDot = cleaned.lastIndexOf('.');
    if (lastComma > lastDot) {
      // Turkish format: 1.234,56
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // US format: 1,234.56
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    // Only comma e.g. "12,5" -> "12.5"
    cleaned = cleaned.replace(',', '.');
  } else if (hasDot) {
    const dotCount = (cleaned.match(/\./g) || []).length;
    if (dotCount > 1) {
      // Multiple dots e.g. "1.000.000" -> "1000000"
      cleaned = cleaned.replace(/\./g, '');
    } else {
      // Single dot e.g. "10.000" vs "12.5"
      const parts = cleaned.split('.');
      const afterDot = parts[1] || '';
      if (afterDot.length === 3) {
        // Thousands separator e.g. "10.000" -> "10000", "216.416" -> "216416"
        cleaned = cleaned.replace('.', '');
      }
    }
  }
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

console.log(parse("5,23"));
console.log(parse("5.23"));
console.log(parse("10.000"));
console.log(parse("34.703.261"));
console.log(parse("10,00"));

