import mammoth from 'mammoth/mammoth.browser';
import type { ParsedSavol } from './savolJavobParser';
import { parseSavolJavob } from './savolJavobParser';

export interface FaylParseNatija {
  savollar: ParsedSavol[];
  sarlavhalar: string[]; // bob nomi bo'lishi mumkin bo'lgan katta sarlavhalar (masalan "1-SEMINAR. ...")
  matn: string;
  xato?: string;
}

async function matnOla(file: File): Promise<{ matn: string; sarlavhalar: string[] }> {
  const nom = file.name.toLowerCase();
  if (nom.endsWith('.docx')) {
    const arrayBuffer = await file.arrayBuffer();
    const natija = await mammoth.extractRawText({ arrayBuffer });
    return { matn: natija.value, sarlavhalar: [] };
  }
  if (nom.endsWith('.pdf')) {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url
    ).toString();
    const data = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data }).promise;
    let matn = '';
    const sarlavhalar: string[] = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      // Xuddi shu qatorga tegishli itemlarni birlashtiramiz
      let line = '';
      let lastY: number | null = null;
      const lines: string[] = [];
      for (const item of tc.items as any[]) {
        if (item.str === undefined) continue;
        const y = Math.round(item.transform[5]);
        if (lastY !== null && Math.abs(y - lastY) > 3) {
          lines.push(line.trim());
          line = '';
        }
        line += item.str + (item.hasEOL ? ' ' : '');
        lastY = y;
      }
      if (line.trim()) lines.push(line.trim());
      for (const l of lines) {
        if (l) matn += l + '\n';
        // Katta harfli uzun sarlavhalar (masalan SEMINAR sarlavhalari)
        const harflar = l.replace(/[^A-Za-zА-Яа-яЁёҚқҒғҲҳʻʼ'’]/g, '');
        if (harflar.length >= 10 && harflar === harflar.toUpperCase() && /\d\s*[-–]?\s*(SEMINAR|MAVZU|БОБ|BOB)/i.test(l)) {
          sarlavhalar.push(l);
        }
      }
      matn += '\n';
    }
    return { matn, sarlavhalar: [...new Set(sarlavhalar)] };
  }
  if (nom.endsWith('.txt') || nom.endsWith('.md')) {
    const text = await file.text();
    return { matn: text, sarlavhalar: [] };
  }
  if (nom.endsWith('.xlsx') || nom.endsWith('.xls') || nom.endsWith('.csv')) {
    const XLSX = await import('xlsx');
    const data = await file.arrayBuffer();
    const wb = XLSX.read(data, { type: 'array' });
    let matn = '';
    for (const sheetName of wb.SheetNames) {
      const csv = XLSX.utils.sheet_to_csv(wb.Sheets[sheetName]);
      matn += csv + '\n';
    }
    return { matn, sarlavhalar: [] };
  }
  throw new Error("Fayl formati tanilmadi. DOCX, PDF yoki TXT fayl yuklang.");
}

export async function fayldanSavolJavobOla(file: File): Promise<FaylParseNatija> {
  try {
    const { matn } = await matnOla(file);
    if (!matn.trim()) {
      return { savollar: [], sarlavhalar: [], matn: '', xato: "Fayldan matn o'qilmadi. Fayl bo'sh yoki skanerlangan rasm bo'lishi mumkin." };
    }
    const savollar = parseSavolJavob(matn);
    return { savollar, sarlavhalar: [], matn };
  } catch (e: any) {
    return { savollar: [], sarlavhalar: [], matn: '', xato: e?.message || "Faylni o'qishda xato." };
  }
}
