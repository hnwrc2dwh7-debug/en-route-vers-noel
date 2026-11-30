import { calendarState } from './calendar.mjs';

export function createWorker(puzzles, assets, now = () => new Date()) {
  return {
    async fetch(request) {
      const { pathname } = new URL(request.url);
      const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
      const json = (body, status = 200) => new Response(JSON.stringify(body), {
        status, headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' },
      });
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Méthode non autorisée', { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
      }
      const state = calendarState(now());
      if (pathname === '/api/calendar') {
        return json({ ...state, titles: puzzles.slice(0, state.unlockedDays).map(p => p.title) });
      }
      const dayRoute = pathname.match(/^\/api\/days\/(\d{1,2})$/);
      if (dayRoute) {
        const day = Number(dayRoute[1]);
        if (day < 1 || day > 24) return json({ error: 'Case introuvable.' }, 404);
        if (day > state.unlockedDays) {
          return json({ error: `Patience ! Ce cadeau s’ouvre le ${day} décembre ${state.year}, à minuit (heure de Paris).`, ...state }, 403);
        }
        return json({ day, puzzle: puzzles[day - 1] });
      }
      const path = pathname === '/index.html' ? '/' : pathname;
      const asset = assets[path];
      if (!asset) return new Response('Page introuvable', { status: 404, headers });
      const body = request.method === 'HEAD' ? null : asset.encoding === 'base64'
        ? Uint8Array.from(atob(asset.body), char => char.charCodeAt(0)) : asset.body;
      return new Response(body, { headers: {
        ...headers,
        'Cache-Control': path.startsWith('/images/') ? 'public, max-age=86400' : 'no-cache',
        'Content-Type': asset.type,
      } });
    },
  };
}
