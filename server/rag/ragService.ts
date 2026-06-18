import { chunkText, buildRetrievalQuery } from './chunker.js'
import { embedText, embedTexts, chatJson } from './llm.js'
import { vectorStore } from './vectorStore.js'
import {
  isPdfCached,
  markPdfCached,
  removePdfFromCache,
  clearIndexCache,
  syncCacheWithPdfIds,
} from './indexCache.js'
import {
  buildContextBlock,
  QUESTIONS_SYSTEM,
  DIAGNOSIS_SYSTEM,
} from './prompts.js'
import type {
  IndexPdfPayload,
  IndexedChunk,
  RagDiagnosisResponse,
  RagQuestionResponse,
  RetrievedChunk,
} from '../types.js'

export async function indexPdfs(
  pdfs: IndexPdfPayload[],
  incremental = false,
): Promise<{ chunksIndexed: number; skipped: number; totalChunks: number }> {
  if (!incremental) {
    vectorStore.clear()
    clearIndexCache()
  } else {
    syncCacheWithPdfIds(new Set(pdfs.map((p) => p.id)))
  }

  const toIndex = incremental
    ? pdfs.filter((p) => !isPdfCached(p.id, p.text))
    : pdfs

  const skipped = pdfs.length - toIndex.length

  for (const pdf of toIndex) {
    vectorStore.removeByPdfId(pdf.id)
  }

  const allChunks = toIndex.flatMap((pdf) => chunkText(pdf.text, pdf.id, pdf.name))

  if (allChunks.length > 0) {
    const embeddings = await embedTexts(allChunks.map((c) => c.text))
    const indexed: IndexedChunk[] = allChunks.map((chunk, i) => ({
      ...chunk,
      embedding: embeddings[i],
    }))
    vectorStore.upsert(indexed)
  }

  for (const pdf of toIndex) {
    markPdfCached(pdf.id, pdf.text)
  }

  if (!incremental) {
    for (const pdf of pdfs) {
      markPdfCached(pdf.id, pdf.text)
    }
  }

  return {
    chunksIndexed: allChunks.length,
    skipped,
    totalChunks: vectorStore.size(),
  }
}

async function retrieve(query: string, topK = 8): Promise<RetrievedChunk[]> {
  const queryEmbedding = await embedText(query)
  return vectorStore.search(queryEmbedding, topK)
}

export async function generateQuestionsRag(
  complaint: string,
  minQuestions = 6,
): Promise<RagQuestionResponse> {
  if (vectorStore.size() === 0) {
    throw new Error('Nenhum PDF indexado. Aguarde a indexação ou adicione PDFs novamente.')
  }

  const contextUsed = await retrieve(
    buildRetrievalQuery(complaint, 'entrevista clínica psicológica sintomas'),
    8,
  )

  const contextBlock = buildContextBlock(contextUsed)

  const result = await chatJson<{
    questions: Array<{ text: string; source: string; rationale: string }>
  }>(QUESTIONS_SYSTEM, `
QUEIXA DO PACIENTE:
${complaint}

CONTEXTO RECUPERADO DOS PDFs:
${contextBlock}

Gere exatamente ${minQuestions} perguntas de entrevista, objetivas e clínicas.
`)

  return {
    questions: result.questions.slice(0, Math.max(minQuestions, result.questions.length)),
    contextUsed,
  }
}

export async function generateDiagnosisRag(
  complaint: string,
  qaPairs: Array<{ question: string; answer: string }>,
): Promise<RagDiagnosisResponse> {
  if (vectorStore.size() === 0) {
    throw new Error('Nenhum PDF indexado.')
  }

  const interviewText = qaPairs
    .map((qa, i) => `${i + 1}. ${qa.question}\n   Resposta: ${qa.answer}`)
    .join('\n\n')

  const contextUsed = await retrieve(buildRetrievalQuery(complaint, interviewText), 8)

  const contextBlock = buildContextBlock(contextUsed)

  const result = await chatJson<Omit<RagDiagnosisResponse, 'contextUsed'>>(DIAGNOSIS_SYSTEM, `
QUEIXA INICIAL:
${complaint}

ENTREVISTA:
${interviewText}

CONTEXTO DOS PDFs:
${contextBlock}

Elabore diagnóstico assistido usando SOMENTE o contexto acima. Seja conciso.
`)

  return { ...result, contextUsed }
}

export function removePdfIndex(pdfId: string) {
  vectorStore.removeByPdfId(pdfId)
  removePdfFromCache(pdfId)
}
