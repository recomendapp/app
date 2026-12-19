// Draws each showcase user an avatar and uploads it to the local RustFS, where the API serves
// uploaded avatars. Lorelei is a CC0 style: free to show in store screenshots, without credit.
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Avatar, Style } from '@dicebear/core';
import lorelei from '@dicebear/styles/lorelei.json' with { type: 'json' };
import sharp from 'sharp';

const SIZE = 512;
const BACKGROUNDS = ['#b6e3f4', '#c0aede', '#d1d4f9', '#ffd5dc', '#ffdfbf', '#c7f0d8'];
// The API's storage folder for avatars (apps/api StorageFolders.AVATARS).
const FOLDER = 'avatars';

const style = new Style(lorelei);

const s3 = () => {
  const port = process.env['S3_PORT'] ?? '9900';
  return new S3Client({
    endpoint: `http://localhost:${port}`,
    region: process.env['S3_REGION'] ?? 'us-east-1',
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env['S3_ACCESS_KEY_ID'] ?? 'admin',
      secretAccessKey: process.env['S3_SECRET_ACCESS_KEY'] ?? 'password123',
    },
  });
};

/** Returns the file name to store in `user.image`. */
export async function uploadAvatar(username: string, index: number): Promise<string> {
  const svg = new Avatar(style, { seed: username, size: SIZE }).toString();
  const png = await sharp(Buffer.from(svg))
    .resize(SIZE, SIZE)
    .flatten({ background: BACKGROUNDS[index % BACKGROUNDS.length] })
    .png({ compressionLevel: 9, palette: true })
    .toBuffer();

  const filename = `showcase-${username}.png`;
  await s3().send(
    new PutObjectCommand({
      Bucket: process.env['S3_BUCKET'] ?? 'avatars',
      Key: `${FOLDER}/${filename}`,
      Body: png,
      ContentType: 'image/png',
    }),
  );
  return filename;
}
