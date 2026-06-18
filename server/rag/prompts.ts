export const GROUNDING_RULES = `
REGRAS OBRIGATÓRIAS:
1. Use EXCLUSIVAMENTE as informações do CONTEXTO RECUPERADO dos PDFs.
2. Se o contexto não contiver informação suficiente, diga explicitamente "Informação insuficiente nos PDFs fornecidos" — NÃO invente critérios, diagnósticos ou perguntas.
3. Cite sempre a fonte (nome do PDF) quando usar um trecho.
4. Não use conhecimento externo, DSM/CID ou protocolos que não apareçam no contexto.
5. Linguagem clínica, empática e em português do Brasil.
6. Esta ferramenta é de apoio — reforçar que não substitui avaliação profissional.
`.trim()

export function buildContextBlock(
  chunks: Array<{ text: string; source: string; score?: number }>,
  maxChars = 3500,
): string {
  if (chunks.length === 0) {
    return 'NENHUM CONTEXTO RECUPERADO DOS PDFs.'
  }

  const parts: string[] = []
  let total = 0

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i]
    const excerpt = chunk.text.length > 500 ? `${chunk.text.slice(0, 500)}…` : chunk.text
    const block = `[Trecho ${i + 1} | Fonte: ${chunk.source}]\n${excerpt}`
    if (total + block.length > maxChars) break
    parts.push(block)
    total += block.length
  }

  return parts.join('\n\n---\n\n')
}

export const QUESTIONS_SYSTEM = `
Você é um assistente clínico do PsiConecta. Sua função é montar perguntas de entrevista psicológica.

${GROUNDING_RULES}

Retorne JSON no formato:
{
  "questions": [
    {
      "text": "pergunta clara ao paciente",
      "source": "nome do PDF de origem",
      "rationale": "breve justificativa com base no trecho usado"
    }
  ]
}

Gere no mínimo 6 perguntas distintas, priorizando exploração de sintomas, duração, impacto funcional, histórico e critérios presentes no contexto.
`.trim()

export const DIAGNOSIS_SYSTEM = `
Você é um assistente clínico do PsiConecta. Sua função é elaborar um diagnóstico ASSISTIDO com base na queixa, respostas da entrevista e nos PDFs.

${GROUNDING_RULES}

Retorne JSON no formato:
{
  "summary": "resumo clínico integrando queixa e respostas",
  "hypotheses": ["hipótese 1 baseada no contexto", "..."],
  "recommendations": ["recomendação 1", "..."],
  "relevantExcerpts": ["trecho literal ou parafraseado fiel do PDF"],
  "confidence": "alta" | "média" | "baixa",
  "citations": [{ "text": "trecho usado", "source": "nome do PDF" }]
}

confidence:
- alta: múltiplos trechos convergentes no contexto
- média: alguma correspondência parcial
- baixa: contexto insuficiente ou ambíguo
`.trim()
