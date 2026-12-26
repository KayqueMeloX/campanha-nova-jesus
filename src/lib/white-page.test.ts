import { readFileSync } from "node:fs";
import { createElement } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BookCard } from "@/components/store/BookCard";
import { STORE_BOOKS } from "@/components/store/catalog";
import { OFFER_KITS } from "@/lib/offer-kits";

describe("public White Page catalog", () => {
  it("lists the four front collections at the live one-time prices", () => {
    expect(STORE_BOOKS.map((book) => [book.plan, book.price, book.title])).toEqual([
      ["27", 27, "Seed of Faith — 60 Sacred Prayers"],
      ["47", 47, "Roots of Faith — 120 Sacred Prayers"],
      ["77", 77, "Harvest of Faith — 180 Sacred Prayers"],
      ["100", 100, "Legacy of Faith — 240 Sacred Prayers"],
    ]);
    expect(STORE_BOOKS).toHaveLength(OFFER_KITS.length);
  });

  it("describes the delivered PDFs and members area without a subscription", () => {
    for (const book of STORE_BOOKS) {
      expect(book.includes.some((item) => item.includes("Sacred Prayers PDF"))).toBe(true);
      expect(book.includes).toContain("Members area access in the browser");
      expect(book.description).toMatch(/Instant download/);
    }
  });
});

describe("White Page copy", () => {
  const source = readFileSync("src/routes/index.tsx", "utf8");

  it("keeps the legal contacts and FAQ on the root page", () => {
    expect(source).toContain("Frequently asked questions");
    expect(source).toContain("support.fakko.solutions@gmail.com");
    expect(source).toContain('href="/refund"');
    expect(source).toContain('href="/support"');
    expect(source).toContain('href="/privacy"');
    expect(source).toContain('href="/terms"');
    expect(source).toContain("VENDEPAY_PAYMENTS_COPY");
    expect(source).toContain("processed by VendePay");
    expect(source).toContain("Payments are processed securely by VendePay.");
    expect(source).not.toContain("Whop");
  });

  it("does not put quiz, countdown or income claims on the root page", () => {
    expect(source).not.toMatch(/\/quiz/);
    expect(source).not.toMatch(/\/offer/);
    expect(source).not.toMatch(/countdown|limited time|only \d+ left/i);
    expect(source).not.toMatch(/miracle|get rich|income|make money|prosperity gospel/i);
  });

  it("sends each collection Buy now button through the VendePay checkout handoff", () => {
    window.history.replaceState({}, "", "/?utm_source=meta&fbclid=click");
    for (const book of STORE_BOOKS) {
      const { unmount } = render(createElement(BookCard, { book }));
      expect(screen.getByRole("link", { name: "Buy now" })).toHaveAttribute(
        "href",
        `/checkout/${book.plan}?utm_source=meta&fbclid=click&gateway=vendepay`,
      );
      unmount();
    }
  });

  it("names VendePay as the processor on the offer page", () => {
    const offer = readFileSync("src/routes/offer.tsx", "utf8");
    expect(offer).toContain("VENDEPAY_PAYMENTS_COPY");
    expect(offer).not.toContain("gatewayCopy().payments");
  });

  it("keeps the public White Page title and legal footer", () => {
    expect(source).toContain("My Faith Sanctuary — Christian Devotional E-books");
    expect(source).toContain("Refund Policy");
    expect(source).toContain("Privacy Policy");
    expect(source).toContain("Terms of Service");
  });
});
