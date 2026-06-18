export interface PdfDocument {
  id: string
  name: string
  text: string
  uploadedAt: Date
  indexed?: boolean
  indexing?: boolean
}

export interface InterviewQuestion {
  id: string
  text: string
  source: string
  relevanceScore: number
}

export interface InterviewAnswer {
  questionId: string
  answer: string
}

export interface DiagnosisResult {
  summary: string
  hypotheses: string[]
  recommendations: string[]
  relevantExcerpts: string[]
  confidence: 'alta' | 'média' | 'baixa'
}

export type AppStep = 'setup' | 'interview' | 'diagnosis'
