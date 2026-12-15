// GET /api/scores: the NHL scoreboard, mapped for the strip above the header.
// The NHL API sends no CORS headers, so the browser can't call it directly; this function proxies it
// and the CDN caches the answer for 30 s, so visitor traffic never multiplies NHL requests.
import { fetchScores } from '../../src/lib/scores';

export default async () => {
  const board = await fetchScores();
  return Response.json(board, {
    headers: {
      'cache-control': 'public, max-age=20',
      'netlify-cdn-cache-control': board.ok
        ? 'public, durable, s-maxage=30, stale-while-revalidate=120'
        : 'public, s-maxage=10',
    },
  });
};

export const config = { path: '/api/scores' };
