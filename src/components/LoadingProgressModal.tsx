import { Brain, Check, Sparkles, Stethoscope, FileText } from 'lucide-react'
import type { ProgressStep } from '../hooks/useProgressLoader'

type LoadingVariant = 'interview' | 'diagnosis' | 'upload'

interface LoadingProgressModalProps {
  open: boolean
  progress: number
  title: string
  subtitle?: string
  steps: ProgressStep[]
  currentStepId: string
  variant?: LoadingVariant
}

const VARIANT_CONFIG = {
  interview: {
    Icon: Brain,
    glow: 'bg-brand-500/10',
    gradient: 'from-brand-400/40 via-brand-600/20 to-violet-500/30',
    bar: 'from-brand-500 via-brand-400 to-violet-400',
    ring: 'progressGradientInterview',
    stops: ['#2dd4bf', '#14b8a6', '#6366f1'],
  },
  diagnosis: {
    Icon: Stethoscope,
    glow: 'bg-violet-500/10',
    gradient: 'from-violet-400/40 via-brand-600/20 to-fuchsia-500/30',
    bar: 'from-violet-500 via-brand-400 to-fuchsia-400',
    ring: 'progressGradientDiagnosis',
    stops: ['#a78bfa', '#14b8a6', '#e879f9'],
  },
  upload: {
    Icon: FileText,
    glow: 'bg-cyan-500/10',
    gradient: 'from-cyan-400/40 via-brand-600/20 to-teal-500/30',
    bar: 'from-cyan-500 via-brand-400 to-teal-400',
    ring: 'progressGradientUpload',
    stops: ['#22d3ee', '#14b8a6', '#2dd4bf'],
  },
} as const

export function LoadingProgressModal({
  open,
  progress,
  title,
  subtitle,
  steps,
  currentStepId,
  variant = 'interview',
}: LoadingProgressModalProps) {
  if (!open) return null

  const config = VARIANT_CONFIG[variant]
  const Icon = config.Icon
  const currentIndex = steps.findIndex((s) => s.id === currentStepId)
  const circumference = 2 * Math.PI * 54
  const offset = circumference - (progress / 100) * circumference

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loading-modal-title"
      aria-live="polite"
    >
      <div className="absolute inset-0 bg-[#060a14]/80 backdrop-blur-xl animate-fade-in" />

      <div className="relative w-full max-w-md animate-fade-in">
        <div className={`absolute -inset-px rounded-3xl bg-gradient-to-br ${config.gradient} blur-sm`} />

        <div className="relative rounded-3xl border border-white/10 bg-[var(--color-surface-elevated)]/95 shadow-2xl shadow-brand-500/10 overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-brand-400/60 to-transparent" />

          <div className="px-8 pt-8 pb-6">
            <div className="flex items-center justify-center gap-2 mb-6">
              <div className="p-2 rounded-xl bg-brand-500/15 border border-brand-500/25">
                <Icon className="w-5 h-5 text-brand-400" />
              </div>
              <Sparkles className="w-4 h-4 text-brand-300/60 animate-pulse" />
            </div>

            <h2
              id="loading-modal-title"
              className="font-display text-xl font-semibold text-white text-center mb-1"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-sm text-slate-400 text-center mb-8">{subtitle}</p>
            )}

            <div className="relative flex items-center justify-center my-8">
              <div className={`absolute w-36 h-36 rounded-full ${config.glow} blur-2xl animate-pulse-glow`} />

              <svg className="w-40 h-40 -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-white/5"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke={`url(#${config.ring})`}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  className="transition-[stroke-dashoffset] duration-300 ease-out"
                />
                <defs>
                  <linearGradient id={config.ring} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={config.stops[0]} />
                    <stop offset="50%" stopColor={config.stops[1]} />
                    <stop offset="100%" stopColor={config.stops[2]} />
                  </linearGradient>
                </defs>
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-4xl font-bold text-white tabular-nums tracking-tight">
                  {progress}
                  <span className="text-xl text-brand-300/80">%</span>
                </span>
              </div>
            </div>

            <div className="h-1.5 rounded-full bg-white/5 overflow-hidden mb-6">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${config.bar} transition-all duration-300 ease-out`}
                style={{ width: `${progress}%` }}
              />
            </div>

            <ul className="space-y-2.5">
              {steps.map((step, index) => {
                const done = index < currentIndex || (index === currentIndex && progress >= step.target)
                const active = step.id === currentStepId

                return (
                  <li
                    key={step.id}
                    className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-300 ${
                      active
                        ? 'bg-brand-500/10 border border-brand-500/20'
                        : done
                          ? 'opacity-60'
                          : 'opacity-35'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        done
                          ? 'bg-brand-500/25 text-brand-300'
                          : active
                            ? 'bg-brand-500/20 text-brand-400 ring-2 ring-brand-500/30 ring-offset-2 ring-offset-[var(--color-surface-elevated)]'
                            : 'bg-white/5 text-slate-500'
                      }`}
                    >
                      {done ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <span className="text-[10px] font-bold">{index + 1}</span>
                      )}
                    </div>
                    <span
                      className={`text-sm ${
                        active ? 'text-brand-200 font-medium' : 'text-slate-400'
                      }`}
                    >
                      {step.label}
                    </span>
                    {active && (
                      <span className="ml-auto flex gap-1">
                        {[0, 1, 2].map((i) => (
                          <span
                            key={i}
                            className="w-1 h-1 rounded-full bg-brand-400 animate-bounce"
                            style={{ animationDelay: `${i * 0.15}s` }}
                          />
                        ))}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export const INTERVIEW_PROGRESS_STEPS: ProgressStep[] = [
  { id: 'connect', label: 'Conectando à IA local', target: 12 },
  { id: 'pdfs', label: 'Verificando materiais PDF', target: 28 },
  { id: 'retrieve', label: 'Buscando trechos relevantes', target: 48 },
  { id: 'generate', label: 'Gerando perguntas com Llama', target: 92 },
  { id: 'done', label: 'Finalizando entrevista', target: 100 },
]

export const DIAGNOSIS_PROGRESS_STEPS: ProgressStep[] = [
  { id: 'connect', label: 'Conectando à IA local', target: 10 },
  { id: 'analyze', label: 'Analisando respostas da entrevista', target: 32 },
  { id: 'retrieve', label: 'Correlacionando com os PDFs', target: 52 },
  { id: 'generate', label: 'Elaborando diagnóstico com Llama', target: 92 },
  { id: 'done', label: 'Finalizando relatório clínico', target: 100 },
]

export const PDF_UPLOAD_PROGRESS_STEPS: ProgressStep[] = [
  { id: 'read', label: 'Lendo arquivo PDF', target: 18 },
  { id: 'extract', label: 'Extraindo texto do documento', target: 48 },
  { id: 'index', label: 'Indexando trechos na IA', target: 90 },
  { id: 'done', label: 'PDF pronto para uso', target: 100 },
]
