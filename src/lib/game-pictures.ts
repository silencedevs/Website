import { resolve } from 'node:path';
import sharp from 'sharp';
import cache from '../../data/roblox-cache.json';

// Roblox only gives large PNG files. The pages show these smaller ones, the link previews keep the original.
const COVERS = [480, 768];
const ICON = 192;

const entries = Object.entries(cache).flatMap(([id, { image, icon }]) => [
  ...COVERS.map((width) => ({ file: `${id}-cover-${width}`, source: image, width })),
  { file: `${id}-icon`, source: icon, width: ICON },
]);

export const gamePictures = await Promise.all(entries.map(async ({ file, source, width }) => ({
  file,
  picture: await sharp(resolve('public', source)).resize(width).webp({ quality: 84 }).toBuffer(),
})));
