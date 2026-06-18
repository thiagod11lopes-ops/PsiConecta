import * as pdfjsLib from 'pdfjs-dist'

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString()

const PAGE_BATCH = 6

export async function extractTextFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise
  const pages: string[] = new Array(pdf.numPages)

  for (let batchStart = 1; batchStart <= pdf.numPages; batchStart += PAGE_BATCH) {
    const batchEnd = Math.min(batchStart + PAGE_BATCH - 1, pdf.numPages)
    const batchPages = await Promise.all(
      Array.from({ length: batchEnd - batchStart + 1 }, async (_, offset) => {
        const pageNum = batchStart + offset
        const page = await pdf.getPage(pageNum)
        const content = await page.getTextContent()
        return content.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
      }),
    )
    batchPages.forEach((text, offset) => {
      pages[batchStart - 1 + offset] = text
    })
  }

  return pages.join('\n\n').replace(/\s+/g, ' ').trim()
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
