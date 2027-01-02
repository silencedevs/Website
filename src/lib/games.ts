import type { MarkdownInstance } from 'astro';
import list from '../../data/games.json';
import cache from '../../data/roblox-cache.json';
import { cleanGameName } from '../../tools/game-name.mjs';
import { links, path } from './links';

interface GameEntry { gameId: number; status: string; displayName?: string; summary: string; features: string[]; source: string; benchmark?: number }
interface RobloxEntry { name: string; creator: string; url: string; image: string; icon: string }

/** The widths that game-pictures.ts makes. */
const COVERS = [480, 768];
const picture = (id: number, name: string) => path(`assets/games/${id}-${name}.webp`);

const roblox = cache as Record<string, RobloxEntry>;
const documents = import.meta.glob<MarkdownInstance<object>>('../../data/games/*.md', { eager: true });

/** Outdated games come last. */
export const games = (list as GameEntry[]).map(({ gameId, status, displayName, summary, features, source, benchmark }) => {
  const { name, creator, url, image } = roblox[gameId];
  return {
    id: String(gameId),
    name: displayName ?? cleanGameName(name),
    creator,
    isOutdated: status === 'outdated',
    summary,
    features,
    document: documents[`../../data/games/${gameId}.md`],
    /** The original for link previews. Pages show the smaller `picture`. */
    cover: path(image),
    picture: { src: picture(gameId, 'cover-768'), srcset: COVERS.map((width) => `${picture(gameId, `cover-${width}`)} ${width}w`).join(', ') },
    icon: picture(gameId, 'icon'),
    page: `games/${gameId}/`,
    roblox: url,
    benchmark,
    code: `${links.repository}/blob/main/${source}`,
    changelog: `${links.repository}/commits/main/${source}`,
    script: `${links.repository.replace('github.com', 'raw.githubusercontent.com')}/main/${source}`,
  };
}).sort((a, b) => Number(a.isOutdated) - Number(b.isOutdated));

export type Game = (typeof games)[number];
