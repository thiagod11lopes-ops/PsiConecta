import { createHash } from 'node:crypto'

const cache = new Map<string, string>()

export function hashPdfText(text: string): string {
  return createHash('sha256').update(text).digest('hex').slice(0, 16)
}

export function isPdfCached(pdfId: string, text: string): boolean {
  return cache.get(pdfId) === hashPdfText(text)
}

export function markPdfCached(pdfId: string, text: string): void {
  cache.set(pdfId, hashPdfText(text))
}

export function removePdfFromCache(pdfId: string): void {
  cache.delete(pdfId)
}

export function clearIndexCache(): void {
  cache.clear()
}

export function syncCacheWithPdfIds(validIds: Set<string>): void {
  for (const id of cache.keys()) {
    if (!validIds.has(id)) cache.delete(id)
  }
}
