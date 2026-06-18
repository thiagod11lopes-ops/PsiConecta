import type { IndexedChunk, RetrievedChunk } from '../types.js'

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  if (normA === 0 || normB === 0) return 0
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

class InMemoryVectorStore {
  private chunks: IndexedChunk[] = []

  clear() {
    this.chunks = []
  }

  size() {
    return this.chunks.length
  }

  removeByPdfId(pdfId: string) {
    this.chunks = this.chunks.filter((c) => c.pdfId !== pdfId)
  }

  upsert(items: IndexedChunk[]) {
    const map = new Map(this.chunks.map((c) => [c.id, c]))
    for (const item of items) map.set(item.id, item)
    this.chunks = Array.from(map.values())
  }

  search(queryEmbedding: number[], topK = 8): RetrievedChunk[] {
    return this.chunks
      .map((chunk) => ({
        id: chunk.id,
        text: chunk.text,
        source: chunk.source,
        pdfId: chunk.pdfId,
        index: chunk.index,
        score: cosineSimilarity(queryEmbedding, chunk.embedding),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
  }
}

export const vectorStore = new InMemoryVectorStore()
