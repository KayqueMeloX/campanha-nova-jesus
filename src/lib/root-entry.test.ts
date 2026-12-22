import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("root White Page entry", () => {
  const rootShell = readFileSync("src/routes/__root.tsx", "utf8");
  const indexRoute = readFileSync("src/routes/index.tsx", "utf8");

  it("does not ship a parser-blocking / to /quiz redirect script", () => {
    expect(existsSync("src/lib/root-entry.ts")).toBe(false);
    expect(rootShell).not.toContain("ROOT_ENTRY_SCRIPT");
    expect(rootShell).not.toMatch(/location\.replace\(['"]\/quiz/);
    expect(rootShell).not.toMatch(/pathname === ['"]\/['"]/);
  });

  it("keeps the White Page title on the root route source", () => {
    expect(indexRoute).toContain('createFileRoute("/")');
    expect(indexRoute).toContain("My Faith Sanctuary — Christian Devotional E-books");
    expect(indexRoute).not.toMatch(/\/quiz/);
  });
});
