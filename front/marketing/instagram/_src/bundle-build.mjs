// node bundle-build.mjs — 게임의 거북이·스킬 연출·체력 연출을 game.bundle.js(window.Game)로 다시 묶는다. 게임 연출이 바뀌면 다시 실행한다.
import { build } from '../../../node_modules/esbuild/lib/main.js';
await build({ entryPoints: ['bundle-entry.ts'], bundle: true, format: 'iife', globalName: 'Game', outfile: 'game.bundle.js', logLevel: 'warning', target: 'es2020' });
console.log('game.bundle.js 갱신');
