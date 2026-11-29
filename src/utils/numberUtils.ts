/**
 * Flexibly parses a number or string representation of a number in Turkish or standard format.
 * Correctly handles both dot (.) and comma (,) decimal separators for calculations.
 *
 * Examples:
 *  - "12.5" -> 12.5
 *  - "12,5" -> 12.5
 *  - "10.75" -> 10.75
 *  - "10,75" -> 10.75
 *  - "0.25" -> 0.25
 *  - "0,25" -> 0.25
 *  - "1.234,56" -> 1234.56
 *  - "1,234.56" -> 1234.56
 *  - "10.000" -> 10000
 *  - "216.416" -> 216416
 */
export const parseTurkishFloat = (val: string | number | undefined | null): number => {
  if (val === undefined || val === null) return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const str = String(val).trim();
  if (!str || str === '-' || str === '—') return 0;

  // Keep digits, minus sign, comma and dot
  let cleaned = str.replace(/[^\d.,-]/g, '');
  if (!cleaned) return 0;

  const lastDot = cleaned.lastIndexOf('.');
  const lastComma = cleaned.lastIndexOf(',');
  const lastSeparatorIndex = Math.max(lastDot, lastComma);

  if (lastSeparatorIndex === -1) {
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  }

  const afterSeparator = cleaned.substring(lastSeparatorIndex + 1);
  const beforeSeparator = cleaned.substring(0, lastSeparatorIndex);
  const hasMultipleSeparators = (cleaned.match(/[.,]/g) || []).length > 1;

  let isDecimal = true;

  if (!hasMultipleSeparators) {
    // Only one separator. If exactly 3 digits follow, it's likely a thousands separator in Turkish.
    if (afterSeparator.length === 3) {
      isDecimal = false;
    }
  } else {
    // Multiple separators. If the last one has exactly 3 digits after it AND matches the previous separator,
    // it's likely a thousands separator (e.g., "1.000.000").
    const prevSeparatorIndex = Math.max(
      beforeSeparator.lastIndexOf('.'),
      beforeSeparator.lastIndexOf(',')
    );
    if (prevSeparatorIndex !== -1) {
      const lastChar = cleaned[lastSeparatorIndex];
      const prevChar = cleaned[prevSeparatorIndex];
      if (lastChar === prevChar && afterSeparator.length === 3) {
        isDecimal = false;
      }
    }
  }

  if (isDecimal) {
    // Treat the last separator as decimal, remove all preceding separators
    const intPart = beforeSeparator.replace(/[.,]/g, '');
    const finalStr = intPart + '.' + afterSeparator;
    const num = parseFloat(finalStr);
    return isNaN(num) ? 0 : num;
  } else {
    // Treat all separators as thousands separators (remove them all)
    const finalStr = cleaned.replace(/[.,]/g, '');
    const num = parseFloat(finalStr);
    return isNaN(num) ? 0 : num;
  }
};

