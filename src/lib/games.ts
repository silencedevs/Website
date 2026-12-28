import type { MarkdownInstance } from 'astro';
import list from '../../data/games.json';
import cache from '../../data/roblox-cache.json';
import { cleanGameName } from '../../tools/game-name.mjs';
import { links, path } from './links';

interface GameEntry { gameId: number; displayName?: string; summary: string; features: string[]; source: string; benchmark?: number }
interface RobloxEntry { name: string; creator: string; url: string; image: string; icon: string }

const roblox = cache as Record<string, RobloxEntry>;
const documents = import.meta.glob<MarkdownInstance<object>>('../../data/games/*.md', { eager: true });

export const games = (list as GameEntry[]).map(({ gameId, displayName, summary, features, source, benchmark }) => {
  const { name, creator, url, image, icon } = roblox[gameId];
  return {
    id: String(gameId),
    name: displayName ?? cleanGameName(name),
    creator,
    summary,
    features,
    document: documents[`../../data/games/${gameId}.md`],
    cover: path(image),
    icon: path(icon),
    page: `games/${gameId}/`,
    roblox: url,
    benchmark,
    code: `${links.repository}/blob/main/${source}`,
    changelog: `${links.repository}/commits/main/${source}`,
    script: `${links.repository.replace('github.com', 'raw.githubusercontent.com')}/main/${source}`,
  };
});

export type Game = (typeof games)[number];
