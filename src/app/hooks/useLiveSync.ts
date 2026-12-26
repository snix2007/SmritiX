import { useEffect, useRef } from "react";

type SyncScope =
  | "accounts"
  | "topics"
  | "question_banks"
  | "questions"
  | "syllabi"
  | "all"
  | "connected";

/**
 * Keeps frontend views fresh whenever shared records change on the server or database.
 * Uses server-sent change notices plus tab-focus refresh (no vendor SDK or keys on client).
 */
export function useLiveSync(
  scopes: SyncScope[],
  onChange: () => void,
  enabled = true,
): void {
  const cbRef = useRef(onChange);
  cbRef.current = onChange;

  const scopesKey = scopes.join(",");

  useEffect(() => {
    if (!enabled) return;

    const allowed = new Set(scopesKey.split(",").filter(Boolean));
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        cbRef.current();
      }, 150);
    };

    let source: EventSource | null = null;
    try {
      if (typeof EventSource !== "undefined") {
        source = new EventSource("/api/live/events");
        source.onmessage = (evt) => {
          try {
            const payload = JSON.parse(evt.data) as { scope?: string };
            const incoming = payload.scope || "";
            if (incoming === "connected") return;
            if (incoming === "all" || allowed.has("all") || allowed.has(incoming)) {
              schedule();
            }
          } catch {
            // Ignore non-JSON heartbeat payloads
          }
        };
      }
    } catch {
      // Fallback listeners below still keep view fresh
    }

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        schedule();
      }
    };
    const handleFocus = () => {
      schedule();
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);

    // Gentle fallback refresh while visible (covers cases where live publication isn't enabled yet)
    const fallbackPoll = setInterval(() => {
      if (document.visibilityState === "visible") {
        cbRef.current();
      }
    }, 20_000);

    return () => {
      if (timer) clearTimeout(timer);
      clearInterval(fallbackPoll);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
      source?.close();
    };
  }, [enabled, scopesKey]);
}
