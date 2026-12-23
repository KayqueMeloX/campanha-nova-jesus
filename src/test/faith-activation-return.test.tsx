import { render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { assignLocation } from "@/lib/browser-nav";

const { redirect } = vi.hoisted(() => ({
  redirect: vi.fn((opts: { href?: string; replace?: boolean }) => {
    const error = new Error("redirect");
    (error as Error & { opts: { href?: string; replace?: boolean } }).opts = opts;
    throw error;
  }),
}));

vi.mock("@/lib/browser-nav", () => ({ assignLocation: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useNavigate: () => vi.fn(),
  redirect,
}));

import { Route as activation } from "@/routes/faith-activation";

const Page = activation.options.component as ComponentType;
const beforeLoad = activation.options.beforeLoad as (ctx: {
  location: { searchStr: string };
}) => void;

describe("faith activation Whop return", () => {
  beforeEach(() => {
    redirect.mockClear();
    vi.mocked(assignLocation).mockClear();
    window.history.pushState({}, "", "/faith-activation");
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("keeps a succeeded return on the upsell", () => {
    expect(() =>
      beforeLoad({
        location: { searchStr: "?gateway=whop&plan=47&status=succeeded&payment=pay_abc" },
      }),
    ).not.toThrow();
    window.history.pushState(
      {},
      "",
      "/faith-activation?gateway=whop&plan=47&status=succeeded&payment=pay_abc",
    );
    render(<Page />);
    expect(screen.getByText(/Watch this short message/)).toBeInTheDocument();
    expect(vi.mocked(assignLocation)).not.toHaveBeenCalled();
  });

  it("sends failed and canceled returns back to the kit checkout", () => {
    expect(() =>
      beforeLoad({
        location: {
          searchStr: "?gateway=whop&plan=harvest&status=failed&payment=pay_abc&utm_source=meta",
        },
      }),
    ).toThrow(
      expect.objectContaining({
        opts: { href: expect.stringContaining("/checkout/77?"), replace: true },
      }),
    );

    window.history.pushState(
      {},
      "",
      "/faith-activation?gateway=whop&plan=47&status=canceled&payment=pay_abc&utm_source=meta",
    );
    render(<Page />);
    expect(screen.queryByText(/Watch this short message/)).not.toBeInTheDocument();
    const href = String(vi.mocked(assignLocation).mock.calls[0]?.[0]);
    expect(href).toBe("/checkout/47?utm_source=meta&retry=canceled");
  });
});
