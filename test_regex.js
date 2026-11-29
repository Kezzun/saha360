function extractMetersFromText(text) {
  if (!text || typeof text !== 'string') return 0;
  let total = 0;
  try {
    const unitRegex = /(\d+(?:[\.,]\d+)?)\s*(?:m|mt|m\.|mt\.|metre|metrelik|ml|m2|m3|ad|adet)\b/gi;
    let match;
    let count = 0;
    while ((match = unitRegex.exec(text)) !== null) {
      if (count++ > 50) break;
      const valStr = match[1].replace(',', '.');
      const val = parseFloat(valStr);
      if (!isNaN(val)) total += val;
    }
  } catch (e) {
    console.error('Meter parse error', e);
  }
  return total;
}
extractMetersFromText("123,45 m");
extractMetersFromText("test");
extractMetersFromText(null);
extractMetersFromText(undefined);
extractMetersFromText(123);
extractMetersFromText({});
console.log("Done");
