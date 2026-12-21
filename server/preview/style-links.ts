import { lstat, readdir } from 'node:fs/promises';
import path from 'node:path';
import { resolveInside } from '../workspace/paths.ts';

const LINK_TAG = /<link\b[^>]*>/gi;
const REL_ATTR = /\brel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i;
const HREF_ATTR = /(\bhref\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i;
const PREFERRED_STYLESHEETS = ['style.css', 'styles.css', 'main.css'];

function attrValue(match: RegExpMatchArray): string {
  return match[1] ?? match[2] ?? match[3] ?? '';
}

function hrefValue(match: RegExpMatchArray): string {
  return match[2] ?? match[3] ?? match[4] ?? '';
}

function isLocalReference(clean: string): boolean {
  if (!clean || clean.startsWith('//') || clean.startsWith('#')) return false;
  return !/^[a-z][a-z0-9+.-]*:/i.test(clean);
}

function isStylesheetTag(tag: string): boolean {
  const rel = tag.match(REL_ATTR);
  return rel ? /\bstylesheet\b/i.test(attrValue(rel)) : false;
}

async function fileExists(root: string, relative: string): Promise<boolean> {
  try {
    const info = await lstat(resolveInside(root, relative)).catch(() => null);
    return Boolean(info?.isFile());
  } catch {
    return false;
  }
}

async function findSiblingStylesheet(root: string, htmlPath: string): Promise<string | null> {
  const htmlDir = path.posix.dirname(htmlPath);
  const absoluteDir = htmlDir === '.' ? root : resolveInside(root, htmlDir);
  const entries = await readdir(absoluteDir, { withFileTypes: true }).catch(() => []);
  const candidates = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.css'))
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right));

  if (candidates.length === 0) return null;

  const stem = path.posix.basename(htmlPath, path.posix.extname(htmlPath)).toLowerCase();
  const preferred = [`${stem}.css`, ...PREFERRED_STYLESHEETS];

  for (const name of preferred) {
    const hit = candidates.find((candidate) => candidate.toLowerCase() === name);
    if (hit) return hit;
  }

  return candidates.length === 1 ? candidates[0] : null;
}

function replaceHref(tag: string, nextHref: string): string {
  return tag.replace(HREF_ATTR, (_full, ...groups) => {
    const quote = groups[1] !== undefined ? '"' : groups[2] !== undefined ? "'" : '"';
    return `${groups[0]}${quote}${nextHref}${quote}`;
  });
}

async function resolveLocalHref(
  root: string,
  htmlPath: string,
  href: string,
): Promise<{ target: string; exists: boolean; relativeHref: string } | null> {
  const clean = href.split(/[?#]/)[0].trim();
  if (!isLocalReference(clean)) return null;

  const htmlDir = path.posix.dirname(htmlPath);
  const target = clean.startsWith('/')
    ? path.posix.normalize(clean.slice(1))
    : path.posix.normalize(path.posix.join(htmlDir, clean));

  if (!target || target === '..' || target.startsWith('../')) {
    return { target, exists: false, relativeHref: '' };
  }

  const exists = await fileExists(root, target);
  const relativeHref = encodeURI(path.posix.relative(htmlDir, target));
  return { target, exists, relativeHref };
}

export async function rewriteMissingStylesheetLinks(
  root: string,
  htmlPath: string,
  html: string,
): Promise<string> {
  if (!/<link\b/i.test(html)) return html;

  let fallback: string | null | undefined;
  let output = '';
  let cursor = 0;

  for (const match of html.matchAll(LINK_TAG)) {
    const tag = match[0];
    const start = match.index ?? 0;
    output += html.slice(cursor, start);
    cursor = start + tag.length;

    const hrefMatch = tag.match(HREF_ATTR);
    if (!isStylesheetTag(tag) || !hrefMatch) {
      output += tag;
      continue;
    }

    const href = hrefValue(hrefMatch);
    const resolved = await resolveLocalHref(root, htmlPath, href);
    if (!resolved) {
      output += tag;
      continue;
    }

    if (resolved.exists) {
      output += href.trim().startsWith('/') ? replaceHref(tag, resolved.relativeHref) : tag;
      continue;
    }

    if (fallback === undefined) fallback = await findSiblingStylesheet(root, htmlPath);
    output += fallback ? replaceHref(tag, encodeURI(fallback)) : tag;
  }

  return output + html.slice(cursor);
}
