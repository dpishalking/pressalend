import { StoryView } from "@/components/story/StoryView";

export default async function PrintStoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <StoryView slug={slug} printable />;
}
