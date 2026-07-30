import type { Metadata } from "next";
import { StoryView } from "@/components/story/StoryView";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: "Личный выпуск Retro Pressa",
    robots: { index: false, follow: false },
    alternates: { canonical: `/story/${slug}` },
  };
}

export default async function StoryPage({ params }: Props) {
  const { slug } = await params;
  return <StoryView slug={slug} />;
}
