import OpenAI from 'openai'

let client: OpenAI | null = null

export function isOllamaMode(): boolean {
  if (process.env.AI_PROVIDER?.toLowerCase() === 'ollama') return true
  const base = process.env.OPENAI_BASE_URL ?? ''
  return base.includes('11434') || base.includes('ollama')
}

export function getAiProvider(): 'ollama' | 'openai' {
  return isOllamaMode() ? 'ollama' : 'openai'
}

function getApiKey(): string {
  const key = process.env.OPENAI_API_KEY?.trim()
  if (key) return key
  if (isOllamaMode()) return 'ollama'
  throw new Error(
    'IA não configurada. Use OPENAI_API_KEY ou defina AI_PROVIDER=ollama no .env',
  )
}

function getClient(): OpenAI {
  if (!client) {
    client = new OpenAI({
      apiKey: getApiKey(),
      baseURL: process.env.OPENAI_BASE_URL || undefined,
    })
  }
  return client
}

const embeddingModel =
  process.env.OPENAI_EMBEDDING_MODEL ??
  (isOllamaMode() ? 'nomic-embed-text' : 'text-embedding-3-small')

const chatModel =
  process.env.OPENAI_CHAT_MODEL ??
  (isOllamaMode() ? 'llama3.2' : 'gpt-4o-mini')

function extractJson<T>(content: string): T {
  const trimmed = content.trim()
  try {
    return JSON.parse(trimmed) as T
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/)
    if (fenced) return JSON.parse(fenced[1].trim()) as T

    const start = trimmed.indexOf('{')
    const end = trimmed.lastIndexOf('}')
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1)) as T
    }

    throw new Error('Resposta do modelo não contém JSON válido.')
  }
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return []

  const batchSize = isOllamaMode()
    ? Number(process.env.RAG_EMBED_BATCH ?? 6)
    : 64

  const allEmbeddings: number[][] = []

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize)
    const response = await getClient().embeddings.create({
      model: embeddingModel,
      input: batch,
    })
    allEmbeddings.push(
      ...response.data
        .sort((a, b) => a.index - b.index)
        .map((item) => item.embedding),
    )
  }

  return allEmbeddings
}

export async function embedText(text: string): Promise<number[]> {
  const [embedding] = await embedTexts([text])
  return embedding
}

export async function chatJson<T>(system: string, user: string): Promise<T> {
  const jsonHint =
    'Responda EXCLUSIVAMENTE com um objeto JSON válido, sem markdown, sem texto antes ou depois.'

  const messages = [
    { role: 'system' as const, content: `${system}\n\n${jsonHint}` },
    { role: 'user' as const, content: user },
  ]

  if (!isOllamaMode()) {
    const response = await getClient().chat.completions.create({
      model: chatModel,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages,
    })
    const content = response.choices[0]?.message?.content
    if (!content) throw new Error('Resposta vazia do modelo de linguagem.')
    return extractJson<T>(content)
  }

  const request: OpenAI.Chat.ChatCompletionCreateParamsNonStreaming = {
    model: chatModel,
    temperature: 0.2,
    messages,
  }

  if (isOllamaMode()) {
    ;(request as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming & {
      extra_body?: { options: { num_predict: number; num_ctx: number } }
    }).extra_body = {
      options: {
        num_predict: Number(process.env.OLLAMA_NUM_PREDICT ?? 900),
        num_ctx: Number(process.env.OLLAMA_NUM_CTX ?? 4096),
      },
    }
  }

  const response = await getClient().chat.completions.create(request)

  const content = response.choices[0]?.message?.content
  if (!content) throw new Error('Resposta vazia do Ollama.')
  return extractJson<T>(content)
}

export function isAiConfigured(): boolean {
  if (process.env.OPENAI_API_KEY?.trim()) return true
  return isOllamaMode()
}

export async function checkOllamaReachable(): Promise<boolean> {
  if (!isOllamaMode()) return true

  const base = (process.env.OPENAI_BASE_URL ?? 'http://localhost:11434/v1').replace(/\/v1\/?$/, '')

  try {
    const res = await fetch(`${base}/api/tags`, { signal: AbortSignal.timeout(3000) })
    return res.ok
  } catch {
    return false
  }
}

export function getModelInfo() {
  return {
    provider: getAiProvider(),
    chatModel,
    embeddingModel,
    baseUrl: process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1',
  }
}
