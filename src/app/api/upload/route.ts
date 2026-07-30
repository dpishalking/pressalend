import { isUploadEnabled, uploadImage } from "@/lib/storage/s3";
import { limited } from "@/server/http/route-helpers";

export async function POST(request: Request) {
  const rateLimited = limited(request, "upload", 10);
  if (rateLimited) return rateLimited;
  if (!isUploadEnabled()) return Response.json({ error: "Загрузка изображений пока недоступна. Продолжите без фотографии." }, { status: 503 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Выберите изображение." }, { status: 400 });
  const url = await uploadImage(file, "story-covers");
  return url ? Response.json({ url }) : Response.json({ error: "Не удалось загрузить изображение." }, { status: 400 });
}
