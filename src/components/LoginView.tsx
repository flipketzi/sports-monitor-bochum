import { BallArt, CourtArt } from "./art";

interface LoginViewProps {
  /** Server Action, die das Passwort prüft. */
  action: (form: FormData) => Promise<void>;
  /** Seite, zu der es nach dem Entsperren weitergeht. */
  next: string;
  /** Letzte Eingabe war falsch. */
  failed: boolean;
  /** Ist überhaupt ein Passwort hinterlegt? */
  configured: boolean;
}

/** Passwortmaske vor der App; nach einmaliger Eingabe merkt sich der Browser den Zugang. */
export function LoginView({ action, next, failed, configured }: LoginViewProps) {
  return (
    <main className="relative isolate grid min-h-screen place-items-center overflow-hidden bg-court px-4 py-12 text-court-line">
      <CourtArt className="absolute top-1/2 left-1/2 -z-10 w-[56rem] max-w-none -translate-x-1/2 -translate-y-1/2 rotate-[-8deg] text-court-line/10" />
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3">
          <BallArt className="size-10" />
          <h1 className="text-4xl leading-none font-extrabold font-stretch-condensed">
            Tennis Bochum
          </h1>
        </div>
        <p className="mt-3 text-court-line/80">
          Freie Plätze gibt’s gleich – erst einmal das Passwort, bitte.
        </p>

        {configured ? (
          <form
            action={action}
            className="mt-6 grid gap-3 rounded-xl border border-line bg-surface-raised p-5 text-ink shadow-[0_12px_32px_-12px_rgb(0_0_0/0.45)]"
          >
            <input type="hidden" name="weiter" value={next} />
            <label htmlFor="passwort" className="text-sm font-semibold">
              Passwort
            </label>
            <input
              id="passwort"
              name="passwort"
              type="password"
              required
              autoFocus
              autoComplete="current-password"
              aria-invalid={failed || undefined}
              aria-describedby={failed ? "passwort-fehler" : undefined}
              className="w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-ink focus:outline-2 focus:outline-accent aria-invalid:border-warning"
            />
            {failed && (
              <p id="passwort-fehler" role="alert" className="text-sm font-medium text-warning">
                Das Passwort stimmt nicht. Bitte noch einmal versuchen.
              </p>
            )}
            <button
              type="submit"
              className="mt-1 rounded-lg bg-ball px-6 py-2.5 font-bold text-on-ball hover:bg-ball-strong focus-visible:outline-2 focus-visible:outline-court"
            >
              Entsperren
            </button>
            <p className="text-xs text-ink-muted">Dieser Browser bleibt danach entsperrt.</p>
          </form>
        ) : (
          <p
            role="alert"
            className="mt-6 rounded-xl bg-warning-soft p-5 text-sm font-medium text-warning"
          >
            Es ist noch kein Passwort eingerichtet. Lege in <code>.env.local</code> die Variable{" "}
            <code>SPORTS_MONITOR_PASSWORD</code> an und starte die App neu.
          </p>
        )}
      </div>
    </main>
  );
}
