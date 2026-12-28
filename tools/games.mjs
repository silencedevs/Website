import { cleanGameName } from './game-name.mjs';

export function validateGames(input, cache) {
  const ids = new Set();
  return input.map((game) => {
    const { gameId, summary, features, source } = game;
    if (!Number.isSafeInteger(gameId) || gameId <= 0 || ids.has(gameId)) throw new Error(`Invalid or duplicate game ID: ${gameId}`);
    ids.add(gameId);
    if (!cache[gameId]?.name) throw new Error(`Run npm run refresh:games to resolve Roblox game ${gameId}.`);
    if (typeof summary !== 'string' || !summary || typeof source !== 'string' || !source) throw new Error(`Game ${gameId} needs a summary and a source.`);
    if (!Array.isArray(features) || !features.length || !features.every((feature) => typeof feature === 'string')) throw new Error(`Game ${gameId} needs features.`);
    return { ...cache[gameId], ...game, name: game.displayName || cleanGameName(cache[gameId].name) };
  });
}
