/** Páginas lidas no máximo: contratos são curtos; evita travar com PDFs enormes. */
const MAX_PAGES = 20;

/**
 * Extrai o texto de um PDF no próprio aparelho (pdf.js). Nada é enviado a
 * serviços externos e o arquivo não é guardado. A biblioteca só é baixada
 * quando a professora escolhe um contrato. PDF escaneado (imagem) não tem
 * texto: o resultado vem vazio.
 */
export async function readPdfText(file: File): Promise<string> {
  const [{ getDocument, GlobalWorkerOptions }, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  GlobalWorkerOptions.workerSrc = worker.default;
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await task.promise;
    const pages: string[] = [];
    for (
      let number = 1;
      number <= Math.min(pdf.numPages, MAX_PAGES);
      number++
    ) {
      const content = await (await pdf.getPage(number)).getTextContent();
      pages.push(
        content.items
          .map((item) =>
            'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '',
          )
          .join(''),
      );
    }
    return pages.join('\n');
  } finally {
    await task.destroy();
  }
}
