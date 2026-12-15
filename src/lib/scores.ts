// NHL scores for the strip above the header. One mapper shared by the build-time snapshot,
// the Netlify function (netlify/functions/scores.mts) and the local dev/preview proxy.

export const NHL_SCORE_URL = 'https://api-web.nhle.com/v1/score/now';

export interface Score { id: number; away: string; home: string; awayScore: number | null; homeScore: number | null; status: string; live: boolean }
export interface ScoreBoard { ok: boolean; date: string | null; updated: number; scores: Score[] }

type Team = { abbrev?: string; score?: number };
type Game = {
  id: number; gameState?: string; gameScheduleState?: string; startTimeUTC?: string;
  awayTeam?: Team; homeTeam?: Team;
  clock?: { timeRemaining?: string; inIntermission?: boolean };
  periodDescriptor?: { number?: number; periodType?: string };
  gameOutcome?: { lastPeriodType?: string };
};

const startTime = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Toronto' });

function period(p: Game['periodDescriptor']): string {
  const n = p?.number ?? 1;
  if (p?.periodType === 'SO') return 'SO';
  if (p?.periodType === 'OT') return n > 4 ? `${n - 3}OT` : 'OT';
  return `P${n}`;
}

export function gameStatus(g: Game): { status: string; live: boolean } {
  const state = g.gameState ?? '';
  if (g.gameScheduleState && g.gameScheduleState !== 'OK') return { status: g.gameScheduleState, live: false }; // PPD, SUSP, CNCL
  if (state === 'FINAL' || state === 'OFF') {
    const last = g.gameOutcome?.lastPeriodType;
    return { status: last === 'OT' || last === 'SO' ? `FINAL ${last}` : 'FINAL', live: false };
  }
  if (state === 'LIVE' || state === 'CRIT') {
    const p = period(g.periodDescriptor);
    if (g.clock?.inIntermission) return { status: `${p} INT`, live: true };
    return { status: p === 'SO' ? 'SO' : `${p} ${g.clock?.timeRemaining ?? ''}`.trim(), live: true };
  }
  if (g.startTimeUTC) return { status: `${startTime.format(new Date(g.startTimeUTC))} ET`, live: false };
  return { status: state || 'TBD', live: false };
}

export function mapScores(json: unknown, now = Date.now()): ScoreBoard {
  const j = (json ?? {}) as { currentDate?: string; games?: Game[] };
  const scores = (Array.isArray(j.games) ? j.games : []).map((g) => {
    const started = g.gameState !== 'FUT' && g.gameState !== 'PRE';
    return {
      id: g.id,
      away: g.awayTeam?.abbrev ?? '???',
      home: g.homeTeam?.abbrev ?? '???',
      awayScore: started ? g.awayTeam?.score ?? null : null,
      homeScore: started ? g.homeTeam?.score ?? null : null,
      ...gameStatus(g),
    };
  });
  return { ok: true, date: j.currentDate ?? null, updated: now, scores };
}

/** Fetch and map the scoreboard. Never throws: a failure comes back as { ok: false }. */
export async function fetchScores(fetcher: typeof fetch = fetch, timeoutMs = 6000): Promise<ScoreBoard> {
  try {
    const res = await fetcher(NHL_SCORE_URL, { signal: AbortSignal.timeout(timeoutMs), headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`NHL API ${res.status}`);
    return mapScores(await res.json());
  } catch {
    return { ok: false, date: null, updated: Date.now(), scores: [] };
  }
}
