import { LoginRequiredError, ProviderError, UnexpectedFormatError } from "@/providers/errors";
import { HttpError, NetworkError, TimeoutError } from "./http/errors";
import { classifyError, SourceHealth } from "./source-health";

describe("classifyError", () => {
  it.each([
    [new LoginRequiredError("https://x.de"), "login-required"],
    [new UnexpectedFormatError("kaputt"), "format-changed"],
    [new ProviderError("out-of-range", "zu weit"), "out-of-range"],
    [new HttpError(503, "https://x.de"), "unreachable"],
    [new TimeoutError("https://x.de"), "unreachable"],
    [new NetworkError("https://x.de", new Error("ECONNRESET")), "unreachable"],
    [new Error("irgendwas"), "error"],
    ["kein Error-Objekt", "error"],
  ])("%s → %s", (error, outcome) => {
    expect(classifyError(error)).toBe(outcome);
  });
});

describe("SourceHealth", () => {
  it("hält pro Quelle nur den jüngsten Eintrag", () => {
    const health = new SourceHealth();
    const key = SourceHealth.key("club", "halle");
    expect(key).toBe("club/halle");
    expect(health.get(key)).toBeUndefined();
    const base = { checkedAt: "2027-01-07T10:00:00.000Z", date: "2027-01-07", durationMs: 5 };
    health.record(key, { ...base, outcome: "error" });
    health.record(key, { ...base, outcome: "ok", courts: 2 });
    expect(health.get(key)).toEqual({ ...base, outcome: "ok", courts: 2 });
  });
});
