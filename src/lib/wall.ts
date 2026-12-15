import repos from '../data/repos.json';
import meta from '../data/repos.meta.json';

export const CATEGORIES = {
  hockey: 'Hockey & sports data',
  ai: 'AI & agents',
  tool: 'Tools & automation',
  game: 'Games & sims',
  web: 'Web & course demos',
  school: 'School',
} as const;
export type Category = keyof typeof CATEGORIES;

export interface Route {
  name: string;
  title: string;
  blurb: string;
  tagline: string | null; // one line for the Selected work row
  category: Category;
  grade: number;
  language: string | null;
  createdAt: string;
  url: string | null; // null for private repos
  live: string | null;
  isPrivate: boolean;
  course: boolean;
  featured: boolean;
}

type Meta = {
  category?: string; grade?: number; title?: string; blurb?: string; tagline?: string; live?: string; hide?: boolean;
  private?: boolean; createdAt?: string; language?: string; course?: boolean; featured?: boolean;
};
type Repo = (typeof repos)[number];

const metaMap = meta as unknown as Record<string, Meta>;

/** Merge the GitHub snapshot with the hand-written meta. Newest first, course demos last. */
export function buildRoutes(repoList: Repo[] = repos, metaList: Record<string, Meta> = metaMap): Route[] {
  const out: Route[] = [];
  const seen = new Set<string>();
  for (const r of repoList) {
    seen.add(r.name);
    const m = metaList[r.name];
    if (r.fork || !m || m.hide) continue;
    out.push(toRoute(r.name, m, r));
  }
  for (const [name, m] of Object.entries(metaList)) {
    if (name.startsWith('_') || seen.has(name) || !m.private || m.hide) continue;
    out.push(toRoute(name, m, null));
  }
  return out.sort((a, b) => Number(a.course) - Number(b.course) || b.createdAt.localeCompare(a.createdAt));
}

function toRoute(name: string, m: Meta, r: Repo | null): Route {
  if (!m.category || !(m.category in CATEGORIES)) throw new Error(`repo ${name}: bad category ${m.category}`);
  return {
    name,
    title: m.title ?? name,
    blurb: m.blurb ?? r?.description ?? '',
    tagline: m.tagline ?? null,
    category: m.category as Category,
    grade: m.grade ?? 0,
    language: m.language ?? r?.language ?? null,
    createdAt: m.createdAt ?? r?.createdAt ?? '1970-01-01T00:00:00Z',
    url: m.private ? null : (r?.url ?? null),
    live: m.live ?? r?.homepage ?? null,
    isPrivate: Boolean(m.private),
    course: Boolean(m.course),
    featured: Boolean(m.featured),
  };
}

/** Public, non-fork repos that have no meta entry yet: shown as a test failure so none slip off the wall. */
export function unclassified(repoList: Repo[] = repos, metaList: Record<string, Meta> = metaMap): string[] {
  return repoList.filter((r) => !r.fork && !metaList[r.name]).map((r) => r.name);
}
