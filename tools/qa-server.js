// Runs on a separate origin so a test can never overwrite the normal game's save.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './build.js';
import { createGame, createMonster, interact, serialize } from '../src/core/game.js';
import { buildings } from '../src/atlas.js';
const root = fileURLToPath(new URL('../', import.meta.url));
await build();
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 4174,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/') {
      return new Response(Bun.file(path.join(root, 'tools/qa.html')));
    }
    if (url.pathname === '/fixtures/fossil') {
      const s = createGame();
      interact(s, 'mart');
      interact(s, 'oak');
      s.player.x = 63.55;
      s.player.z = -89.6;
      return Response.json({
        game: serialize(s),
        visited: ['pallet', 'viridian', 'pewter', 'cinnabar'],
        day: 340,
      });
    }
    if (url.pathname === '/fixtures/brock') {
      const s = createGame(),
        b = buildings.find((b) => b.id === 'gym-pewter');
      interact(s, 'mart');
      interact(s, 'oak');
      s.party.push(createMonster('Mankey', 12));
      s.party.reverse();
      s.dex.seen.push('Mankey');
      s.dex.caught.push('Mankey');
      s.player.x = b.door.x;
      s.player.z = b.door.z + 0.08;
      return Response.json({
        game: serialize(s),
        visited: ['pallet', 'viridian', 'pewter'],
        day: 240,
      });
    }
    if (!/^\/[\w.-]+$/.test(url.pathname)) return new Response('Not found', { status: 404 });
    const f = Bun.file(
      path.join(root, url.pathname === '/qa.js' ? 'tools/qa.js' : 'dist/' + url.pathname.slice(1)),
    );
    return (await f.exists())
      ? new Response(f, { headers: { 'Cache-Control': 'no-cache' } })
      : new Response('Not found', { status: 404 });
  },
});
console.log(`Open ${server.url} for the interactive browser checks (separate test save).`);
