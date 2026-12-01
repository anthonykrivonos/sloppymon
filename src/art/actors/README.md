# Character art

`../actors.js` exports `makeCreature(name)`, `makePerson(role = 'red')` and `animateActor(group, seconds, motion = 0, mood = 'idle')`. Returned Three.js groups face **local +Z**, are centered on their stance, and rest on **y = 0**. Pikachu is 1.05 units tall; Red is 1.61. `userData.height` is the measured rest height requested for each model.

All 151 original Kanto species have designs. Names ignore case, spaces and punctuation; `Nidoran♀`, `Nidoran-F`, `Farfetch’d` and `Mr. Mime` work. Unknown species receive a green trail sprite and `userData.fallback === true`; unrecognized people use the town clerk.

```js
import { makeCreature, animateActor } from './art/actors.js';

const buddy = makeCreature('Pikachu');
scene.add(buddy);
// Once per frame. Position, yaw and scale the outer group independently.
animateActor(buddy, elapsedSeconds, running ? 2 : walking ? 1 : 0, 'idle');
```

Motion is continuous from 0 (rest) to 2 (run). Moods include `battle`, `attack`, `hurt`, `happy`, `victory`, `sleep` and `faint`. Ears, wings and tails articulate even while standing. Aerial species lift slightly when animated. Animations are sampled from absolute time rather than integrated, so pausing does not introduce drift.

Forms, insignia, coat patterns, eyes and highlights are generated locally. The builder fuses painted surfaces into one indexed mesh per rigid joint. Matching actors share GPU geometry and paint, but have independent joint transforms: remove an instance from its scene without disposing its shared geometry or material.

`bun test src/art/actors/actors.test.js` checks the complete roster, trainer rigs, bounds, shared resources, independent animation and fallback names.
