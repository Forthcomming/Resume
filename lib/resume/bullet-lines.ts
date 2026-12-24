/**
 * Bullet lines are plain strings everywhere in the data model. A line that
 * should render WITHOUT the list dot (group headers, transition sentences)
 * carries a small prefix token, same family as the `**bold**` inline markup:
 * the marker travels with the text through merge / filter / reorder / migration,
 * and every render path strips it before display.
 *
 * Corruption degrades safely: losing the prefix just means the line renders
 * as a normal dotted bullet again.
 */
export const PLAIN_BULLET_PREFIX = "@@";

export function isPlainBullet(line: string): boolean {
  return line.startsWith(PLAIN_BULLET_PREFIX);
}

/** Display text without the plain-line prefix (strips repeated prefixes defensively). */
export function bulletText(line: string): string {
  let text = line;
  while (text.startsWith(PLAIN_BULLET_PREFIX)) {
    text = text.slice(PLAIN_BULLET_PREFIX.length);
  }
  return text;
}

export function setBulletPlain(line: string, plain: boolean): string {
  const text = bulletText(line);
  return plain ? `${PLAIN_BULLET_PREFIX}${text}` : text;
}

export function toggleBulletPlain(line: string): string {
  return setBulletPlain(line, !isPlainBullet(line));
}
