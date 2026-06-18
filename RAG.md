# PsiConecta

Sistema React para consultório de psicologia com entrevista clínica assistida e **RAG** (Retrieval-Augmented Generation) baseado exclusivamente nos PDFs carregados.

## Como funciona o RAG

```mermaid
flowchart LR
  A[PDFs] --> B[Extração de texto]
  B --> C[Chunking]
  C --> D[Embeddings]
  D --> E[(Vector Store)]
  F[Queixa do paciente] --> G[Busca semântica]
  E --> G
  G --> H[Trechos relevantes]
  H --> I[LLM com prompt restrito]
  I --> J[Perguntas / Diagnóstico]
```

1. **Ingestão** — O texto dos PDFs é dividido em trechos (chunks) de ~800 caracteres.
2. **Embeddings** — Cada trecho vira um vetor numérico (modelo `text-embedding-3-small`).
3. **Retrieval** — A queixa (e respostas, no diagnóstico) busca os trechos mais similares por cosseno.
4. **Geração** — O LLM recebe **somente** esses trechos + instruções rígidas para não inventar informação.

## Configuração com Ollama (local, grátis, privado)

### Passo 1 — Instalar Ollama (Windows)

1. Baixe em [ollama.com/download](https://ollama.com/download)
2. Instale e abra o aplicativo Ollama (ícone na bandeja do sistema)
3. Feche e reabra o terminal

### Passo 2 — Setup automático

```bash
npm run setup:ollama
```

Isso vai:
- Baixar `llama3.2` (chat) e `nomic-embed-text` (embeddings)
- Criar o `.env` a partir de `.env.ollama`

**Manual (alternativa):**

```bash
ollama pull llama3.2
ollama pull nomic-embed-text
npm run env:ollama
```

### Passo 3 — Conteúdo do `.env` (Ollama)

```env
AI_PROVIDER=ollama
OPENAI_API_KEY=ollama
OPENAI_BASE_URL=http://localhost:11434/v1
OPENAI_CHAT_MODEL=llama3.2
OPENAI_EMBEDDING_MODEL=nomic-embed-text
PORT=3001
CORS_ORIGIN=http://localhost:5173
```

### Passo 4 — Iniciar

```bash
npm run dev:all
```

- Frontend: http://localhost:5173
- Servidor RAG: http://localhost:3001

O banner no topo deve mostrar: **RAG ativo — Ollama local (llama3.2)**

### Modelos alternativos

| Uso | Modelo | Comando |
|-----|--------|---------|
| Chat (melhor qualidade) | `llama3.1:8b` | `ollama pull llama3.1:8b` |
| Chat (mais leve) | `llama3.2:1b` | `ollama pull llama3.2:1b` |
| Embeddings | `mxbai-embed-large` | `ollama pull mxbai-embed-large` |

Altere `OPENAI_CHAT_MODEL` e `OPENAI_EMBEDDING_MODEL` no `.env` após baixar.

### Solução de problemas

| Problema | Solução |
|----------|---------|
| `Ollama offline` | Abra o app Ollama ou rode `ollama serve` |
| Resposta não é JSON | Use `llama3.2` ou superior |
| Lentidão | Use modelo menor (`llama3.2:1b`) ou mais RAM |
| `ollama` não reconhecido | Reinstale e reinicie o terminal |

---

## Configuração com OpenAI (nuvem)

### 1. Copie o arquivo de ambiente

```bash
cp .env.example .env
```

### 2. Adicione sua chave de API

```env
OPENAI_API_KEY=sk-sua-chave-aqui
```

### 3. Inicie frontend + servidor RAG

```bash
npm install
npm run dev:all
```

- Frontend: http://localhost:5173
- Servidor RAG: http://localhost:3001

## Provedores alternativos

Qualquer API compatível com OpenAI funciona via `OPENAI_BASE_URL`:

| Provedor | Exemplo |
|----------|---------|
| **Groq** | `OPENAI_BASE_URL=https://api.groq.com/openai/v1` |
| **Together AI** | `OPENAI_BASE_URL=https://api.together.xyz/v1` |

## Endpoints do servidor RAG

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/health` | Status do servidor e da IA |
| POST | `/api/rag/index` | Indexa PDFs `{ pdfs: [{ id, name, text }] }` |
| POST | `/api/rag/questions` | Gera perguntas `{ complaint, minQuestions }` |
| POST | `/api/rag/diagnosis` | Gera diagnóstico `{ complaint, qaPairs }` |

## Modo fallback

Se o servidor RAG não estiver rodando ou a chave não estiver configurada, o sistema usa análise local por palavras-chave (sem IA).

## Segurança

- A chave de API fica **apenas no servidor** (`.env`), nunca no frontend.
- Os PDFs são processados em memória; para produção, considere persistência (pgvector, Pinecone, Chroma).
- O prompt exige que a IA use **somente** o contexto recuperado dos PDFs.

## Estrutura

```
server/
  index.ts           # API Express
  rag/
    chunker.ts       # Divisão de texto
    llm.ts           # Embeddings + chat
    vectorStore.ts   # Busca vetorial in-memory
    prompts.ts       # Prompts com grounding
    ragService.ts    # Orquestração RAG
src/
  services/ragApi.ts # Cliente HTTP do frontend
```
