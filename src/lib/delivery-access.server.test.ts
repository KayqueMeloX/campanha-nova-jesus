import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  insert: vi.fn(),
  del: vi.fn(),
}));

vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: () => ({
      insert: (values: unknown) => ({
        select: () => ({ maybeSingle: () => db.insert(values) }),
      }),
      delete: () => ({ eq: db.del }),
    }),
  },
}));

describe("paid delivery claim", () => {
  beforeEach(() => {
    vi.resetModules();
    db.insert.mockReset();
    db.del.mockReset();
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it("claims a new order id so the delivery email can be sent", async () => {
    db.insert.mockResolvedValue({ data: { order_id: "order-1" }, error: null });
    const { claimPaidDelivery } = await import("./delivery-access.server");
    await expect(claimPaidDelivery("order-1", [{ title: "Seed of Faith", pdf: "a.pdf" }])).resolves.toBe(true);
    expect(db.insert).toHaveBeenCalledWith({ order_id: "order-1", items: [{ title: "Seed of Faith", pdf: "a.pdf" }] });
  });

  it("rejects a duplicate order id so the delivery email is not sent again", async () => {
    db.insert.mockResolvedValue({ data: null, error: { code: "23505" } });
    const { claimPaidDelivery } = await import("./delivery-access.server");
    await expect(claimPaidDelivery("order-1", [])).resolves.toBe(false);
  });

  it("throws when the store is unavailable so the webhook can still deliver", async () => {
    db.insert.mockResolvedValue({ data: null, error: { code: "57014" } });
    const { claimPaidDelivery } = await import("./delivery-access.server");
    await expect(claimPaidDelivery("order-1", [])).rejects.toThrow("Delivery claim failed");
  });
});
