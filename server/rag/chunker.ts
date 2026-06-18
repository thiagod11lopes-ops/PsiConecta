import type { TextChunk } from './types.js'

const CHUNK_SIZE = Number(process.env.RAG_CHUNK_SIZE ?? 1500)
const CHUNK_OVERLAP = Number(process.env.RAG_CHUNK_OVERLAP ?? 80)
const MAX_CHUNKS_PER_PDF = Number(process.env.RAG_MAX_CHUNKS_PER_PDF ?? 35)

function limitChunks(chunks: TextChunk[], max: number): TextChunk[] {
  if (chunks.length <= max) return chunks
  const step = chunks.length / max
  return Array.from({ length: max }, (_, i) => chunks[Math.floor(i * step)])
}

export function chunkText(text: string, pdfId: string, source: string): TextChunk[] {
  const normalized = text.replace(/\s+/g, ' ').trim()
  if (!normalized) return []

  const chunks: TextChunk[] = []
  let start = 0
  let index = 0

  while (start < normalized.length) {
    let end = Math.min(start + CHUNK_SIZE, normalized.length)

    if (end < normalized.length) {
      const slice = normalized.slice(start, end)
      const lastBreak = Math.max(
        slice.lastIndexOf('. '),
        slice.lastIndexOf('? '),
        slice.lastIndexOf('! '),
        slice.lastIndexOf('; '),
      )
      if (lastBreak > CHUNK_SIZE * 0.5) {
        end = start + lastBreak + 1
      }
    }

    const piece = normalized.slice(start, end).trim()
    if (piece.length >= 80) {
      chunks.push({
        id: `${pdfId}-chunk-${index}`,
        text: piece,
        source,
        pdfId,
        index,
      })
      index++
    }

    if (end >= normalized.length) break
    start = Math.max(end - CHUNK_OVERLAP, start + 1)
  }

  return limitChunks(chunks, MAX_CHUNKS_PER_PDF)
}

export function buildRetrievalQuery(complaint: string, extra?: string): string {
  return [complaint, extra].filter(Boolean).join('\n\n')
}
