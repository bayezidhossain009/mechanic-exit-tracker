/**
 * Report exports: CSV, JSON, Excel and PDF. On Android files land in
 * {Data}/Mechanic Exit Tracker/Reports/; on web the browser downloads them.
 */
import type { FloorProfile } from "@/models";
import { REPORTS_DIR, writeBase64File, writeTextFile, type WrittenFile } from "./StorageService";

export interface ReportRow {
  date: string;
  regular: string;
  final: string;
  remark: string;
  mechanic: string;
  card: string;
  present: string;
  stayed: string;
  exitTime: string;
}

export interface ReportSummary {
  from: string;
  to: string;
  sessions: number;
  present: number;
  stayed: number;
}

const CSV_HEADERS = [
  "Date",
  "Regular Leave",
  "Final Leave",
  "Mechanic",
  "Card",
  "Present",
  "Stayed",
  "Exit Time",
  "Remark",
];

function baseFilename(summary: ReportSummary): string {
  return `mechanic-exit-report-${summary.from || "all"}_${summary.to || "all"}`;
}

function escapeCsv(value: string | undefined): string {
  const v = (value ?? "").toString().replaceAll('"', '""');
  return `"${v}"`;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
  }
  return btoa(binary);
}

export const ExportService = {
  async csv(rows: ReportRow[], summary: ReportSummary): Promise<WrittenFile> {
    const lines = [CSV_HEADERS.join(",")];
    for (const r of rows) {
      lines.push(
        [r.date, r.regular, r.final, r.mechanic, r.card, r.present, r.stayed, r.exitTime, r.remark]
          .map(escapeCsv)
          .join(","),
      );
    }
    return writeTextFile(REPORTS_DIR, `${baseFilename(summary)}.csv`, lines.join("\n"), "text/csv");
  },

  async json(rows: ReportRow[], summary: ReportSummary): Promise<WrittenFile> {
    const contents = JSON.stringify({ summary, rows }, null, 2);
    return writeTextFile(
      REPORTS_DIR,
      `${baseFilename(summary)}.json`,
      contents,
      "application/json",
    );
  },

  async xlsx(rows: ReportRow[], summary: ReportSummary): Promise<WrittenFile> {
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");
    const bytes = XLSX.write(wb, { type: "array", bookType: "xlsx" }) as Uint8Array;
    return writeBase64File(
      REPORTS_DIR,
      `${baseFilename(summary)}.xlsx`,
      bytesToBase64(bytes),
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
  },

  async pdf(rows: ReportRow[], summary: ReportSummary, profile: FloorProfile | undefined): Promise<WrittenFile> {
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import("jspdf"),
      import("jspdf-autotable"),
    ]);
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();

    doc.setFillColor(31, 63, 150);
    doc.rect(0, 0, pageW, 70, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Mechanic Exit & Attendance Report", 40, 32);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text("BOTTOMS GALLERY PVT. LTD.", 40, 52);

    doc.setTextColor(20, 20, 20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text("Report Details", 40, 100);
    doc.setDrawColor(200);
    doc.line(40, 106, pageW - 40, 106);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const detailY = 124;
    doc.text(`Floor: ${profile?.floor_number ?? "—"}`, 40, detailY);
    doc.text(`Supervisor: ${profile?.supervisor_name ?? "—"}`, 200, detailY);
    doc.text(`Card: ${profile?.supervisor_card ?? "—"}`, 400, detailY);
    doc.text(`Period: ${summary.from || "—"}  to  ${summary.to || "—"}`, 40, detailY + 16);
    doc.text(
      `Sessions: ${summary.sessions}   Present: ${summary.present}   Stayed: ${summary.stayed}`,
      40,
      detailY + 32,
    );

    let cursorY = detailY + 56;
    const byDate = new Map<string, ReportRow[]>();
    for (const r of rows) {
      const list = byDate.get(r.date) ?? [];
      list.push(r);
      byDate.set(r.date, list);
    }
    const sortedDates = Array.from(byDate.keys()).sort();
    for (const date of sortedDates) {
      const dayRows = byDate.get(date) ?? [];
      const first = dayRows[0];
      if (!first) continue;
      const dateLabel = new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text(`Duty Date: ${dateLabel}`, 40, cursorY);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.text(`Reg. Leave: ${first.regular}   Final Leave: ${first.final}`, 40, cursorY + 14);
      autoTable(doc, {
        startY: cursorY + 22,
        head: [["Mechanic", "Card No", "Presence", "Stayed After Regular Duty", "Exit Time"]],
        body: dayRows.map((r) => [r.mechanic, r.card, r.present, r.stayed, r.exitTime || "—"]),
        styles: { fontSize: 9, cellPadding: 5 },
        headStyles: { fillColor: [31, 63, 150], textColor: 255, fontStyle: "bold" },
        alternateRowStyles: { fillColor: [245, 247, 252] },
        margin: { left: 40, right: 40 },
      });
      const withTable = doc as unknown as { lastAutoTable?: { finalY?: number } };
      cursorY = (withTable.lastAutoTable?.finalY ?? cursorY) + 24;
      if (cursorY > doc.internal.pageSize.getHeight() - 80) {
        doc.addPage();
        cursorY = 60;
      }
    }

    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(120);
      doc.text(
        `Mechanic Exit Tracker · Generated ${new Date().toLocaleString()}`,
        40,
        doc.internal.pageSize.getHeight() - 24,
      );
      doc.text(`Page ${i} / ${pageCount}`, pageW - 80, doc.internal.pageSize.getHeight() - 24);
    }

    const arrayBuffer = doc.output("arraybuffer") as ArrayBuffer;
    return writeBase64File(
      REPORTS_DIR,
      `${baseFilename(summary)}.pdf`,
      bytesToBase64(new Uint8Array(arrayBuffer)),
      "application/pdf",
    );
  },
};