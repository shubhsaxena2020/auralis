import { isSpotifyConfigured, SPOTIFY_SCOPES } from "@/lib/spotify";

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-8 pt-4">
      <h1 className="text-2xl font-bold tracking-tight">About &amp; Settings</h1>

      <section className="flex flex-col gap-2 rounded-[var(--radius-md)] bg-[var(--surface-elevated)] p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--text-muted)]">Demo Mode</h2>
        <p className="text-sm text-[var(--text-secondary)]">
          You&rsquo;re listening to an original, locally synthesized demo catalog. No real commercial audio is used —
          every track is generated in your browser. See NOTICE.md in the repository for details.
        </p>
      </section>

      <section className="flex flex-col gap-2 rounded-[var(--radius-md)] bg-[var(--surface-elevated)] p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--text-muted)]">Spotify Mode</h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Status:{" "}
          <span className={isSpotifyConfigured ? "font-medium text-[var(--accent)]" : "font-medium text-[var(--text-muted)]"}>
            {isSpotifyConfigured ? "Configured" : "Not configured"}
          </span>
        </p>
        <p className="text-sm text-[var(--text-secondary)]">
          Spotify Mode is an optional enhancement that activates automatically once{" "}
          <code className="rounded bg-[var(--surface)] px-1">SPOTIFY_CLIENT_ID</code>,{" "}
          <code className="rounded bg-[var(--surface)] px-1">SPOTIFY_CLIENT_SECRET</code>, and{" "}
          <code className="rounded bg-[var(--surface)] px-1">SPOTIFY_REDIRECT_URI</code> are set in the deployment
          environment. It has not been implemented in this build — the architecture reserves the
          <code className="rounded bg-[var(--surface)] px-1 ml-1">MusicProvider</code> boundary for it, but the OAuth
          flow and Web Playback SDK integration are not wired up. Requesting only the scopes actually needed:
        </p>
        <ul className="ml-4 list-disc text-sm text-[var(--text-secondary)]">
          {SPOTIFY_SCOPES.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2 rounded-[var(--radius-md)] bg-[var(--surface-elevated)] p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--text-muted)]">Legal</h2>
        <p className="text-sm text-[var(--text-secondary)]">
          Auralis is an independent portfolio project. It is not affiliated with, sponsored by, or endorsed by
          Spotify AB.
        </p>
      </section>
    </div>
  );
}
