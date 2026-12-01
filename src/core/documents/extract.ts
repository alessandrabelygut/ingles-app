// Local text extraction. Files never leave the device.
import { stripMarkdown } from './terms'

export type DocType = 'pdf' | 'docx' | 'txt' | 'md'

export function docTypeOf(name: string): DocType | null {
  const ext = name.toLowerCase().split('.').pop()
  return ext === 'pdf' || ext === 'docx' || ext === 'txt' || ext === 'md' ? ext : null
}

async function pdfText(data: ArrayBuffer): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
  const pdf = await pdfjs.getDocument({ data, isEvalSupported: false }).promise
  const pages: string[] = []
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n)
    const content = await page.getTextContent()
    let line = ''
    const lines: string[] = []
    for (const item of content.items) {
      if (!('str' in item)) continue
      line += item.str
      if (item.hasEOL) { lines.push(line); line = '' } else if (!line.endsWith(' ')) line += ' '
    }
    if (line.trim()) lines.push(line)
    pages.push(lines.join('\n'))
  }
  return pages.join('\n\n')
}

async function docxText(data: ArrayBuffer): Promise<string> {
  const mammoth = await import('mammoth')
  const result = await mammoth.extractRawText({ arrayBuffer: data })
  return result.value
}

export async function extractText(file: File): Promise<{ type: DocType; text: string }> {
  const type = docTypeOf(file.name)
  if (!type) throw new Error('Formato não suportado. Use PDF, DOCX, TXT ou MD.')
  if (type === 'pdf') return { type, text: await pdfText(await file.arrayBuffer()) }
  if (type === 'docx') return { type, text: await docxText(await file.arrayBuffer()) }
  const raw = await file.text()
  return { type, text: type === 'md' ? stripMarkdown(raw) : raw }
}
