import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// -----------------------------------------------------------------------------
//  Local dev API plugin
// -----------------------------------------------------------------------------
//  In production, `api/weather.js` runs as a Vercel Serverless Function. For a
//  zero-config local run (no Vercel CLI / login required), this plugin loads
//  the same handler into Vite's dev server and adapts Node's req/res to the
//  Vercel-style (req.query / res.status().json()) signature the handler expects.
function devApiPlugin(env) {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use('/api/weather', async (req, res) => {
        try {
          // Make the .env.local values visible to the handler via process.env.
          process.env.OPENWEATHER_API_KEY = env.OPENWEATHER_API_KEY;
          process.env.UPSTASH_REDIS_REST_URL = env.UPSTASH_REDIS_REST_URL;
          process.env.UPSTASH_REDIS_REST_TOKEN = env.UPSTASH_REDIS_REST_TOKEN;

          // Fresh import each request so edits to api/weather.js hot-reload.
          const mod = await server.ssrLoadModule('/api/weather.js');
          const handler = mod.default;

          // ---- Adapt Node IncomingMessage -> Vercel-style req --------------
          const url = new URL(req.url, 'http://localhost');
          req.query = Object.fromEntries(url.searchParams.entries());

          // ---- Adapt ServerResponse -> Vercel-style res --------------------
          res.status = (code) => {
            res.statusCode = code;
            return res;
          };
          res.json = (body) => {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(body));
            return res;
          };

          await handler(req, res);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err?.message ?? 'Dev API error.' }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Load .env / .env.local (all keys, not just VITE_*) for the dev API plugin.
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), devApiPlugin(env)],
    server: { port: 5173 },
  };
});
