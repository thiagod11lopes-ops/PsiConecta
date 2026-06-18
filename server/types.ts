export interface TextChunk {
  id: string
  text: string
  source: string
  pdfId: string
  index: number
}

export interface IndexedChunk extends TextChunk {
  embedding: number[]
}

export interface RetrievedChunk extends TextChunk {
  score: number
}

export interface RagQuestionResponse {
  questions: Array<{
    text: string
    source: string
    rationale: string
  }>
  contextUsed: RetrievedChunk[]
}

export interface RagDiagnosisResponse {
  summary: string
  hypotheses: string[]
  recommendations: string[]
  relevantExcerpts: string[]
  confidence: 'alta' | 'média' | 'baixa'
  citations: Array<{ text: string; source: string }>
  contextUsed: RetrievedChunk[]
}

export interface IndexPdfPayload {
  id: string
  name: string
  text: string
}
