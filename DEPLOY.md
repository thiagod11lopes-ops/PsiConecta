# Guia de Deploy — PsiConecta

## Visão geral

O PsiConecta tem **dois componentes** que podem ser hospedados separadamente:

1. **Frontend** (React estático) → GitHub Pages, Netlify, Vercel
2. **Servidor RAG** (Node.js) → Render, Railway, Fly.io, VPS

A IA (Ollama ou OpenAI) roda no servidor RAG ou em serviço externo.

---

## Opção 1 — GitHub Pages (frontend) + Render (RAG)

### Passo 1: Publicar no GitHub

```bash
git init
git add .
git commit -m "Initial commit: PsiConecta"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/PsiConecta.git
git push -u origin main
```

### Passo 2: GitHub Pages (frontend)

1. No repositório GitHub → **Settings** → **Pages**
2. Source: **GitHub Actions**
3. O workflow `.github/workflows/deploy-pages.yml` publica automaticamente no push em `main`
4. URL: `https://SEU_USUARIO.github.io/PsiConecta/`

### Passo 3: Render (servidor RAG)

1. Crie conta em [render.com](https://render.com)
2. **New** → **Blueprint** → conecte o repositório (usa `render.yaml`)
3. Configure as variáveis de ambiente:
   - `OPENAI_API_KEY` (OpenAI ou Groq)
   - `CORS_ORIGIN` = URL do GitHub Pages
   - `VITE_RAG_API_URL` no build do frontend = URL do Render

4. URL do RAG: `https://psiconecta-rag.onrender.com`

### Passo 4: Conectar frontend ao RAG

No GitHub, adicione **Repository secret** ou variável:

```
VITE_RAG_API_URL=https://psiconecta-rag.onrender.com
```

Rebuild o frontend (push em `main`).

---

## Opção 2 — Netlify (frontend) + Railway (RAG)

### Netlify

1. Conecte o repositório em [netlify.com](https://netlify.com)
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Variável de ambiente:
   ```
   VITE_RAG_API_URL=https://seu-rag.up.railway.app
   ```

O arquivo `netlify.toml` já está configurado.

### Railway (RAG)

1. Conecte o repositório
2. Start command: `npm run start:rag`
3. Variáveis: `OPENAI_API_KEY`, `CORS_ORIGIN` (URL do Netlify)

---

## Opção 3 — VPS com Ollama (igual ao localhost)

Em um servidor Linux (Hetzner, DigitalOcean, etc.):

```bash
# Instalar Node.js 20, Ollama
curl -fsSL https://ollama.com/install.sh | sh
ollama pull llama3.2
ollama pull nomic-embed-text

# Clonar e configurar
git clone https://github.com/SEU_USUARIO/PsiConecta.git
cd PsiConecta
npm install
cp .env.ollama .env

# Build frontend
npm run build

# Servir com nginx (frontend) + pm2 (RAG)
npm run start:rag
```

---

## Variáveis de produção

### Servidor RAG

| Variável | Exemplo |
|----------|---------|
| `OPENAI_API_KEY` | `sk-...` ou `ollama` |
| `OPENAI_BASE_URL` | `http://localhost:11434/v1` (Ollama) |
| `CORS_ORIGIN` | `https://seu-site.netlify.app` |
| `PORT` | `3001` (Render define automaticamente) |

### Frontend (build time)

| Variável | Exemplo |
|----------|---------|
| `VITE_RAG_API_URL` | `https://psiconecta-rag.onrender.com` |
| `GITHUB_PAGES` | `true` (apenas GitHub Pages) |

---

## Limitações em produção

| Item | Comportamento |
|------|---------------|
| Índice de PDFs | Em memória — reinicia com o servidor |
| Ollama no Render/Railway free | Não suportado (sem GPU/RAM) — use OpenAI/Groq |
| GitHub Pages | Só frontend estático |
| HTTPS | Obrigatório para APIs em produção |

---

## Checklist antes do deploy

- [ ] `.env` **não** está no repositório
- [ ] `VITE_RAG_API_URL` aponta para o RAG em produção
- [ ] `CORS_ORIGIN` no RAG aponta para o frontend
- [ ] Build passa: `npm run build`
- [ ] Chaves de API configuradas no painel do host (não no código)
