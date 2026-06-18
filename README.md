# PsiConecta

Sistema React para consultório de psicologia com entrevista clínica assistida por **RAG** (Retrieval-Augmented Generation), baseado exclusivamente nos PDFs carregados.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

## Funcionalidades

- Upload de PDFs com extração de texto e indexação vetorial
- Entrevista clínica com perguntas geradas pela IA (mín. 6)
- Diagnóstico assistido com base na queixa e respostas
- Modais de progresso em tempo real (upload, entrevista, diagnóstico)
- Suporte a **Ollama local** (grátis) ou **OpenAI** (nuvem)
- Modo fallback local quando o servidor RAG está offline

## Arquitetura

```
Frontend (React + Vite)  →  Servidor RAG (Express)  →  Ollama / OpenAI
        ↓                           ↓
   Extração PDF              Embeddings + Busca vetorial
   no navegador              + LLM com contexto dos PDFs
```

## Requisitos

- **Node.js** 20+
- **npm** 10+
- **Ollama** (opcional, para IA local) — [ollama.com/download](https://ollama.com/download)

## Instalação rápida

```bash
git clone https://github.com/SEU_USUARIO/PsiConecta.git
cd PsiConecta
npm install
```

### Com Ollama (local, recomendado)

```bash
npm run setup:ollama    # Windows — baixa modelos e cria .env
npm run dev:all
```

### Com OpenAI (nuvem)

```bash
copy .env.example .env   # Windows
# Edite .env e adicione OPENAI_API_KEY
npm run dev:all
```

Acesse: **http://localhost:5173**

## Scripts

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Frontend (Vite) |
| `npm run dev:rag` | Servidor RAG |
| `npm run dev:all` | Frontend + RAG juntos |
| `npm run build` | Build de produção |
| `npm run preview` | Preview do build |
| `npm run start:rag` | Servidor RAG (produção) |
| `npm run setup:ollama` | Setup Ollama (Windows) |

## Variáveis de ambiente

Copie `.env.example` ou `.env.ollama` para `.env`:

| Variável | Descrição |
|----------|-----------|
| `AI_PROVIDER` | `ollama` ou omitir para OpenAI |
| `OPENAI_API_KEY` | Chave da API (ou `ollama` para local) |
| `OPENAI_BASE_URL` | `http://localhost:11434/v1` para Ollama |
| `OPENAI_CHAT_MODEL` | Ex: `llama3.2` ou `gpt-4o-mini` |
| `OPENAI_EMBEDDING_MODEL` | Ex: `nomic-embed-text` |
| `PORT` | Porta do servidor RAG (3001) |
| `CORS_ORIGIN` | URL do frontend |
| `VITE_RAG_API_URL` | URL do RAG em produção (frontend) |

## Hospedagem

| Componente | Onde hospedar |
|------------|---------------|
| Frontend | GitHub Pages, Netlify, Vercel |
| Servidor RAG | Render, Railway, Fly.io, VPS |
| Ollama | VPS ou máquina local |

> O frontend sozinho **não** executa a IA. É necessário o servidor RAG + provedor LLM.

Guia completo: [DEPLOY.md](./DEPLOY.md)

## Estrutura do projeto

```
PsiConecta/
├── src/                  # Frontend React
│   ├── components/       # UI (modais, formulários, etc.)
│   ├── services/         # PDF, RAG API, entrevista local
│   └── hooks/            # Progress loader
├── server/               # Backend RAG (Express)
│   └── rag/              # Chunking, embeddings, prompts
├── scripts/              # Setup Ollama
├── .github/workflows/    # CI/CD
└── public/               # Assets estáticos
```

## Segurança

- Nunca commite `.env` — use `.env.example` como referência
- Chaves de API ficam **apenas no servidor**
- Ferramenta de **apoio clínico** — não substitui avaliação profissional

## Licença

MIT — veja [LICENSE](./LICENSE)
