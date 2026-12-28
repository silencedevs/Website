export function cleanGameName(name) {
  return name.split('|')[0].replace(/\[[^\]]*\]/g, '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
}
