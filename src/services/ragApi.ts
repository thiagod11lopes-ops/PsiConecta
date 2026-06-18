// Em dev, usa proxy do Vite (mesma origem). Em produção, defina VITE_RAG_API_URL.
const API_BASE = import.meta.env.VITE_RAG_API_URL ?? ''

export interface RagHealth {
  ok: boolean
  rag: boolean
  aiConfigured: boolean
  provider?: 'ollama' | 'openai'
  chatModel?: string
  embeddingModel?: string
  ollamaOnline?: boolean
  message: string
}

export async function checkRagHealth(): Promise<RagHealth | null> {
  try {
    const res = await fetch(`${API_BASE}/api/health`)
    if (!res.ok) return null
    return res.json()
  } catch {
    return null
  }
}

export async function indexPdfsForRag(
  pdfs: Array<{ id: string; name: string; text: string }>,
  incremental = false,
): Promise<{ chunksIndexed: number; skipped: number; totalChunks: number }> {
  const res = await fetch(`${API_BASE}/api/rag/index`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pdfs, incremental }),
  })

  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? 'Falha ao indexar PDFs no RAG.')
  return data
}

export async function removePdfFromRag(pdfId: string): Promise<void> {
  await fetch(`${API_BASE}/api/rag/index/${pdfId}`, { method: 'DELETE' })
}

export async function fetchRagQuestions(
  complaint: string,
  minQuestions = 6,
): Promise<{
  questions: Array<{ text: string; source: string; rationale: string }>
}> {
  const res = await fetch(`${API_BASE}/api/rag/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ complaint, minQuestions }),
  })

  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? 'Falha ao gerar perguntas com IA.')
  return data
}

export async function fetchRagDiagnosis(
  complaint: string,
  qaPairs: Array<{ question: string; answer: string }>,
): Promise<{
  summary: string
  hypotheses: string[]
  recommendations: string[]
  relevantExcerpts: string[]
  confidence: 'alta' | 'média' | 'baixa'
}> {
  const res = await fetch(`${API_BASE}/api/rag/diagnosis`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ complaint, qaPairs }),
  })

  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? 'Falha ao gerar diagnóstico com IA.')
  return data
}
