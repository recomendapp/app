// Uploads the seed's generated images to the local RustFS, in the folders the API serves them from
// (apps/api StorageFolders).
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

let client: S3Client | undefined;

const s3 = () =>
  (client ??= new S3Client({
    endpoint: `http://localhost:${process.env['S3_PORT'] ?? '9900'}`,
    region: process.env['S3_REGION'] ?? 'us-east-1',
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env['S3_ACCESS_KEY_ID'] ?? 'admin',
      secretAccessKey: process.env['S3_SECRET_ACCESS_KEY'] ?? 'password123',
    },
  }));

export async function uploadImage(
  folder: 'avatars' | 'playlist-posters',
  filename: string,
  body: Buffer,
  contentType: 'image/png' | 'image/webp',
): Promise<string> {
  await s3().send(
    new PutObjectCommand({
      Bucket: process.env['S3_BUCKET'] ?? 'avatars',
      Key: `${folder}/${filename}`,
      Body: body,
      ContentType: contentType,
    }),
  );
  return filename;
}
