// Draws each showcase user an avatar and uploads it to the local RustFS, where the API serves
// uploaded avatars. Lorelei is a CC0 style: free to show in store screenshots, without credit.
import { Avatar, Style } from '@dicebear/core';
import lorelei from '@dicebear/styles/lorelei.json' with { type: 'json' };
import sharp from 'sharp';
import { uploadImage } from './storage';

const SIZE = 512;
const BACKGROUNDS = ['#b6e3f4', '#c0aede', '#d1d4f9', '#ffd5dc', '#ffdfbf', '#c7f0d8'];

const style = new Style(lorelei);

/** Returns the file name to store in `user.image`. */
export async function uploadAvatar(username: string, index: number): Promise<string> {
  const svg = new Avatar(style, { seed: username, size: SIZE }).toString();
  const png = await sharp(Buffer.from(svg))
    .resize(SIZE, SIZE)
    .flatten({ background: BACKGROUNDS[index % BACKGROUNDS.length] })
    .png({ compressionLevel: 9, palette: true })
    .toBuffer();
  return uploadImage('avatars', `showcase-${username}.png`, png, 'image/png');
}
