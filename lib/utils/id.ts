export function extractNumericSuffix(id: string, prefix: string): number | null {
  if (typeof id !== 'string') return null;
  const normalized = id.trim();
  const expectedPrefix = `${prefix}-`;
  if (!normalized.startsWith(expectedPrefix)) return null;
  const suffix = normalized.slice(expectedPrefix.length);
  const parsed = parseInt(suffix, 10);
  return Number.isNaN(parsed) ? null : parsed;
}

export function computeNextSequenceNumber(prefix: string, existingIds: string[]): number {
  const numbers = (existingIds || [])
    .map((id) => extractNumericSuffix(String(id), prefix))
    .filter((n): n is number => typeof n === 'number');
  if (numbers.length === 0) return 1;
  return Math.max(...numbers) + 1;
}

export function generateNextId(prefix: string, existingIds: string[]): string {
  const next = computeNextSequenceNumber(prefix, existingIds);
  return `${prefix}-${next}`;
}


