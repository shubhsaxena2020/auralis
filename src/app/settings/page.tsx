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
        <p className="text-sm font-medium text-[var(--text-primary)]">Not implemented in this release.</p>
        <p className="text-sm text-[var(--text-secondary)]">
          Demo Mode is currently the only functional playback mode. Spotify integration is architecturally reserved
          behind a <code className="rounded bg-[var(--surface)] px-1">MusicProvider</code> boundary
          (<code className="rounded bg-[var(--surface)] px-1">src/lib/spotify.ts</code>) for a future build, but no
          OAuth flow and no Web Playback SDK integration exist yet.
        </p>
        <p className="text-sm text-[var(--text-secondary)]">
          Setting <code className="rounded bg-[var(--surface)] px-1">SPOTIFY_CLIENT_ID</code>,{" "}
          <code className="rounded bg-[var(--surface)] px-1">SPOTIFY_CLIENT_SECRET</code>, and{" "}
          <code className="rounded bg-[var(--surface)] px-1">SPOTIFY_REDIRECT_URI</code> in the deployment environment
          does <span className="font-medium text-[var(--text-primary)]">not</span> activate anything by itself — it
          only flips the status below, which the app does not currently act on:
        </p>
        <p className="text-sm text-[var(--text-secondary)]">
          Environment variables detected:{" "}
          <span className={isSpotifyConfigured ? "font-medium text-[var(--accent)]" : "font-medium text-[var(--text-muted)]"}>
            {isSpotifyConfigured ? "yes" : "no"}
          </span>
        </p>
        <p className="text-sm text-[var(--text-secondary)]">When implemented, it will request only the scopes it needs:</p>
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
