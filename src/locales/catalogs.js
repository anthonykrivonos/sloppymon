// Every catalog of the game, merged per area, for the review export, the snapshot and the tests.
// The game itself imports the area it needs: `import { copy } from './locales/ui/index.js'`.
import { resource as names } from './names/index.js';
import { resource as ui } from './ui/index.js';
import { resource as battle } from './battle/index.js';
import { resource as story } from './story/index.js';
import { resource as world } from './world/index.js';
import { resource as system } from './system/index.js';

export const catalogs = { names, ui, battle, story, world, system };
export const areas = Object.keys(catalogs);
