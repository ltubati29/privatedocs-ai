import * as pdfjs from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

async function extractPdfText(file: File): Promise<string> {
  const fileBuffer = await file.arrayBuffer();

  const pdfDocument = await pdfjs.getDocument({
    data: fileBuffer,
  }).promise;

  const pageTexts: string[] = [];

  for (
    let pageNumber = 1;
    pageNumber <= pdfDocument.numPages;
    pageNumber += 1
  ) {
    const page = await pdfDocument.getPage(pageNumber);
    const textContent = await page.getTextContent();

    const pageText = textContent.items
      .map((item) => {
        if ("str" in item) {
          return item.str;
        }

        return "";
      })
      .join(" ");

    pageTexts.push(pageText);
  }

  return pageTexts.join("\n\n");
}

async function extractTxtText(file: File): Promise<string> {
  return file.text();
}

export async function extractDocumentText(file: File): Promise<string> {
  const fileName = file.name.toLowerCase();

  if (file.type === "application/pdf" || fileName.endsWith(".pdf")) {
    return extractPdfText(file);
  }

  if (file.type === "text/plain" || fileName.endsWith(".txt")) {
    return extractTxtText(file);
  }

  throw new Error("Only PDF and TXT documents are supported.");
}