import { ContributeView } from "@/components/story/ContributeView";

export default async function ContributePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ContributeView token={token} />;
}
