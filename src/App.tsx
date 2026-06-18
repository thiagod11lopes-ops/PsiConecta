import { useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { Header } from './components/Header'
import { AiStatusBanner } from './components/AiStatusBanner'
import { PdfUploader } from './components/PdfUploader'
import { ComplaintForm } from './components/ComplaintForm'
import { Interview } from './components/Interview'
import { DiagnosisResultView } from './components/DiagnosisResult'
import {
  LoadingProgressModal,
  INTERVIEW_PROGRESS_STEPS,
  DIAGNOSIS_PROGRESS_STEPS,
  PDF_UPLOAD_PROGRESS_STEPS,
} from './components/LoadingProgressModal'
import { useProgressLoader } from './hooks/useProgressLoader'
import type { AppStep, DiagnosisResult, InterviewAnswer, InterviewQuestion, PdfDocument } from './types'
import { generateDiagnosis, generateInterviewQuestions } from './services/interviewService'
import { extractTextFromPdf } from './services/pdfService'
import {
  checkRagHealth,
  fetchRagDiagnosis,
  fetchRagQuestions,
  indexPdfsForRag,
  removePdfFromRag,
} from './services/ragApi'

function App() {
  const [step, setStep] = useState<AppStep>('setup')
  const [pdfs, setPdfs] = useState<PdfDocument[]>([])
  const [complaint, setComplaint] = useState('')
  const [questions, setQuestions] = useState<InterviewQuestion[]>([])
  const [answers, setAnswers] = useState<InterviewAnswer[]>([])
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pdfUploadError, setPdfUploadError] = useState<string | null>(null)
  const [pdfUploadSubtitle, setPdfUploadSubtitle] = useState('')
  const [pdfUploading, setPdfUploading] = useState(false)
  const [ragEnabled, setRagEnabled] = useState(false)

  const interviewProgress = useProgressLoader(INTERVIEW_PROGRESS_STEPS)
  const diagnosisProgress = useProgressLoader(DIAGNOSIS_PROGRESS_STEPS)
  const pdfProgress = useProgressLoader(PDF_UPLOAD_PROGRESS_STEPS)

  const allIndexed = pdfs.length > 0 && pdfs.every((p) => p.indexed)
  const canStart = pdfs.length > 0 && complaint.trim().length >= 10 && (!ragEnabled || allIndexed)

  async function ensureRagEnabled() {
    const health = await checkRagHealth()
    const enabled = Boolean(health?.aiConfigured)
    setRagEnabled(enabled)
    return health
  }

  async function handleProcessPdfFiles(files: FileList) {
    setPdfUploading(true)
    setPdfUploadError(null)
    pdfProgress.start()

    try {
      const fileList = Array.from(files)

      for (const file of fileList) {
        if (file.type !== 'application/pdf') {
          setPdfUploadError('Apenas arquivos PDF são aceitos.')
          continue
        }

        setPdfUploadSubtitle(file.name)
        await pdfProgress.goToStep('read', 300)

        await pdfProgress.goToStep('extract', 400)
        const text = await extractTextFromPdf(file)

        if (!text.trim()) {
          setPdfUploadError(`O PDF "${file.name}" não contém texto extraível.`)
          continue
        }

        const doc: PdfDocument = {
          id: uuidv4(),
          name: file.name,
          text,
          uploadedAt: new Date(),
          indexed: false,
          indexing: true,
        }

        setPdfs((prev) => [...prev, doc])

        const health = await ensureRagEnabled()

        if (health?.aiConfigured) {
          await pdfProgress.goToStep('index', 300)
          const simulation = pdfProgress.simulateProgress(52, 86, 120000)

          try {
            await indexPdfsForRag(
              [{ id: doc.id, name: doc.name, text: doc.text }],
              true,
            )
            simulation.cancel()
            await pdfProgress.goToStep('index', 500)

            setPdfs((prev) =>
              prev.map((p) =>
                p.id === doc.id ? { ...p, indexing: false, indexed: true } : p,
              ),
            )
          } catch {
            simulation.cancel()
            setPdfs((prev) =>
              prev.map((p) =>
                p.id === doc.id ? { ...p, indexing: false, indexed: false } : p,
              ),
            )
            setPdfUploadError(`Falha ao indexar "${file.name}" na IA.`)
          }
        } else {
          await pdfProgress.goToStep('index', 400)
          setPdfs((prev) =>
            prev.map((p) =>
              p.id === doc.id ? { ...p, indexing: false, indexed: true } : p,
            ),
          )
        }

        await pdfProgress.goToStep('done', 300)
      }

      await pdfProgress.finish()
    } catch {
      pdfProgress.cancel()
      setPdfUploadError('Erro ao processar o PDF. Verifique se o arquivo não está corrompido.')
    } finally {
      setPdfUploading(false)
      setPdfUploadSubtitle('')
    }
  }

  async function handleRemovePdf(pdfId: string) {
    if (ragEnabled) {
      try {
        await removePdfFromRag(pdfId)
      } catch {
        /* ignore if server offline */
      }
    }
  }

  async function handleStartInterview() {
    if (!canStart) return
    setLoading(true)
    setError(null)
    interviewProgress.start()

    try {
      await interviewProgress.goToStep('connect')
      const health = await ensureRagEnabled()
      let generated: InterviewQuestion[]

      if (health?.aiConfigured) {
        await interviewProgress.goToStep('pdfs')
        const pending = pdfs.filter((p) => !p.indexed)
        if (pending.length > 0) {
          await indexPdfsForRag(
            pending.map((p) => ({ id: p.id, name: p.name, text: p.text })),
            true,
          )
          setPdfs((prev) => prev.map((p) => ({ ...p, indexed: true, indexing: false })))
        }

        await interviewProgress.goToStep('retrieve')
        await interviewProgress.goToStep('generate', 300)

        setLoadingMessage('Gerando perguntas com Llama…')
        const simulation = interviewProgress.simulateProgress(55, 88, 60000)

        try {
          const ragResult = await fetchRagQuestions(complaint, 6)
          simulation.cancel()
          await interviewProgress.goToStep('generate', 500)

          generated = ragResult.questions.map((q) => ({
            id: uuidv4(),
            text: q.text,
            source: q.source,
            relevanceScore: 1,
          }))
        } catch (fetchError) {
          simulation.cancel()
          throw fetchError
        }
      } else {
        await interviewProgress.goToStep('retrieve', 400)
        await interviewProgress.goToStep('generate', 400)
        generated = generateInterviewQuestions(complaint, pdfs, 6)
      }

      await interviewProgress.goToStep('done', 300)
      await interviewProgress.finish()

      setQuestions(generated)
      setAnswers(generated.map((q) => ({ questionId: q.id, answer: '' })))
      setStep('interview')
    } catch (err) {
      interviewProgress.cancel()
      setError(err instanceof Error ? err.message : 'Erro ao iniciar entrevista.')
    } finally {
      setLoading(false)
      setLoadingMessage('')
    }
  }

  function handleAnswerChange(questionId: string, answer: string) {
    setAnswers((prev) =>
      prev.map((a) => (a.questionId === questionId ? { ...a, answer } : a)),
    )
  }

  async function handleCompleteDiagnosis() {
    setLoading(true)
    setError(null)
    diagnosisProgress.start()

    try {
      await diagnosisProgress.goToStep('connect')
      const health = await ensureRagEnabled()
      let result: DiagnosisResult

      if (health?.aiConfigured) {
        await diagnosisProgress.goToStep('analyze', 400)

        const qaPairs = questions.map((q) => ({
          question: q.text,
          answer: answers.find((a) => a.questionId === q.id)?.answer ?? '',
        }))

        await diagnosisProgress.goToStep('retrieve')
        await diagnosisProgress.goToStep('generate', 300)

        setLoadingMessage('Gerando diagnóstico com Llama…')
        const simulation = diagnosisProgress.simulateProgress(55, 88, 60000)

        try {
          const ragResult = await fetchRagDiagnosis(complaint, qaPairs)
          simulation.cancel()
          await diagnosisProgress.goToStep('generate', 500)

          result = {
            summary: ragResult.summary,
            hypotheses: ragResult.hypotheses,
            recommendations: ragResult.recommendations,
            relevantExcerpts: ragResult.relevantExcerpts,
            confidence: ragResult.confidence,
          }
        } catch (fetchError) {
          simulation.cancel()
          throw fetchError
        }
      } else {
        await diagnosisProgress.goToStep('analyze', 400)
        await diagnosisProgress.goToStep('retrieve', 400)
        await diagnosisProgress.goToStep('generate', 400)
        result = generateDiagnosis(complaint, answers, questions, pdfs)
      }

      await diagnosisProgress.goToStep('done', 300)
      await diagnosisProgress.finish()

      setDiagnosis(result)
      setStep('diagnosis')
    } catch (err) {
      diagnosisProgress.cancel()
      setError(err instanceof Error ? err.message : 'Erro ao gerar diagnóstico.')
    } finally {
      setLoading(false)
      setLoadingMessage('')
    }
  }

  function handleNewSession() {
    setStep('setup')
    setComplaint('')
    setQuestions([])
    setAnswers([])
    setDiagnosis(null)
    setError(null)
  }

  const steps = [
    { id: 'setup', label: '1. Configuração' },
    { id: 'interview', label: '2. Entrevista' },
    { id: 'diagnosis', label: '3. Diagnóstico' },
  ]

  return (
    <div className="min-h-screen bg-[var(--color-surface)]">
      <Header />

      <LoadingProgressModal
        open={interviewProgress.active}
        progress={interviewProgress.progress}
        title="Preparando entrevista"
        subtitle="Analisando PDFs e gerando perguntas clínicas"
        steps={INTERVIEW_PROGRESS_STEPS}
        currentStepId={interviewProgress.currentStepId}
        variant="interview"
      />

      <LoadingProgressModal
        open={diagnosisProgress.active}
        progress={diagnosisProgress.progress}
        title="Gerando diagnóstico"
        subtitle="Correlacionando respostas com os materiais de referência"
        steps={DIAGNOSIS_PROGRESS_STEPS}
        currentStepId={diagnosisProgress.currentStepId}
        variant="diagnosis"
      />

      <LoadingProgressModal
        open={pdfProgress.active}
        progress={pdfProgress.progress}
        title="Processando PDF"
        subtitle={pdfUploadSubtitle ? `Arquivo: ${pdfUploadSubtitle}` : 'Preparando documento para a IA'}
        steps={PDF_UPLOAD_PROGRESS_STEPS}
        currentStepId={pdfProgress.currentStepId}
        variant="upload"
      />

      <main className="max-w-5xl mx-auto px-6 py-8">
        <AiStatusBanner />

        {error && (
          <div className="mb-6 px-4 py-3 rounded-xl border border-red-500/30 bg-red-500/10 text-sm text-red-300">
            {error}
          </div>
        )}

        <nav className="flex gap-2 mb-8 overflow-x-auto pb-2">
          {steps.map((s) => (
            <div
              key={s.id}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                step === s.id
                  ? 'bg-brand-500/20 text-brand-300 border border-brand-500/30'
                  : 'text-slate-500 border border-transparent'
              }`}
            >
              {s.label}
            </div>
          ))}
        </nav>

        {step === 'setup' && (
          <div className="space-y-10">
            <PdfUploader
              documents={pdfs}
              onDocumentsChange={setPdfs}
              onProcessFiles={handleProcessPdfFiles}
              onRemovePdf={handleRemovePdf}
              uploading={pdfUploading}
              error={pdfUploadError}
            />
            <ComplaintForm
              complaint={complaint}
              onComplaintChange={setComplaint}
              onStartInterview={handleStartInterview}
              canStart={canStart}
              loading={loading}
              loadingMessage={loadingMessage}
              waitingIndex={ragEnabled && pdfs.some((p) => p.indexing)}
            />
          </div>
        )}

        {step === 'interview' && (
          <Interview
            questions={questions}
            answers={answers}
            onAnswerChange={handleAnswerChange}
            onComplete={handleCompleteDiagnosis}
            onBack={() => setStep('setup')}
            loading={loading}
            loadingMessage={loadingMessage}
          />
        )}

        {step === 'diagnosis' && diagnosis && (
          <DiagnosisResultView result={diagnosis} onNewSession={handleNewSession} />
        )}
      </main>

      <footer className="max-w-5xl mx-auto px-6 py-6 text-center text-xs text-slate-600">
        PsiConecta © {new Date().getFullYear()} — Ferramenta de apoio clínico. Não substitui avaliação profissional.
      </footer>
    </div>
  )
}

export default App
