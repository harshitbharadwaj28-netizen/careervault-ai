import { describe, it, expect } from "vitest";
import { buildCsv, escapeCsvCell } from "@/lib/export/csv";

describe("Phase 6 CSV Export & Formula-Injection Safety", () => {
  it("escapes commas, quotes, and newlines per RFC-4180", () => {
    expect(escapeCsvCell('Acme, "Labs"')).toBe('"Acme, ""Labs"""');
    expect(escapeCsvCell("Line1\nLine2")).toBe('"Line1\nLine2"');
    expect(escapeCsvCell(null)).toBe("");
  });

  it("neutralizes spreadsheet formula-injection prefixes", () => {
    expect(escapeCsvCell("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(escapeCsvCell("+1+1")).toBe("'+1+1");
    expect(escapeCsvCell("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
  });

  it("builds valid CRLF CSV documents", () => {
    const csv = buildCsv(
      ["company", "score"],
      [
        ["ABC Tech", 84],
        ["Nova, Inc.", 79],
      ]
    );
    expect(csv).toBe('company,score\r\nABC Tech,84\r\n"Nova, Inc.",79');
  });
});
