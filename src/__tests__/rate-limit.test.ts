import { describe, it, expect, vi, beforeEach } from "vitest";
import { checkRateLimit, clearRateLimit, clearAllRateLimits } from "@/lib/rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("allows requests within the limit", () => {
    const key = "user:test-1";
    for (let i = 0; i < 5; i++) {
      const result = checkRateLimit(key, 10, 60_000);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(10 - (i + 1));
    }
  });

  it("blocks when limit is exceeded", () => {
    const key = "user:test-2";
    const maxRequests = 3;
    const windowMs = 60_000;

    for (let i = 0; i < maxRequests; i++) {
      checkRateLimit(key, maxRequests, windowMs);
    }
    const result = checkRateLimit(key, maxRequests, windowMs);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.retryAfterMs).toBeGreaterThan(0);
  });

  it("resets after the window expires", () => {
    const key = "user:test-3";
    const maxRequests = 2;
    const windowMs = 60_000;

    checkRateLimit(key, maxRequests, windowMs);
    checkRateLimit(key, maxRequests, windowMs);
    expect(checkRateLimit(key, maxRequests, windowMs).allowed).toBe(false);

    // Advance past the window
    vi.advanceTimersByTime(windowMs + 1);
    const result = checkRateLimit(key, maxRequests, windowMs);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(maxRequests - 1);
  });

  it("isolates different keys", () => {
    const maxRequests = 1;
    const windowMs = 60_000;

    checkRateLimit("user:a", maxRequests, windowMs);
    expect(checkRateLimit("user:a", maxRequests, windowMs).allowed).toBe(false);
    expect(checkRateLimit("user:b", maxRequests, windowMs).allowed).toBe(true);
  });

  // Edge Cases
  it("clearRateLimit removes the key so requests are allowed again immediately", () => {
    const key = "user:test-clear";
    const maxRequests = 1;
    const windowMs = 60_000;

    checkRateLimit(key, maxRequests, windowMs);
    expect(checkRateLimit(key, maxRequests, windowMs).allowed).toBe(false);

    clearRateLimit(key);
    expect(checkRateLimit(key, maxRequests, windowMs).allowed).toBe(true);
  });

  it("clearAllRateLimits allows all keys to pass again", () => {
    const windowMs = 60_000;
    checkRateLimit("user:x", 1, windowMs);
    checkRateLimit("user:y", 1, windowMs);
    expect(checkRateLimit("user:x", 1, windowMs).allowed).toBe(false);
    expect(checkRateLimit("user:y", 1, windowMs).allowed).toBe(false);

    clearAllRateLimits();
    expect(checkRateLimit("user:x", 1, windowMs).allowed).toBe(true);
    expect(checkRateLimit("user:y", 1, windowMs).allowed).toBe(true);
  });

  it("retryAfterMs decreases as time passes within the window", () => {
    const key = "user:test-retry";
    const maxRequests = 1;
    const windowMs = 60_000;

    checkRateLimit(key, maxRequests, windowMs);
    const first = checkRateLimit(key, maxRequests, windowMs);
    expect(first.allowed).toBe(false);

    vi.advanceTimersByTime(10_000);
    const later = checkRateLimit(key, maxRequests, windowMs);
    expect(later.retryAfterMs).toBeLessThan(first.retryAfterMs);
  });
});
