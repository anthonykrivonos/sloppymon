# Character art

`../actors.js` exports `makeCreature(name)`, `makePerson(role = 'red')` and `animateActor(group, seconds, motion = 0, mood = 'idle')`. Returned Three.js groups face **local +Z**, are centered on their stance, and rest on **y = 0**. Pikachu is 1.05 units tall; Red is 1.61. Trainers have natural proportions: an adult is about seven and a half heads tall, the young trainers about five and a half, with legs about half the height, rounded shoulders, sculpted faces (jaw, nose, lips, ears) and hands with a palm, four fingers and a thumb. Their `torso`, `arm*` and `leg*` joints are stretched to get those lengths, so a held item is either built against the stretch, as the bug catcher's net is, or added to the outer group. `userData.height` is the measured rest height requested for each model.

All 151 original Kanto species have designs. Names ignore case, spaces and punctuation; `Nidoran♀`, `Nidoran-F`, `Farfetch’d` and `Mr. Mime` work. Unknown species receive a green trail sprite and `userData.fallback === true`; unrecognized people use the town clerk.

```js
import { makeCreature, animateActor } from './art/actors.js';

const buddy = makeCreature('Pikachu');
scene.add(buddy);
// Once per frame. Position, yaw and scale the outer group independently.
animateActor(buddy, elapsedSeconds, running ? 2 : walking ? 1 : 0, 'idle');
```

Motion is continuous from 0 (rest) to 2 (run). Moods include `battle`, `attack`, `hurt`, `happy`, `victory`, `sleep` and `faint`. Ears, wings and tails articulate even while standing. Aerial species lift slightly when animated. Animations are sampled from absolute time rather than integrated, so pausing does not introduce drift.

`legends.js` holds the expedition rarities, each sculpted on its own: Articuno, Zapdos, Moltres, Mewtwo, Mew, Omanyte, Omastar, Kabuto, Kabutops and Aerodactyl. The three birds and Aerodactyl have the gait `fly`: they beat their wings and hold just above the ground, and settle when the mood is `faint`. Mewtwo and Mew have the gait `hover`. Their spread wings and long tails are wider and deeper than the model is tall, so frame them by the whole bounding box, not by `userData.height` alone.

The models follow the official Kanto designs: each species has its canon colours, markings and silhouette (Bulbasaur's seamed bulb, Charizard's teal wing membranes, Squirtle's scutes and curled tail, the Pidgey line's crests, Arbok's hood, and so on). `kit.js` supplies the sculpting tools: `loft` (a smooth skin through rings, with an optional second colour for a belly), `skull` and `muzzle` (a head and snout as one welded surface), `sculpt` (any ball pushed out of round, with `lumpy` for rock; its last argument sets the mesh density, which only small pieces that come in numbers should lower), `tube` (smooth limbs and tails), `webbed` (a webbed hand or foot), `aim` (a frame set along a curving body, for fins and spots), `rounded` (a smooth outline through points, for wings and ears), `pipe` (rings exactly as given, for machined shapes), `trace`, `patch` and `mark` (lines and painted areas that follow a surface). Pigments are deepened slightly when they are baked, because the game's strong lights and filmic tone mapping would otherwise wash a canon colour out to a pastel; choose colours by how they look in the model sheet (`/models` on the QA server), not by the hex value.

Forms, insignia, coat patterns, eyes and highlights are generated locally. The builder fuses painted surfaces into one indexed mesh per rigid joint. Matching actors share GPU geometry and paint, but have independent joint transforms: remove an instance from its scene without disposing its shared geometry or material.

`bun test src/art/actors/actors.test.js` checks the complete roster, trainer rigs, bounds, shared resources, independent animation and fallback names.
