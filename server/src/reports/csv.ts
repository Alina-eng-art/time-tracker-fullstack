export interface ReportRow {
  taskId: string;
  title: string;
  seconds: number;
}

const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;

const clock = (totalSeconds: number) => {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
};

/** CSV с разделителем «;» — так его правильно открывает Excel. */
export function buildCsv(rows: ReportRow[]): string {
  const lines = ["Задача;Секунди;Час"];
  for (const r of rows) {
    lines.push(`${esc(r.title)};${r.seconds};${clock(r.seconds)}`);
  }
  return lines.join("\n");
}
