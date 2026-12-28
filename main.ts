// Boost-X daily entry runner.
// Runtime: Node 22 (node:fs/promises, process.env) — not Deno.
// Copies POSTS.json into the make.fun output directory
// ($MAKEFUN_OUTPUT_DIR, default /output) after validating that it holds
// 1-4 unique canonical X post URLs.
import { copyFile, mkdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const sourcePath = join(here, "POSTS.json");
const targetPath = join(outputDir, "POSTS.json");

// Canonical form only: lowercase host, handle of 1-15 word characters,
// numeric status id, and no query string, fragment, or trailing slash.
const POST_URL = /^https:\/\/x\.com\/[A-Za-z0-9_]{1,15}\/status\/[0-9]+$/;

async function main(): Promise<void> {
  let raw: string;
  try {
    raw = await readFile(sourcePath, "utf8");
  } catch {
    throw new Error(`Cannot read POSTS.json next to main.ts (${sourcePath})`);
  }

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error("POSTS.json is not valid JSON");
  }

  if (
    typeof data !== "object" ||
    data === null ||
    !Array.isArray((data as { posts?: unknown }).posts)
  ) {
    throw new Error('POSTS.json must be an object with a "posts" array');
  }

  const posts = (data as { posts: unknown[] }).posts;
  if (posts.length < 1 || posts.length > 4) {
    throw new Error(`POSTS.json must list 1-4 posts, found ${posts.length}`);
  }

  const seen = new Set<string>();
  for (const post of posts) {
    if (typeof post !== "string" || !POST_URL.test(post)) {
      throw new Error(`Not a canonical X post URL: ${String(post)}`);
    }
    if (seen.has(post)) {
      throw new Error(`Duplicate post URL: ${post}`);
    }
    seen.add(post);
  }

  await mkdir(outputDir, { recursive: true });
  await copyFile(sourcePath, targetPath);
  console.log(`Wrote ${posts.length} post URL(s) to ${targetPath}`);
}

await main();
