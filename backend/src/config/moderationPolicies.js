export const moderationPolicies = {
  maxCommentLength: 500,
  bannedWords: ['hate', 'kill', 'racist'],
};

export function checkTextForViolations(text) {
  if (!text) return null;
  const t = String(text).toLowerCase();
  if (t.length > moderationPolicies.maxCommentLength) {
    return 'Comment too long';
  }
  for (const w of moderationPolicies.bannedWords) {
    if (t.includes(w)) return `Contains banned term: ${w}`;
  }
  return null;
}