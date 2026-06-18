import { useEffect, useState } from 'react'
import { Bot, Wifi, WifiOff, Cpu } from 'lucide-react'
import { checkRagHealth, type RagHealth } from '../services/ragApi'

export function AiStatusBanner() {
  const [health, setHealth] = useState<RagHealth | null>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    checkRagHealth().then((h) => {
      setHealth(h)
      setChecking(false)
    })
  }, [])

  if (checking) {
    return (
      <div className="mb-6 px-4 py-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-card)] text-sm text-slate-400">
        Verificando servidor RAG...
      </div>
    )
  }

  if (!health) {
    return (
      <div className="mb-6 px-4 py-3 rounded-xl border border-amber-500/30 bg-amber-500/5 flex items-start gap-3">
        <WifiOff className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-amber-300">Modo local (sem RAG)</p>
          <p className="text-xs text-slate-400 mt-1">
            Inicie com <code className="text-amber-200">npm run dev:all</code> e recarregue a página (F5).
            Use a URL que o terminal mostrar (ex.: http://localhost:5173).
          </p>
        </div>
      </div>
    )
  }

  if (!health.aiConfigured) {
    return (
      <div className="mb-6 px-4 py-3 rounded-xl border border-amber-500/30 bg-amber-500/5 flex items-start gap-3">
        <Bot className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-amber-300">Servidor RAG online — IA não configurada</p>
          <p className="text-xs text-slate-400 mt-1">
            {health.message}. Rode <code className="text-amber-200">copy .env.ollama .env</code> para usar Ollama.
          </p>
        </div>
      </div>
    )
  }

  if (health.provider === 'ollama' && health.ollamaOnline === false) {
    return (
      <div className="mb-6 px-4 py-3 rounded-xl border border-red-500/30 bg-red-500/5 flex items-start gap-3">
        <Cpu className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-medium text-red-300">Ollama offline</p>
          <p className="text-xs text-slate-400 mt-1">
            Abra o aplicativo Ollama no Windows ou rode <code className="text-red-200">ollama serve</code> no terminal.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="mb-6 px-4 py-3 rounded-xl border border-brand-500/30 bg-brand-500/5 flex items-start gap-3">
      <Wifi className="w-5 h-5 text-brand-400 shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-medium text-brand-300">
          RAG ativo — {health.provider === 'ollama' ? 'Ollama local' : 'OpenAI'} ({health.chatModel})
        </p>
        <p className="text-xs text-slate-400 mt-1">
          {health.message} Embeddings: {health.embeddingModel}.
        </p>
      </div>
    </div>
  )
}
