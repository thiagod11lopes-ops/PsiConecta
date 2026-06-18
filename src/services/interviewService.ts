import { v4 as uuidv4 } from 'uuid'
import type { DiagnosisResult, InterviewAnswer, InterviewQuestion, PdfDocument } from '../types'

const STOP_WORDS = new Set([
  'a', 'o', 'e', 'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas',
  'um', 'uma', 'uns', 'umas', 'para', 'por', 'com', 'sem', 'sobre', 'que', 'se',
  'ao', 'aos', 'à', 'às', 'eu', 'ele', 'ela', 'isso', 'como', 'mais', 'muito',
  'the', 'and', 'or', 'of', 'to', 'in', 'on', 'at', 'is', 'are', 'was', 'were',
])

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w))
}

function scoreText(text: string, keywords: string[]): number {
  const tokens = tokenize(text)
  if (tokens.length === 0 || keywords.length === 0) return 0
  const keywordSet = new Set(keywords)
  let score = 0
  for (const token of tokens) {
    if (keywordSet.has(token)) score += 2
    for (const kw of keywords) {
      if (token.includes(kw) || kw.includes(token)) score += 1
    }
  }
  return score / Math.sqrt(tokens.length)
}

function extractQuestionsFromPdf(text: string, pdfName: string): { text: string; source: string }[] {
  const results: { text: string; source: string }[] = []
  const sentences = text.split(/(?<=[.!?])\s+/)

  for (const sentence of sentences) {
    const trimmed = sentence.trim()
    if (trimmed.length < 15 || trimmed.length > 300) continue
    if (trimmed.includes('?')) {
      const question = trimmed.replace(/^\d+[\.\)]\s*/, '').trim()
      if (question.length >= 15) {
        results.push({ text: question.endsWith('?') ? question : `${question}?`, source: pdfName })
      }
    }
  }

  const questionPatterns = [
    /(?:pergunt[ae]|question[ae]?|investigar|avaliar|explorar)[:\s]+([^.!?]{15,200})/gi,
    /(?:o paciente|você|voce|sent[e|iu]|apresenta|relata)[^.!?]{10,150}\?/gi,
  ]

  for (const pattern of questionPatterns) {
    let match
    while ((match = pattern.exec(text)) !== null) {
      const q = (match[1] ?? match[0]).trim()
      if (q.length >= 15) {
        results.push({
          text: q.endsWith('?') ? q : `${q}?`,
          source: pdfName,
        })
      }
    }
  }

  return results
}

function generateQuestionsFromSections(text: string, pdfName: string, keywords: string[]): { text: string; source: string; score: number }[] {
  const paragraphs = text.split(/\n\n+|\.\s+(?=[A-Z])/).filter((p) => p.trim().length > 40)
  const generated: { text: string; source: string; score: number }[] = []

  const templates = [
    (topic: string) => `Há quanto tempo você tem apresentado sintomas relacionados a "${topic}"?`,
    (topic: string) => `Como os sintomas de "${topic}" afetam seu dia a dia e suas relações?`,
    (topic: string) => `Você já teve episódios semelhantes envolvendo "${topic}" no passado?`,
    (topic: string) => `Existem situações ou gatilhos que pioram os sintomas relacionados a "${topic}"?`,
    (topic: string) => `Você utiliza alguma estratégia para lidar com "${topic}"? Quais funcionam melhor?`,
    (topic: string) => `Há histórico familiar de condições relacionadas a "${topic}"?`,
    (topic: string) => `Como você descreveria a intensidade dos sintomas de "${topic}" (leve, moderada ou grave)?`,
    (topic: string) => `Os sintomas de "${topic}" interferem no seu sono, apetite ou concentração?`,
  ]

  for (const paragraph of paragraphs) {
    const score = scoreText(paragraph, keywords)
    if (score < 0.3) continue

    const topics = tokenize(paragraph).slice(0, 3)
    const topicLabel = topics.join(', ') || 'queixa principal'

    for (const template of templates) {
      generated.push({
        text: template(topicLabel),
        source: pdfName,
        score: score + 0.5,
      })
    }
  }

  return generated
}

