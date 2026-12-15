import { describe, expect, it } from 'vitest';
import { buildRoutes, CATEGORIES, unclassified } from '../src/lib/wall';
import repos from '../src/data/repos.json';
import meta from '../src/data/repos.meta.json';

const routes = buildRoutes();

describe('wall data', () => {
  it('classifies every public, non-fork repo (add new repos to repos.meta.json)', () => {
    expect(unclassified()).toEqual([]);
  });

  it('has no meta entries for repos that no longer exist', () => {
    const names = new Set(repos.map((r) => r.name));
    const stale = Object.entries(meta as Record<string, { private?: boolean }>)
      .filter(([k, m]) => !k.startsWith('_') && !m.private && !names.has(k))
      .map(([k]) => k);
    expect(stale).toEqual([]);
  });

  it('uses valid categories and V0-V8 grades', () => {
    for (const r of routes) {
      expect(Object.keys(CATEGORIES)).toContain(r.category);
      expect(r.grade).toBeGreaterThanOrEqual(0);
      expect(r.grade).toBeLessThanOrEqual(8);
    }
  });

  it('gives every route a blurb', () => {
    expect(routes.filter((r) => !r.blurb.trim()).map((r) => r.name)).toEqual([]);
  });

  it('never links private repos to code', () => {
    for (const r of routes.filter((x) => x.isPrivate)) expect(r.url).toBeNull();
  });

  it('drops forks and hidden repos', () => {
    const names = routes.map((r) => r.name);
    expect(names).not.toContain('SYSC-3110'); // fork
    expect(names).not.toContain('web-dev-portfolio'); // hidden
  });

  it('puts course demos last, otherwise newest first', () => {
    const firstCourse = routes.findIndex((r) => r.course);
    expect(firstCourse).toBeGreaterThan(0);
    expect(routes.slice(firstCourse).every((r) => r.course)).toBe(true);
    const main = routes.slice(0, firstCourse).map((r) => r.createdAt);
    expect(main).toEqual([...main].sort().reverse());
  });
});

describe('buildRoutes', () => {
  it('rejects an unknown category', () => {
    const repo = { ...repos[0], name: 'x', fork: false };
    expect(() => buildRoutes([repo], { x: { category: 'nope' } })).toThrow(/bad category/);
  });
});
