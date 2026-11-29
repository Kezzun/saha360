import { WorkOrder } from '../types';

/**
 * Cleans date string by stripping out time strings like 00:54:51, 14:30:00, or T12:00:00
 */
export function cleanDateOnly(dateStr?: string): string {
  if (!dateStr || !dateStr.trim()) return '-';
  let cleaned = dateStr.trim();
  // Remove time patterns like 00:54:51 or 00:54 or 12:30:00
  cleaned = cleaned.replace(/\b\d{1,2}[:.]\d{2}([:.]\d{2})?\b/gi, '').trim();
  // Clean up any trailing/leading space, T, dash or comma
  cleaned = cleaned.replace(/[\s,T-]+$/, '').replace(/^[\s,T-]+/, '').trim();
  return cleaned || dateStr.trim();
}

/**
 * Normalizes text for Turkish case-insensitive and character-insensitive search matching.
 */
export function normalizeTurkish(text: string): string {
  if (!text) return '';
  return text
    .replace(/İ/g, 'i')
    .replace(/I/g, 'ı')
    .replace(/ı/g, 'i')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .toLowerCase()
    .trim();
}

/**
 * Parses a Turkish or standard formatted date string (e.g. DD.MM.YYYY, DD/MM/YYYY, YYYY-MM-DD)
 */
export function parseTurkishDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const cleanStr = dateStr.trim();
  
  // Match DD.MM.YYYY or DD/MM/YYYY
  const dmyMatch = cleanStr.match(/^(\d{1,2})[\.\/](\d{1,2})[\.\/](\d{4})/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10) - 1;
    const year = parseInt(dmyMatch[3], 10);
    return new Date(year, month, day);
  }

  // Match YYYY-MM-DD
  const ymdMatch = cleanStr.match(/^(\d{4})[\.\/-](\d{1,2})[\.\/-](\d{1,2})/);
  if (ymdMatch) {
    const year = parseInt(ymdMatch[1], 10);
    const month = parseInt(ymdMatch[2], 10) - 1;
    const day = parseInt(ymdMatch[3], 10);
    return new Date(year, month, day);
  }

  const parsed = new Date(cleanStr);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Returns true if the two date strings are strictly less than 30 days apart.
 */
export function areDatesWithin30Days(dateStr1: string, dateStr2: string): boolean {
  const d1 = parseTurkishDate(dateStr1);
  const d2 = parseTurkishDate(dateStr2);
  if (!d1 || !d2) return true; // Default to true (<30 days) if date is missing/unparseable for safety
  const diffMs = Math.abs(d1.getTime() - d2.getTime());
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays < 30;
}

/**
 * Determines whether two work orders conflict according to business rules:
 * 1. Same İş Emri No -> ALWAYS conflict regardless of dates or addresses.
 * 2. Same Address (Mahalle + Sokak + Bina No) AND date difference strictly < 30 days.
 */
export function areWorkOrdersConflicting(itemA: WorkOrder, itemB: WorkOrder): boolean {
  if (itemA.id === itemB.id) return false;

  // Rule 1: Same İş Emri No
  const isemriA = itemA.isemriNo ? itemA.isemriNo.trim() : '';
  const isemriB = itemB.isemriNo ? itemB.isemriNo.trim() : '';
  if (isemriA && isemriB && isemriA === isemriB) {
    return true;
  }

  // Rule 2: Same Address + Date difference < 30 days
  const mahA = itemA.mahalle ? itemA.mahalle.trim().toUpperCase() : '';
  const sokA = itemA.sokak ? itemA.sokak.trim().toUpperCase() : '';
  const binA = itemA.binaNo ? itemA.binaNo.trim().toUpperCase() : '';

  const mahB = itemB.mahalle ? itemB.mahalle.trim().toUpperCase() : '';
  const sokB = itemB.sokak ? itemB.sokak.trim().toUpperCase() : '';
  const binB = itemB.binaNo ? itemB.binaNo.trim().toUpperCase() : '';

  if (mahA && sokA && binA && mahA === mahB && sokA === sokB && binA === binB) {
    const dateA = itemA.kayitTarihi || itemA.cevapTarihi || '';
    const dateB = itemB.kayitTarihi || itemB.cevapTarihi || '';
    return areDatesWithin30Days(dateA, dateB);
  }

  return false;
}

/**
 * Gets all work orders in `allItems` that conflict with `targetItem` (including `targetItem` itself).
 */
export function getConflictGroup(targetItem: WorkOrder, allItems: WorkOrder[]): WorkOrder[] {
  const group = [targetItem];
  for (const other of allItems) {
    if (other.id !== targetItem.id && areWorkOrdersConflicting(targetItem, other)) {
      group.push(other);
    }
  }
  return group;
}

/**
 * Returns true if targetItem has an active, unresolved conflict in allItems.
 * An unresolved conflict exists if:
 * - There is at least 1 other item that conflicts with targetItem
 * - AND NONE of the items in this conflict group (including targetItem itself and all conflicting items) has `isMukerrer === true` or `isIptal === true`.
 */
export function hasUnresolvedConflict(targetItem: WorkOrder, allItems: WorkOrder[]): boolean {
  const conflictGroup = getConflictGroup(targetItem, allItems);
  if (conflictGroup.length <= 1) return false;

  // If ANY item in this conflict group is marked as mukerrer or iptal, conflict is resolved!
  const isResolved = conflictGroup.some((item) => item.isMukerrer || item.isIptal);
  return !isResolved;
}
