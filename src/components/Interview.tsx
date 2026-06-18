import { ClipboardList, CheckCircle2, ArrowLeft } from 'lucide-react'
import type { InterviewAnswer, InterviewQuestion } from '../types'

interface InterviewProps {
  questions: InterviewQuestion[]
  answers: InterviewAnswer[]
  onAnswerChange: (questionId: string, answer: string) => void
  onComplete: () => void
  onBack: () => void
  loading?: boolean
  loadingMessage?: string
}

export function Interview({
  questions,
  answers,
  onAnswerChange,
  onComplete,
  onBack,
  loading = false,
  loadingMessage,
}: InterviewProps) {
  const answeredCount = answers.filter((a) => a.answer.trim()).length
  const allAnswered = answeredCount === questions.length

  return (
    <section className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-brand-400" />
          <h2 className="font-display text-lg font-semibold text-white">
            Entrevista Clínica
          </h2>
        </div>
        <span className="text-sm text-slate-400">
          {answeredCount}/{questions.length} respondidas
        </span>
      </div>

      <div className="space-y-5">
        {questions.map((q, index) => {
          const answer = answers.find((a) => a.questionId === q.id)?.answer ?? ''
          return (
            <div
              key={q.id}
              className="p-5 rounded-2xl bg-[var(--color-surface-card)] border border-[var(--color-border)]"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="flex items-start gap-3 mb-3">
                <span className="flex-shrink-0 w-7 h-7 rounded-lg bg-brand-500/20 text-brand-300 text-sm font-bold flex items-center justify-center">
                  {index + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-slate-200 font-medium leading-relaxed">{q.text}</p>
                  <p className="text-xs text-slate-500 mt-1">Fonte: {q.source}</p>
                </div>
              </div>
              <textarea
                value={answer}
                onChange={(e) => onAnswerChange(q.id, e.target.value)}
                placeholder="Registre a resposta do paciente..."
                rows={3}
                className="w-full px-4 py-3 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50 resize-none text-sm"
              />
            </div>
          )
        })}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mt-8">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium text-slate-300 border border-[var(--color-border)] hover:bg-[var(--color-surface-card)] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </button>
        <button
          type="button"
          onClick={onComplete}
          disabled={!allAnswered || loading}
          className="flex-1 flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-semibold text-white bg-gradient-to-r from-brand-500 to-brand-700 hover:from-brand-400 hover:to-brand-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-brand-500/20"
        >
          <CheckCircle2 className="w-5 h-5" />
          {loading ? (loadingMessage || 'Gerando diagnóstico…') : 'Concluir Diagnóstico'}
        </button>
      </div>
    </section>
  )
}
