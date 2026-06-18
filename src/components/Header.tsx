import { Brain, Sparkles } from 'lucide-react'

export function Header() {
  return (
    <header className="border-b border-[var(--color-border)] bg-[var(--color-surface-elevated)]/80 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 flex items-center justify-center animate-pulse-glow">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-white tracking-tight">
              PsiConecta
            </h1>
            <p className="text-xs text-slate-400">Consultório de Psicologia</p>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-300 text-xs font-medium">
          <Sparkles className="w-3.5 h-3.5" />
          Análise baseada em PDFs
        </div>
      </div>
    </header>
  )
}
