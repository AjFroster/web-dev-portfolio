import { describe, expect, it, vi } from 'vitest';
import fixture from './fixtures/nhl-score.json';
import { fetchScores, gameStatus, mapScores } from '../src/lib/scores';

describe('mapScores', () => {
  const board = mapScores(fixture, 1);
  const by = (away: string) => board.scores.find((s) => s.away === away)!;

  it('keeps every game with its teams and the scoreboard date', () => {
    expect(board.ok).toBe(true);
    expect(board.date).toBe('2026-12-14');
    expect(board.scores).toHaveLength(fixture.games.length);
  });
  it('labels finals, including overtime and shootouts', () => {
    expect(by('BUF')).toMatchObject({ home: 'OTT', awayScore: 4, homeScore: 3, status: 'FINAL OT', live: false });
    expect(by('FLA').status).toBe('FINAL SO');
  });
  it('shows period and clock for live games', () => {
    expect(by('EDM')).toMatchObject({ status: 'P3 04:41', live: true });
    expect(by('UTA')).toMatchObject({ status: 'P2 17:45', live: true });
  });
  it('shows the Eastern start time and no score before puck drop', () => {
    expect(by('VAN')).toMatchObject({ awayScore: null, homeScore: null, status: '10:00 PM ET', live: false });
  });
  it('handles intermissions, multi-overtime and postponements', () => {
    expect(gameStatus({ id: 1, gameState: 'LIVE', clock: { inIntermission: true }, periodDescriptor: { number: 2, periodType: 'REG' } }).status).toBe('P2 INT');
    expect(gameStatus({ id: 1, gameState: 'LIVE', clock: { timeRemaining: '11:02' }, periodDescriptor: { number: 6, periodType: 'OT' } }).status).toBe('3OT 11:02');
    expect(gameStatus({ id: 1, gameState: 'FUT', gameScheduleState: 'PPD' }).status).toBe('PPD');
  });
  it('survives junk input', () => {
    expect(mapScores(null).scores).toEqual([]);
    expect(mapScores({ games: 'nope' }).scores).toEqual([]);
  });
});

describe('fetchScores', () => {
  it('returns ok:false instead of throwing when the API fails', async () => {
    const failing = vi.fn(async () => new Response('down', { status: 503 }));
    expect(await fetchScores(failing as unknown as typeof fetch)).toMatchObject({ ok: false, scores: [] });
    const throwing = vi.fn(async () => { throw new Error('offline'); });
    expect((await fetchScores(throwing as unknown as typeof fetch)).ok).toBe(false);
  });
  it('maps a good response', async () => {
    const good = vi.fn(async () => Response.json(fixture));
    const board = await fetchScores(good as unknown as typeof fetch);
    expect(board.ok).toBe(true);
    expect(board.scores.length).toBe(fixture.games.length);
  });
});
