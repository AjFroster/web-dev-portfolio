// Refreshes src/data/repos.json from the GitHub API.
// Usage: GITHUB_TOKEN=$(gh auth token) npm run repos   (token optional; avoids the 60 req/h limit)
import { writeFileSync } from 'node:fs';

const USER = 'AjFroster';
const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'ajf-portfolio-build' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

const res = await fetch(`https://api.github.com/users/${USER}/repos?per_page=100&type=owner`, { headers });
if (!res.ok) throw new Error(`GitHub API ${res.status}: ${await res.text()}`);
const repos = (await res.json())
  .filter((r) => !r.private)
  .map((r) => ({
    name: r.name,
    description: r.description,
    language: r.language,
    url: r.html_url,
    homepage: r.homepage || null,
    fork: r.fork,
    archived: r.archived,
    topics: r.topics ?? [],
    createdAt: r.created_at,
    pushedAt: r.pushed_at,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

writeFileSync(new URL('../src/data/repos.json', import.meta.url), JSON.stringify(repos, null, 2) + '\n');
console.log(`wrote ${repos.length} repos`);