export const round2 = (num: number): number => {
  if (!num || isNaN(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

export const formatTurkishCurrencyInput = (val: string): string => {
  if (!val) return '';
  const str = val.trim();
  if (str === '-' || str === '—') return str;

  let intPartRaw = '';
  let decPartRaw: string | undefined = undefined;

  const hasComma = str.includes(',');
  const hasDot = str.includes('.');

  if (hasComma && hasDot) {
    const lastComma = str.lastIndexOf(',');
    const lastDot = str.lastIndexOf('.');
    if (lastComma > lastDot) {
      // 1.234,56
      intPartRaw = str.slice(0, lastComma);
      decPartRaw = str.slice(lastComma + 1);
    } else {
      // 1,234.56
      intPartRaw = str.slice(0, lastDot);
      decPartRaw = str.slice(lastDot + 1);
    }
  } else if (hasComma) {
    const parts = str.split(',');
    intPartRaw = parts[0];
    decPartRaw = parts[1];
  } else if (hasDot) {
    const parts = str.split('.');
    if (parts.length > 2) {
      intPartRaw = str;
      decPartRaw = undefined;
    } else {
      const afterDot = parts[1] || '';
      if (afterDot.length === 1 || afterDot.length === 2) {
        intPartRaw = parts[0];
        decPartRaw = parts[1];
      } else {
        intPartRaw = str;
        decPartRaw = undefined;
      }
    }
  } else {
    intPartRaw = str;
  }

  const cleanInt = intPartRaw.replace(/\D/g, '');
  if (!cleanInt && decPartRaw === undefined) return '';

  const formattedInt = cleanInt ? parseInt(cleanInt, 10).toLocaleString('tr-TR') : '0';

  if (decPartRaw !== undefined) {
    const cleanDec = decPartRaw.replace(/\D/g, '').slice(0, 4);
    return `${formattedInt},${cleanDec}`;
  }
  return formattedInt;
};

export const extractMetersFromText = (text: string): number => {
  if (!text || typeof text !== 'string') return 0;
  let total = 0;
  try {
    const unitRegex = /(\d+(?:[\.,]\d+)?)\s*(?:m|mt|m\.|mt\.|metre|metrelik|ml|m2|m3|ad|adet)\b/gi;
    let match;
    let count = 0;
    while ((match = unitRegex.exec(text)) !== null) {
      count++;
      if (count > 50) break;
      const valStr = match[1].replace(',', '.');
      const val = parseFloat(valStr);
      if (!isNaN(val) && val > 0 && val < 5000) {
        total += val;
      }
    }
    if (total > 0) return total;

    const noUnitRegex = /(?:^|\s)(\d+(?:[\.,]\d+)?)(?:\s|$)/g;
    match = null;
    count = 0;
    while ((match = noUnitRegex.exec(text)) !== null) {
      count++;
      if (count > 50) break;
      const valStr = match[1].replace(',', '.');
      const val = parseFloat(valStr);
      if (!isNaN(val) && val > 0 && val < 5000) {
        total += val;
      }
    }
    return total;
  } catch (err) {
    return 0;
  }
};

/**
 * Converts a numeric currency amount into Turkish words (e.g. for official contracts & Olur letters).
 * Example: 145750.50 -> "Yalnız Yüz Kırk Beş Bin Yedi Yüz Elli Türk Lirası Elli Kuruş"
 */
export const numberToTurkishWords = (amount: number): string => {
  if (isNaN(amount) || amount === 0) return 'Sıfır Türk Lirası';

  const ones = ['', 'Bir', 'İki', 'Üç', 'Dört', 'Beş', 'Altı', 'Yedi', 'Sekiz', 'Dokuz'];
  const tens = ['', 'On', 'Yirmi', 'Otuz', 'Kırk', 'Elli', 'Altmış', 'Yetmiş', 'Seksen', 'Doksan'];

  const convert3Digits = (num: number): string => {
    let res = '';
    const h = Math.floor(num / 100);
    const t = Math.floor((num % 100) / 10);
    const o = num % 10;
    if (h > 0) {
      if (h === 1) res += 'Yüz ';
      else res += ones[h] + ' Yüz ';
    }
    if (t > 0) res += tens[t] + ' ';
    if (o > 0) res += ones[o] + ' ';
    return res.trim();
  };

  const rounded = Math.round((Math.abs(amount) + Number.EPSILON) * 100) / 100;
  const liras = Math.floor(rounded);
  const kurus = Math.round((rounded - liras) * 100);

  const thousands = ['', 'Bin', 'Milyon', 'Milyar', 'Trilyon'];
  let tempLira = liras;
  let groupIdx = 0;
  let liraWords = '';

  if (tempLira === 0) {
    liraWords = 'Sıfır';
  } else {
    while (tempLira > 0) {
      const rem = tempLira % 1000;
      if (rem > 0) {
        let groupText = '';
        if (groupIdx === 1 && rem === 1) {
          groupText = 'Bin';
        } else {
          const c = convert3Digits(rem);
          groupText = c + (thousands[groupIdx] ? ' ' + thousands[groupIdx] : '');
        }
        liraWords = groupText + (liraWords ? ' ' + liraWords : '');
      }
      tempLira = Math.floor(tempLira / 1000);
      groupIdx++;
    }
  }

  let kurusWords = '';
  if (kurus > 0) {
    kurusWords = ' ' + convert3Digits(kurus) + ' Kuruş';
  }

  const prefix = amount < 0 ? 'Eksi ' : '';
  return `Yalnız ${prefix}${liraWords.trim()} Türk Lirası${kurusWords}`;
};
