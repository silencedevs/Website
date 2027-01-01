import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import sharp, { type OverlayOptions } from 'sharp';
import executors from '../../data/executors.json';
import projects from '../../data/projects.json';
import cache from '../../data/roblox-cache.json';

// The pictures that Discord, Google and others show next to a link. They are made while the website is built, so new games
// and executors are always in them. A single game simply uses its own picture.
const WIDTH = 1200;
const HEIGHT = 630;

const asset = (path: string) => resolve('src/assets', path);

interface Piece { path: string; width: number; height?: number; x: number; y: number; shape?: (width: number, height: number) => string; tile?: boolean }

const rounded = (radius: number) => (width: number, height: number) => `<rect width="${width}" height="${height}" rx="${radius}"/>`;

const squircle = (width: number, height: number) => {
  const curve = (value: number) => Math.sign(value) * Math.abs(value) ** 0.45;
  const points = Array.from({ length: 180 }, (_, step) => {
    const angle = (step * Math.PI) / 90;
    return `${(width / 2) * (1 + curve(Math.cos(angle)))},${(height / 2) * (1 + curve(Math.sin(angle)))}`;
  });
  return `<polygon points="${points.join(' ')}"/>`;
};

const TILE = '#2a2829';
const SHADOW = 40;
const EDGE = 200;

async function place({ path, width, height, x, y, shape, tile }: Piece): Promise<OverlayOptions[]> {
  let picture = sharp(path).resize(width, height, { fit: 'cover' }).ensureAlpha();
  // Logos with a background of their own already fill the tile.
  if (tile && !(await sharp(path).stats()).isOpaque) {
    const space = Math.round(width * 0.14);
    const logo = await sharp(path).resize(width - 2 * space).extend({ top: space, bottom: space, left: space, right: space, background: '#0000' }).png().toBuffer();
    picture = sharp(await sharp(logo).flatten({ background: TILE }).png().toBuffer()).ensureAlpha();
  }
  if (shape) {
    const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${shape(width, height!)}</svg>`);
    picture = sharp(await picture.composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer());
  }
  const input = await picture.png().toBuffer();
  const space = { top: SHADOW, bottom: SHADOW, left: SHADOW, right: SHADOW, background: '#0000' };
  const shadow = await sharp(await sharp(input).linear([0, 0, 0, 0.7], [0, 0, 0, 0]).extend(space).png().toBuffer()).blur(16).png().toBuffer();
  return [
    { input: shadow, left: x - SHADOW, top: y - SHADOW + 14 },
    { input, left: x, top: y },
  ];
}

async function draw(...pieces: Piece[]) {
  const layers = (await Promise.all(pieces.map(place))).flat();
  // Shadows may reach over the edge, so everything is put on a larger picture that is cut to size at the end.
  const space = { top: EDGE, bottom: EDGE, left: EDGE, right: EDGE };
  const ground = await sharp(asset('background.webp')).resize(WIDTH, HEIGHT).extend(space).png().toBuffer();
  const large = await sharp(ground).composite(layers.map((layer) => ({ ...layer, left: layer.left! + EDGE, top: layer.top! + EDGE }))).png().toBuffer();
  const picture = await sharp(large).extract({ left: EDGE, top: EDGE, width: WIDTH, height: HEIGHT }).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
  // A changed picture gets a new address, because Discord keeps pictures by their address.
  const version = createHash('sha256').update(picture).digest('hex').slice(0, 8);
  return { picture, version };
}

const window = asset('shots/silenceui/window-en-dark.webp');

function covers(): Piece[] {
  const [width, height, gap] = [480, 270, 24];
  return Object.values(cache).slice(0, 4).map(({ image }, index) => ({
    path: resolve('public', image),
    width,
    height,
    x: (WIDTH - 2 * width - gap) / 2 + (index % 2) * (width + gap),
    y: (HEIGHT - 2 * height - gap) / 2 + Math.floor(index / 2) * (height + gap),
    shape: rounded(28),
  }));
}

function logos(): Piece[] {
  const names = [...new Set(executors.flatMap((system) => system.executors.map(({ logo }) => logo)))].slice(0, 6);
  const gap = 32;
  const size = Math.min(230, Math.floor((WIDTH - 120 - gap * 2) / 3));
  const rows = [names.slice(0, 3), names.slice(3)].filter((row) => row.length);
  return rows.flatMap((row, line) => row.map((name, index) => ({
    path: asset(`executors/${name}.png`),
    width: size,
    height: size,
    x: Math.round((WIDTH - row.length * size - (row.length - 1) * gap) / 2) + index * (size + gap),
    y: Math.round((HEIGHT - rows.length * size - (rows.length - 1) * gap) / 2) + line * (size + gap),
    shape: squircle,
    tile: true,
  })));
}

async function projectPictures() {
  const names = projects.map(({ slug }) => slug).filter((slug) => slug !== 'silenceui');
  return Object.fromEntries(await Promise.all(names.map(async (slug) => [slug, await draw({ path: asset(`projects/${slug}.png`), width: 980, x: 110, y: 48 })] as const)));
}

const pictures: Record<string, Awaited<ReturnType<typeof draw>>> = {
  home: await draw({ path: asset('shots/hub/window-en-dark.webp'), width: 850, x: 175, y: 28 }, { path: asset('shots/loader-en-dark.webp'), width: 440, x: 380, y: 65 }),
  games: await draw(...covers()),
  projects: await draw({ path: window, width: 740, x: 50, y: 40 }, { path: asset('projects/eleriumv2.png'), width: 640, x: 510, y: 242 }),
  executors: await draw(...logos()),
  silenceui: await draw({ path: window, width: 850, x: 175, y: 28 }),
  ...(await projectPictures()),
};

export const previews = Object.entries(pictures).map(([name, { picture, version }]) => ({ file: `${name}-${version}`, picture }));

export const preview = (name: string, alt: string) => {
  const { version } = pictures[name];
  return { path: `previews/${name}-${version}.jpg`, width: WIDTH, height: HEIGHT, alt };
};
