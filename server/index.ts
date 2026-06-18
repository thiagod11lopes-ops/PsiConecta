import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { isAiConfigured, checkOllamaReachable, getModelInfo, isOllamaMode } from './rag/llm.js'
import { indexPdfs, generateQuestionsRag, generateDiagnosisRag, removePdfIndex } from './rag/ragService.js'
import type { IndexPdfPayload } from './types.js'

const app = express()
const PORT = Number(process.env.PORT ?? 3001)
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173'

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true)
      if (/^http:\/\/localhost(:\d+)?$/.test(origin)) return callback(null, true)
      if (/^http:\/\/127\.0\.0\.1(:\d+)?$/.test(origin)) return callback(null, true)
      if (origin === CORS_ORIGIN) return callback(null, true)
      callback(null, false)
    },
  }),
)
app.use(express.json({ limit: '20mb' }))

app.get('/api/health', async (_req, res) => {
  const models = getModelInfo()
  const ollamaOnline = isOllamaMode() ? await checkOllamaReachable() : undefined

  res.json({
    ok: true,
    rag: true,
    aiConfigured: isAiConfigured(),
    provider: models.provider,
    chatModel: models.chatModel,
    embeddingModel: models.embeddingModel,
    ollamaOnline,
    message: !isAiConfigured()
      ? 'Configure .env — use copy .env.ollama .env para Ollama local'
      : isOllamaMode() && ollamaOnline === false
        ? 'Ollama configurado mas offline — inicie o Ollama e rode ollama serve'
        : `Servidor RAG pronto (${models.provider}: ${models.chatModel}).`,
  })
})

app.post('/api/rag/index', async (req, res) => {
  try {
    if (!isAiConfigured()) {
      return res.status(503).json({ error: 'Configure OPENAI_API_KEY no arquivo .env' })
    }

    const pdfs = req.body?.pdfs as IndexPdfPayload[] | undefined
    const incremental = Boolean(req.body?.incremental)

    if (!Array.isArray(pdfs) || pdfs.length === 0) {
      return res.status(400).json({ error: 'Envie um array "pdfs" com id, name e text.' })
    }

    const result = await indexPdfs(pdfs, incremental)
    res.json(result)
  } catch (error) {
    console.error('[rag/index]', error)
    res.status(500).json({ error: error instanceof Error ? error.message : 'Erro ao indexar PDFs.' })
  }
})

app.post('/api/rag/questions', async (req, res) => {
  try {
    if (!isAiConfigured()) {
      return res.status(503).json({ error: 'Configure OPENAI_API_KEY no arquivo .env' })
    }

    const { complaint, minQuestions = 6 } = req.body ?? {}
    if (!complaint?.trim()) {
      return res.status(400).json({ error: 'Campo "complaint" é obrigatório.' })
    }

    const result = await generateQuestionsRag(complaint, minQuestions)
    res.json(result)
  } catch (error) {
    console.error('[rag/questions]', error)
    res.status(500).json({ error: error instanceof Error ? error.message : 'Erro ao gerar perguntas.' })
  }
})

app.post('/api/rag/diagnosis', async (req, res) => {
  try {
    if (!isAiConfigured()) {
      return res.status(503).json({ error: 'Configure OPENAI_API_KEY no arquivo .env' })
    }

    const { complaint, qaPairs } = req.body ?? {}
    if (!complaint?.trim() || !Array.isArray(qaPairs)) {
      return res.status(400).json({ error: 'Campos "complaint" e "qaPairs" são obrigatórios.' })
    }

    const result = await generateDiagnosisRag(complaint, qaPairs)
    res.json(result)
  } catch (error) {
    console.error('[rag/diagnosis]', error)
    res.status(500).json({ error: error instanceof Error ? error.message : 'Erro ao gerar diagnóstico.' })
  }
})

app.delete('/api/rag/index/:pdfId', (req, res) => {
  removePdfIndex(req.params.pdfId)
  res.json({ ok: true })
})

app.listen(PORT, () => {
  const info = getModelInfo()
  console.log(`PsiConecta RAG server → http://localhost:${PORT}`)
  console.log(`Provedor: ${info.provider} | Chat: ${info.chatModel} | Embeddings: ${info.embeddingModel}`)
  console.log(`IA configurada: ${isAiConfigured() ? 'sim' : 'não — copie .env.ollama para .env'}`)
})
