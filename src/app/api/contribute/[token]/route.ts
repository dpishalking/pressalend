import { contributionSubmitSchema } from "@/lib/validation/schemas";
import { limited, parseJson } from "@/server/http/route-helpers";
import { getContributionInvite, submitContribution } from "@/server/services/story-generator";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const invite = await getContributionInvite((await params).token);
  return invite
    ? Response.json(invite)
    : Response.json({ error: "Приглашение не найдено." }, { status: 404 });
}

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const rateLimited = limited(request, "contribute-submit", 8);
  if (rateLimited) return rateLimited;
  const parsed = await parseJson(request, contributionSubmitSchema);
  if ("response" in parsed) return parsed.response;
  if (parsed.data.inviteToken !== (await params).token) {
    return Response.json({ error: "Некорректный токен приглашения." }, { status: 400 });
  }
  const result = await submitContribution(parsed.data);
  return result
    ? Response.json(result)
    : Response.json({ error: "Приглашение недоступно или уже использовано." }, { status: 404 });
}
