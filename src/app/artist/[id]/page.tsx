import { ArtistView } from "@/components/ArtistView";

export default async function ArtistPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ArtistView artistId={id} />;
}
