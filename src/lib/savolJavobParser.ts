export interface ParsedSavol { savol: string; javob: string; link?: string }

export function parseSavolJavob(matn: string): ParsedSavol[] {
  const natija: ParsedSavol[] = [];
  if (!matn.trim()) return natija;
  const lines = matn.split('\n').map(l => l.trim());
  const savolRegex = /^(\d+)[.)\-]\s+(.*)/;
  const javobRegex = /^(javob|Javob|жavob|Жavob|жавоб|Жавоб|j|answer)\s*[:\:]\s*/i;
  const linkRegex = /^https?:\/\//i;
  let joriy: Partial<ParsedSavol> | null = null;
  let holat: 'savol' | 'javob' = 'savol';
  for (const line of lines) {
    if (!line) continue;
    const savolMatch = line.match(savolRegex);
    const isJavobBoshi = javobRegex.test(line);
    const isLink = linkRegex.test(line);
    if (savolMatch) {
      if (joriy?.savol && joriy?.javob) natija.push(joriy as ParsedSavol);
      const xom = savolMatch[2].trim();
      const toza = xom.replace(/^savol\s*[:\-—]\s*/i, '').trim();
      joriy = { savol: toza || xom }; holat = 'savol';
    } else if (isJavobBoshi) {
      if (joriy) { joriy.javob = line.replace(javobRegex, '').trim(); holat = 'javob'; }
    } else if (isLink) {
      if (joriy) joriy.link = line;
    } else if (joriy) {
      if (holat === 'javob') joriy.javob = (joriy.javob || '') + '\n' + line;
      else { joriy.javob = line; holat = 'javob'; }
    }
  }
  if (joriy?.savol && joriy?.javob) natija.push(joriy as ParsedSavol);
  return natija;
}
