import fs from 'node:fs/promises';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const pdfDir = 'C:/Users/ELCOT/.gemini/antigravity/scratch/sjctni-cs-chatbot/source-data/SJC_CS_Chatbot_Data/pdfs';
const outDir = 'C:/Users/ELCOT/.gemini/antigravity/brain/120b0649-5b47-4dfc-ae7a-07365801fa6a/scratch/pdf_text';
await fs.mkdir(outDir, { recursive: true });

const files = (await fs.readdir(pdfDir)).filter(f => f.toLowerCase().endsWith('.pdf'));
for (const file of files) {
  const fullPath = path.join(pdfDir, file);
  try {
    const data = new Uint8Array(await fs.readFile(fullPath));
    const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
    let pagesText = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items.map(it => it.str).filter(Boolean);
      const pageStr = strings.join(' ').replace(/\s+/g, ' ').trim();
      if (pageStr) pagesText.push(`[Page ${i}]\n${pageStr}`);
    }
    const fullText = pagesText.join('\n\n');
    await fs.writeFile(path.join(outDir, file + '.txt'), fullText, 'utf8');
    console.log(`${file}: ${doc.numPages} pages, ${fullText.length} chars`);
  } catch (err) {
    console.error(`ERROR ${file}:`, err.message);
  }
}
