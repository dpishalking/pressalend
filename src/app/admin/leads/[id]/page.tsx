import { LeadDetailView } from "@/components/admin/AdminViews";

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  return <LeadDetailView id={(await params).id} />;
}
