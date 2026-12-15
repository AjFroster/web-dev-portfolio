// Serves /api/scores from `astro dev` and `astro preview`, mirroring the Netlify function,
// so the strip refreshes locally and in the CI browser tests.
import type { Plugin, Connect } from 'vite';
import { fetchScores } from './scores';

const handler: Connect.NextHandleFunction = (req, res, next) => {
  if (!req.url?.startsWith('/api/scores')) return next();
  fetchScores().then((board) => {
    res.setHeader('content-type', 'application/json');
    res.setHeader('cache-control', 'no-store');
    res.end(JSON.stringify(board));
  });
};

export const scoresDevPlugin = (): Plugin => ({
  name: 'scores-dev-proxy',
  configureServer(server) { server.middlewares.use(handler); },
  configurePreviewServer(server) { server.middlewares.use(handler); },
});
