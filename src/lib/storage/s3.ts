import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export function isUploadEnabled(): boolean {
  return Boolean(
    process.env.S3_BUCKET &&
      process.env.S3_REGION &&
      process.env.S3_ACCESS_KEY_ID &&
      process.env.S3_SECRET_ACCESS_KEY,
  );
}

function getClient(): S3Client {
  return new S3Client({
    region: process.env.S3_REGION,
    endpoint: process.env.S3_ENDPOINT,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID!,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
    },
  });
}

export async function uploadImage(file: File, prefix = "uploads"): Promise<string | null> {
  if (!isUploadEnabled()) return null;
  if (!allowedMimeTypes.has(file.type) || file.size > MAX_FILE_SIZE) return null;
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const image = sharp(input, { failOn: "error" });
    const metadata = await image.metadata();
    if (!metadata.format || !["jpeg", "png", "webp"].includes(metadata.format)) return null;
    const output = await image
      .rotate()
      .resize({ width: 2_000, height: 2_000, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
    const key = `${prefix.replace(/^\/+|\/+$/g, "")}/${crypto.randomUUID()}.webp`;
    await getClient().send(
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        Body: output,
        ContentType: "image/webp",
      }),
    );
    const publicBaseUrl = process.env.S3_PUBLIC_URL?.replace(/\/$/, "");
    return publicBaseUrl ? `${publicBaseUrl}/${key}` : key;
  } catch {
    return null;
  }
}
