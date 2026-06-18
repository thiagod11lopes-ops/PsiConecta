import { MessageSquare, Play, AlertCircle, Loader2 } from 'lucide-react'

interface ComplaintFormProps {
  complaint: string
  onComplaintChange: (value: string) => void
  onStartInterview: () => void
  canStart: boolean
  loading: boolean
  loadingMessage?: string
  waitingIndex?: boolean
}

export function ComplaintForm({
  complaint,
  onComplaintChange,
  onStartInterview,
  canStart,
  loading,
  loadingMessage,
  waitingIndex,
}: ComplaintFormProps) {
  return (
    <section className="animate-fade-in">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare className="w-5 h-5 text-brand-400" />
        <h2 className="font-display text-lg font-semibold text-white">
          Queixa do Paciente
        </h2>
      </div>

      <textarea
        value={complaint}
        onChange={(e) => onComplaintChange(e.target.value)}
        placeholder="Descreva a queixa principal do paciente: sintomas, duração, contexto, impacto no dia a dia..."
        rows={5}
        className="w-full px-4 py-3 rounded-xl bg-[var(--color-surface-card)] border border-[var(--color-border)] text-slate-200 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50 focus:border-brand-500/50 resize-none transition-all"
      />

      {waitingIndex && (
        <div className="flex items-center gap-2 mt-3 text-brand-300/90 text-sm">
          <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
          <span>Indexando PDF na IA… aguarde o status "pronto para IA".</span>
        </div>
      )}

      {!canStart && !waitingIndex && (
        <div className="flex items-center gap-2 mt-3 text-amber-400/90 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Adicione ao menos um PDF indexado e descreva a queixa para iniciar.</span>
        </div>
      )}

      <button
        type="button"
        onClick={onStartInterview}
        disabled={!canStart || loading}
        className="mt-5 w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl font-semibold text-white bg-gradient-to-r from-brand-500 to-brand-700 hover:from-brand-400 hover:to-brand-600 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-brand-500/20"
      >
        <Play className="w-5 h-5" />
        {loading ? (loadingMessage || 'Processando…') : 'Iniciar Entrevista'}
      </button>
    </section>
  )
}
