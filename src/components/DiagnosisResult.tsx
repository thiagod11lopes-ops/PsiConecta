import { Stethoscope, AlertTriangle, BookOpen, RotateCcw } from 'lucide-react'
import type { DiagnosisResult } from '../types'

interface DiagnosisResultViewProps {
  result: DiagnosisResult
  onNewSession: () => void
}

const confidenceColors = {
  alta: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  média: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  baixa: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
}

export function DiagnosisResultView({ result, onNewSession }: DiagnosisResultViewProps) {
  return (
    <section className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Stethoscope className="w-5 h-5 text-brand-400" />
          <h2 className="font-display text-lg font-semibold text-white">
            Diagnóstico Assistido
          </h2>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${confidenceColors[result.confidence]}`}>
          Confiança: {result.confidence}
        </span>
      </div>

      <div className="p-5 rounded-2xl bg-[var(--color-surface-card)] border border-[var(--color-border)]">
        <h3 className="text-sm font-semibold text-brand-300 mb-2">Resumo Clínico</h3>
        <p className="text-slate-300 leading-relaxed">{result.summary}</p>
      </div>

      {result.hypotheses.length > 0 && (
        <div className="p-5 rounded-2xl bg-[var(--color-surface-card)] border border-[var(--color-border)]">
          <h3 className="text-sm font-semibold text-brand-300 mb-3">Hipóteses Diagnósticas</h3>
          <ul className="space-y-2">
            {result.hypotheses.map((h, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                <span className="text-brand-400 font-bold">{i + 1}.</span>
                {h}
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.relevantExcerpts.length > 0 && (
        <div className="p-5 rounded-2xl bg-[var(--color-surface-card)] border border-[var(--color-border)]">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen className="w-4 h-4 text-brand-400" />
            <h3 className="text-sm font-semibold text-brand-300">Trechos Relevantes dos PDFs</h3>
          </div>
          <div className="space-y-3">
            {result.relevantExcerpts.map((excerpt, i) => (
              <blockquote
                key={i}
                className="text-sm text-slate-400 italic border-l-2 border-brand-500/40 pl-4 leading-relaxed"
              >
                "{excerpt.slice(0, 400)}{excerpt.length > 400 ? '...' : ''}"
              </blockquote>
            ))}
          </div>
        </div>
      )}

      <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/20">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-amber-300">Recomendações</h3>
        </div>
        <ul className="space-y-2">
          {result.recommendations.map((r, i) => (
            <li key={i} className="text-sm text-slate-400 flex items-start gap-2">
              <span className="text-amber-400 mt-0.5">•</span>
              {r}
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        onClick={onNewSession}
        className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-semibold text-white bg-gradient-to-r from-brand-500 to-brand-700 hover:from-brand-400 hover:to-brand-600 transition-all shadow-lg shadow-brand-500/20"
      >
        <RotateCcw className="w-5 h-5" />
        Nova Sessão
      </button>
    </section>
  )
}