export function generateInterviewQuestions(
  complaint: string,
  pdfs: PdfDocument[],
  minQuestions = 6,
): InterviewQuestion[] {
  const keywords = tokenize(complaint)
  const allCandidates: { text: string; source: string; score: number }[] = []

  for (const pdf of pdfs) {
    const extracted = extractQuestionsFromPdf(pdf.text, pdf.name)
    for (const q of extracted) {
      allCandidates.push({
        ...q,
        score: scoreText(q.text, keywords) + scoreText(pdf.text.slice(0, 5000), keywords) * 0.3,
      })
    }

    const generated = generateQuestionsFromSections(pdf.text, pdf.name, keywords)
    allCandidates.push(...generated)
  }

  if (allCandidates.length === 0) {
    const fallback = [
      'Quando os sintomas descritos começaram e como evoluíram?',
      'Com que frequência você apresenta esses sintomas?',
      'Quais situações parecem piorar ou melhorar sua condição?',
      'Como esses sintomas afetam seu trabalho, estudos ou relacionamentos?',
      'Você já buscou tratamento psicológico ou psiquiátrico anteriormente?',
      'Há histórico familiar de transtornos mentais ou emocionais?',
      'Como está seu sono, apetite e nível de energia ultimamente?',
      'Você sente esperança de melhora ou pensamentos de desesperança?',
    ]
    return fallback.slice(0, Math.max(minQuestions, 6)).map((text) => ({
      id: uuidv4(),
      text,
      source: 'Protocolo padrão',
      relevanceScore: 0.5,
    }))
  }

  const seen = new Set<string>()
  const unique = allCandidates
    .sort((a, b) => b.score - a.score)
    .filter((q) => {
      const key = q.text.toLowerCase().slice(0, 60)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

  const selected = unique.slice(0, Math.max(minQuestions, 8))

  while (selected.length < minQuestions) {
    selected.push({
      text: `Pode descrever com mais detalhes algum aspecto da sua queixa relacionado a "${keywords[0] ?? 'sintomas'}"?`,
      source: pdfs[0]?.name ?? 'Protocolo padrão',
      score: 0.4,
    })
  }

  return selected.map((q) => ({
    id: uuidv4(),
    text: q.text,
    source: q.source,
    relevanceScore: Math.min(q.score / 5, 1),
  }))
}

export function generateDiagnosis(
  complaint: string,
  answers: InterviewAnswer[],
  questions: InterviewQuestion[],
  pdfs: PdfDocument[],
): DiagnosisResult {
  const allText = pdfs.map((p) => p.text).join('\n\n')
  const keywords = [
    ...tokenize(complaint),
    ...answers.flatMap((a) => tokenize(a.answer)),
  ]

  const paragraphs = allText
    .split(/\n\n+|\.\s+(?=[A-ZÁÉÍÓÚ])/)
    .map((p) => p.trim())
    .filter((p) => p.length > 30)

  const scoredParagraphs = paragraphs
    .map((p) => ({ text: p, score: scoreText(p, keywords) }))
    .filter((p) => p.score > 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)

  const diagnosticPatterns = [
    /(?:diagn[oó]stico|crit[eé]rio|sintoma|transtorno|CID|DSM)[^.]{10,200}/gi,
    /(?:ansiedade|depress[aã]o|p[aâ]nico|TOC|TEPT|bipolar|fobia)[^.]{10,150}/gi,
  ]

  const hypotheses: string[] = []
  for (const pattern of diagnosticPatterns) {
    let match
    while ((match = pattern.exec(allText)) !== null) {
      const h = match[0].trim()
      if (h.length > 20 && h.length < 200 && !hypotheses.includes(h)) {
        if (scoreText(h, keywords) > 0.3) hypotheses.push(h)
      }
    }
  }

  const answerSummary = questions
    .map((q) => {
      const ans = answers.find((a) => a.questionId === q.id)?.answer ?? 'Não respondido'
      return `• ${q.text}\n  R: ${ans}`
    })
    .join('\n\n')

  const relevantExcerpts = scoredParagraphs.map((p) => p.text)

  const avgRelevance = scoredParagraphs.length > 0
    ? scoredParagraphs.reduce((s, p) => s + p.score, 0) / scoredParagraphs.length
    : 0

  const confidence: DiagnosisResult['confidence'] =
    avgRelevance > 2 ? 'alta' : avgRelevance > 1 ? 'média' : 'baixa'

  const summary = `Com base na queixa inicial ("${complaint.slice(0, 120)}${complaint.length > 120 ? '...' : ''}") e nas respostas da entrevista clínica, o sistema identificou padrões compatíveis com os materiais de referência carregados (${pdfs.map((p) => p.name).join(', ')}). ${hypotheses.length > 0 ? `Hipóteses clínicas sugeridas pelos documentos: ${hypotheses.slice(0, 3).join('; ')}.` : 'Recomenda-se avaliação clínica aprofundada com base nos protocolos disponíveis.'}`

  const recommendations = [
    'Este resultado é uma hipótese assistida por documentos — não substitui avaliação profissional.',
    'Correlacionar os achados com observação clínica direta e histórico completo do paciente.',
    relevantExcerpts.length > 0
      ? 'Consultar os trechos relevantes dos PDFs para validação dos critérios diagnósticos.'
      : 'Adicionar PDFs com critérios diagnósticos específicos para refinar a análise.',
    'Agendar sessão de devolutiva para discutir plano terapêutico individualizado.',
  ]

  if (answerSummary.includes('Não respondido')) {
    recommendations.unshift('Completar todas as respostas da entrevista para maior precisão diagnóstica.')
  }

  return {
    summary,
    hypotheses: hypotheses.slice(0, 5),
    recommendations,
    relevantExcerpts,
    confidence,
  }
}
