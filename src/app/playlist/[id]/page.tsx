import { PlaylistView } from "@/components/PlaylistView";
import { redirect } from "next/navigation";

export default async function PlaylistPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // The reference snapshot is an archived implementation detail now. Keep
  // its old URL valid, but send direct visitors to the canonical user-facing
  // Liked Songs collection instead of advertising a duplicate playlist.
  if (id === "reference-liked-songs") redirect("/collection/tracks");
  return <PlaylistView playlistId={id} />;
}
