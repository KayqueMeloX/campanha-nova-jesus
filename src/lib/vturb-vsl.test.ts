import { afterEach, describe, expect, it } from "vitest";
import {
  VTURB_RESUME_AFTER_SECONDS,
  clearVturbProgress,
  readVturbProgress,
  shouldOfferVturbResume,
  vturbFakeProgressPercent,
  writeVturbProgress,
} from "./vturb-vsl";

const KEY = "test_vturb_progress";

afterEach(() => {
  localStorage.clear();
});

describe("VTurb fake progress curve", () => {
  it("starts at 0, finishes at 100, and races ahead of linear time early", () => {
    expect(vturbFakeProgressPercent(0, 100)).toBe(0);
    expect(vturbFakeProgressPercent(100, 100)).toBe(100);
    expect(vturbFakeProgressPercent(25, 100)).toBeGreaterThan(49);
    expect(vturbFakeProgressPercent(25, 100)).toBeLessThan(51);
    expect(vturbFakeProgressPercent(10, 100)).toBeGreaterThan(30);
    expect(vturbFakeProgressPercent(80, 100)).toBeLessThan(90);
    expect(vturbFakeProgressPercent(80, 100)).toBeGreaterThan(80);
  });

  it("stays at 0 when duration is missing", () => {
    expect(vturbFakeProgressPercent(12, 0)).toBe(0);
    expect(vturbFakeProgressPercent(12, Number.NaN)).toBe(0);
  });
});

describe("VTurb resume storage", () => {
  it("saves only after the resume threshold and clears on demand", () => {
    writeVturbProgress(KEY, VTURB_RESUME_AFTER_SECONDS - 1, 100);
    expect(readVturbProgress(KEY)).toBeNull();
    writeVturbProgress(KEY, 18, 103);
    expect(readVturbProgress(KEY)).toEqual({ seconds: 18, duration: 103 });
    expect(shouldOfferVturbResume(readVturbProgress(KEY))).toBe(true);
    clearVturbProgress(KEY);
    expect(readVturbProgress(KEY)).toBeNull();
  });

  it("does not offer resume for a finished watch", () => {
    expect(shouldOfferVturbResume({ seconds: 102.2, duration: 103 })).toBe(false);
    expect(shouldOfferVturbResume({ seconds: 9, duration: 103 })).toBe(false);
  });
});
