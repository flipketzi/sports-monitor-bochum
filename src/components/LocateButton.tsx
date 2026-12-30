"use client";

import { useState, useTransition } from "react";

interface LocateButtonProps {
  setStart: (form: FormData) => Promise<void>;
}

/**
 * Übernimmt den Standort des Browsers als Startpunkt. Die Position geht nur an den
 * eigenen Server (gerundet auf ~100 m), nicht an Dritte.
 */
export function LocateButton({ setStart }: LocateButtonProps) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function locate() {
    if (!("geolocation" in navigator)) {
      setError("Dieser Browser kann den Standort nicht bestimmen.");
      return;
    }
    setError(undefined);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const form = new FormData();
        form.set("lat", String(position.coords.latitude));
        form.set("lon", String(position.coords.longitude));
        startTransition(() => setStart(form));
      },
      () => setError("Standort nicht verfügbar – bitte einen Stadtteil wählen."),
      { maximumAge: 10 * 60 * 1000, timeout: 10_000 },
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={locate}
        disabled={pending}
        className="rounded-lg border border-line px-3 py-2 text-sm font-medium text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50"
      >
        {pending ? "Wird übernommen …" : "Meinen Standort verwenden"}
      </button>
      {error && (
        <p role="alert" className="text-xs text-warning">
          {error}
        </p>
      )}
    </div>
  );
}
