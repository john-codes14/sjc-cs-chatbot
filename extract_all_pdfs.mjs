import fs from 'node:fs/promises';
import path from 'node:path';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

const pdfDirs = [
  'C:/Users/ELCOT/.gemini/antigravity/scratch/sjctni-cs-chatbot/source-data/latest/SJC_CS_Chatbot_Data/pdfs',
  'C:/Users/ELCOT/.gemini/antigravity/scratch/sjctni-cs-chatbot/source-data/SJC_CS_Chatbot_Data/pdfs'
];
const outDir = 'C:/Users/ELCOT/.gemini/antigravity/scratch/sjctni-cs-chatbot/extracted_pdfs';
await fs.mkdir(outDir, { recursive: true });

for (const pdfDir of pdfDirs) {
  let files = [];
  try { files = (await fs.readdir(pdfDir)).filter(f => f.toLowerCase().endsWith('.pdf')); } catch { continue; }
  for (const file of files) {
    const outPath = path.join(outDir, file + '.json');
    try {
      await fs.access(outPath);
      continue; // already extracted
    } catch {}
    const fullPath = path.join(pdfDir, file);
    try {
      const data = new Uint8Array(await fs.readFile(fullPath));
      const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
      let pages = [];
      let totalChars = 0;
      const maxPages = Math.min(doc.numPages, 250);
      for (let i = 1; i <= maxPages; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        // Preserve line breaks roughly by checking y-transform changes
        let lines = [];
        let curLine = [];
        let lastY = null;
        for (const item of content.items) {
          if (!item.str) continue;
          const y = item.transform ? Math.round(item.transform[5]) : null;
          if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
            if (curLine.length) lines.push(curLine.join(' ').replace(/\s+/g, ' ').trim());
            curLine = [];
          }
          curLine.push(item.str);
          if (y !== null) lastY = y;
        }
        if (curLine.length) lines.push(curLine.join(' ').replace(/\s+/g, ' ').trim());
        const pageStr = lines.filter(Boolean).join('\n');
        if (pageStr) {
          pages.push({ page: i, text: pageStr });
          totalChars += pageStr.length;
        }
      }
      await fs.writeFile(outPath, JSON.stringify({ file, numPages: doc.numPages, totalChars, pages }, null, 2), 'utf8');
      console.log(`${file}: ${doc.numPages} pages, ${totalChars} chars`);
    } catch (err) {
      console.error(`ERROR ${file}:`, err.message);
    }
  }
}
