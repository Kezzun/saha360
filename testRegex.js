function extractMetersFromText(text) {
  if (!text) return 0;
  let total = 0;
  const regex = /(\d+(?:[\.,]\d+)?)\s*(?:m|mt|m\.|mt\.|metre)\b/gi;
  let match;
  let iters = 0;
  while ((match = regex.exec(text)) !== null) {
    iters++;
    if(iters > 100) { console.log("INFINITE LOOP"); break; }
    const valStr = match[1].replace(',', '.');
    const val = parseFloat(valStr);
    if (!isNaN(val) && val > 0 && val < 5000) {
      total += val;
    }
  }
  return total;
}
console.log(extractMetersFromText("25 mt"));
console.log(extractMetersFromText("25 m."));
console.log(extractMetersFromText("25 m"));
