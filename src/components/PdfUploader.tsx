import { useRef } from 'react'
import { FileText, Trash2, Upload, Loader2, CheckCircle2 } from 'lucide-react'
import type { PdfDocument } from '../types'

interface PdfUploaderProps {
  documents: PdfDocument[]
  onDocumentsChange: (docs: PdfDocument[]) => void
  onProcessFiles: (files: FileList) => Promise<void>
  onRemovePdf?: (pdfId: string) => Promise<void>
  uploading?: boolean
  error?: string | null
}

export function PdfUploader({
  documents,
  onDocumentsChange,
  onProcessFiles,
  onRemovePdf,
  uploading = false,
  error = null,
}: PdfUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleFiles(files: FileList | null) {
    if (!files?.length || uploading) return
    try {
      await onProcessFiles(files)
    } finally {
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function removeDoc(id: string) {
    if (onRemovePdf) await onRemovePdf(id)
    onDocumentsChange(documents.filter((d) => d.id !== id))
  }

  return (
    <section className="animate-fade-in">
      <div className="flex items-center gap-2 mb-4">
        <FileText className="w-5 h-5 text-brand-400" />
        <h2 className="font-display text-lg font-semibold text-white">
          Materiais de Referência (PDF)
        </h2>
      </div>

      <div
        onClick={() => !uploading && inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          handleFiles(e.dataTransfer.files)
        }}
        className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all
          ${uploading
            ? 'border-brand-500/30 bg-brand-500/5 cursor-wait'
            : 'border-[var(--color-border)] hover:border-brand-500/50 hover:bg-brand-500/5'
          }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        {uploading ? (
          <Loader2 className="w-10 h-10 text-brand-400 mx-auto mb-3 animate-spin" />
        ) : (
          <Upload className="w-10 h-10 text-slate-500 mx-auto mb-3" />
        )}
        <p className="text-slate-300 font-medium">
          {uploading ? 'Processando PDF…' : 'Arraste PDFs ou clique para adicionar'}
        </p>
        <p className="text-sm text-slate-500 mt-1">
          A indexação na IA ocorre ao adicionar — a entrevista fica mais rápida
        </p>
      </div>

      {error && (
        <p className="mt-3 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2">
          {error}
        </p>
      )}

      {documents.length > 0 && (
        <ul className="mt-4 space-y-2">
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[var(--color-surface-card)] border border-[var(--color-border)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="w-4 h-4 text-brand-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-200 truncate">{doc.name}</p>
                  <p className="text-xs text-slate-500">
                    {doc.text.length.toLocaleString('pt-BR')} caracteres
                    {doc.indexing && ' · indexando…'}
                    {doc.indexed && !doc.indexing && (
                      <span className="text-brand-400"> · pronto para IA</span>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {doc.indexed && !doc.indexing && (
                  <CheckCircle2 className="w-4 h-4 text-brand-400" />
                )}
                {doc.indexing && <Loader2 className="w-4 h-4 text-brand-400 animate-spin" />}
                <button
                  type="button"
                  onClick={() => removeDoc(doc.id)}
                  disabled={uploading}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-40"
                  aria-label={`Remover ${doc.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
