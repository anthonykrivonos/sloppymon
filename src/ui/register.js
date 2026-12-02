// Kanto registration order, species category, mass (kg), and newly written observations.
// Height comes from the same scale table that sizes the actors in the world.
import { pokedexHeight } from '../scale.js';
const rows = `Bulbasaur|Seed|6.9|Even in a deep sleep, its seed leans toward the nearest patch of sun.
Ivysaur|Seed|13|It plants its feet wide before it lifts the heavy bud on its back.
Venusaur|Seed|100|A warm breeze carries the scent of its great flower well beyond the trees.
Charmander|Lizard|8.5|A small dry circle follows its tail through grass damp with morning dew.
Charmeleon|Flame|19|When a rival approaches, it tilts its burning tail high above its shoulders.
Charizard|Flame|90.5|Its wings carry it over the ridgeline; its tail leaves an ember in the dusk.
Squirtle|Tiny Turtle|9|It tucks its feet inside its shell and skims through the current.
Wartortle|Turtle|22.5|Its feathery tail makes a surprisingly delicate rudder under water.
Blastoise|Shellfish|85.5|Before firing a jet, it spreads its feet and braces the weight of its shell.
Caterpie|Worm|2.9|A leaf curls under its grip as the green little crawler reaches for the next.
Metapod|Cocoon|9.9|It holds perfectly still. In quiet air, a soft shift comes from inside its case.
Butterfree|Butterfly|32|Its purple feet scarcely bend the flower while it tastes the nectar.
Weedle|Hairy Bug|3.2|Its horn shows above a chewed leaf long before the rest of it appears.
Kakuna|Cocoon|10|Look for the amber cases in the shadow of a branch, well above a passing boot.
Beedrill|Poison Bee|29.5|Its wings make a high whine as the three stingers swing into line.
Pidgey|Tiny Bird|1.8|It pecks at seeds beside the road, never far from a hedge to vanish into.
Pidgeotto|Bird|30|It circles the same stretch of woodland, tipping a wing to watch for movement.
Pidgeot|Bird|39.5|Its long crest streams behind it like a ribbon as it banks over the valley.
Rattata|Mouse|3.5|Only its whiskers show while it checks that a path is clear.
Raticate|Mouse|18.5|Its front teeth leave a matched pair of grooves in fallen wood.
Spearow|Tiny Bird|2|One sharp call from the hedge is enough to bring the rest of the flock.
Fearow|Beak|38|It can fish on the wing, dipping only the tip of its long beak into the water.
Ekans|Snake|6.9|It unrolls almost silently from a coil warmed by the morning sun.
Arbok|Cobra|65|When its hood spreads, the markings make it look as if a second face is watching.
Ickatchu|Mouse|6|Its ears turn toward a sound before its body follows. A red cheek flickers when it is excited.
Raichu|Mouse|30|It lowers the tip of its long tail to the soil when its cheeks begin to spark.
Sandshrew|Mouse|12|As it curls up, the plates on its back fit neatly into a tight ball.
Sandslash|Mouse|29.5|It digs with its long foreclaws, leaving a fan of loose earth at the burrow mouth.
Nidoran♀|Poison Pin|7|The small spines along its back rise the moment it feels cornered.
Nidorina|Poison Pin|20|It nudges its young with its blunt nose, keeping its spines well clear.
Nidoqueen|Drill|60|Plates along its back overlap as it crouches to shelter its young.
Nidoran♂|Poison Pin|9|Its large ears angle independently, listening on either side of the trail.
Nidorino|Poison Pin|19.5|It paws the dirt, then lowers its purple horn before a charge.
Nidoking|Drill|62|A slow swing of its heavy tail clears the scrub behind it.
Clefairy|Fairy|7.5|Soft footprints end in little hops where the moonlight reaches the cave floor.
Clefable|Fairy|40|Even with its broad feet, it can cross a stone ledge without a sound.
Vulpix|Fox|9.9|Its six tails curl together like a flame when it settles down to sleep.
Ninetales|Fox|19.9|Nine pale plumes move independently, even when the rest of it is quite still.
Jigglypuff|Balloon|5.5|It takes an enormous breath before beginning its lilting song.
Wigglytuff|Balloon|12|Air expands its soft body until the tips of its feet barely touch the ground.
Zubat|Bat|7.5|A flurry of clicks guides it through a tunnel no light has ever reached.
Golbat|Bat|55|Its broad wings carry it past narrow rock ledges with its mouth open wide.
Oddish|Weed|5.4|What looks like a tuft of leaves in the soil may walk away after sunset.
Gloom|Weed|8.6|Its head droops under its spotted bloom, but its roots grip the ground firmly.
Vileplume|Flower|18.6|A slow turn of its enormous petals sends pollen drifting through the clearing.
Paras|Mushroom|5.4|Its claws turn over damp leaves while the two mushrooms ride on its back.
Parasect|Mushroom|29.5|The great mushroom growing from its shell almost hides the body beneath.
Venonat|Insect|30|A pair of enormous eyes picks up tiny movements between the reeds at dusk.
Venomoth|Poison Moth|12.5|Fine scales drift down like dust wherever its violet wings have passed.
Diglett|Mole|0.8|A little ridge of fresh earth is often the first sign that it is about to surface.
Dugtrio|Mole|33.3|The three heads disappear in such close succession that they seem to sink as one.
Meowth|Scratch Cat|4.2|A glint in the gutter is enough to stop it in the middle of a silent prowl.
Persian|Classy Cat|32|Its whiskers stay perfectly level as it crosses an uneven wall.
Psyduck|Duck|19.6|It stands at the water's edge with its head in its paws, as though trying to remember something.
Golduck|Duck|76.6|Its webbed hands push the water back in long strokes beneath the surface.
Mankey|Pig Monkey|28|Its tail curls tight around a branch before it drops toward a challenger.
Primeape|Pig Monkey|32|Its feet and fists keep moving long after its opponent has stepped back.
Growlithe|Puppy|19|It sniffs each footprint in turn before hurrying to catch up with its Trainer.
Arcanine|Legendary|155|At a full run the heavy tufts at its ankles stream straight behind it.
Poliwag|Tadpole|12.4|Its tail is still a better propeller than its little feet are paddles.
Poliwhirl|Tadpole|20|Beads of water slide off its slick skin the instant it leaves the pond.
Poliwrath|Tadpole|54|A single pull of its strong arms carries it well ahead of the current.
Abra|Psi|19.5|It dozes in the open, then vanishes the instant anyone gets too close.
Kadabra|Psi|56.5|The spoon in its hand tilts before its wrist has begun to move.
Alakazam|Psi|48|It holds its two spoons steady even while pebbles rise around its feet.
Machop|Superpower|19.5|It treats every loose boulder as another chance to train its grip.
Machoke|Superpower|70.5|It leans a load against its shoulder, careful not to crack the ground beneath it.
Machamp|Superpower|130|One pair of hands can steady a heavy object while the other pair lifts.
Bellsprout|Flower|4|One root holds fast while the thin stem bends toward a passing insect.
Weepinbell|Flycatcher|6.4|Its hooked stem suspends the whole bell beneath the shade of a branch.
Victreebel|Flycatcher|15.5|The long vine over its mouth sways just enough to attract a second look.
Tentacool|Jellyfish|45.5|The two red crystals remain visible even when the rest of it blends into the sea.
Tentacruel|Jellyfish|55|Its tentacles spread below the waves, reaching far beyond its floating crown.
Geodude|Rock|20|It pulls itself up a sheer wall one fist at a time.
Graveler|Rock|105|Loose pebbles roll ahead of it as it gathers speed on a mountain path.
Golem|Megaton|300|When it withdraws its head and limbs, its stony body rolls like a great boulder.
Ponyta|Fire Horse|30|Its mane dances in the breeze even when all four hooves are still.
Rapidash|Fire Horse|95|The point of its horn stays remarkably steady above a galloping stride.
Slowpoke|Dopey|36|It dips its tail in the water and waits without paying much attention to the float.
Slowbro|Hermit Crab|78.5|The shell clamped to its tail changes the balance of every step.
Magnemite|Magnet|6|Its magnets turn by tiny degrees as it hovers beside a power line.
Magneton|Magnet|60|Three metallic bodies hang in formation, humming on almost the same note.
Farfetch'd|Wild Duck|15|It checks the edge of its leek with its bill before tucking it under a wing.
Doduo|Twin Bird|39.2|One head keeps watch while the other peers into the grass for food.
Dodrio|Triple Bird|85.2|Three beaks point in different directions above a single pair of racing legs.
Seel|Sea Lion|90|It noses at the ice above it until its little horn finds a thin patch.
Dewgong|Sea Lion|120|Its white body slips from ice into foam without breaking its smooth rhythm.
Grimer|Sludge|30|Its outline flows around stones, then gathers itself together on the far side.
Muk|Sludge|30|A rippling mound rises into an arm before settling back into the rest of its body.
Shellder|Bivalve|4|Only its eyes and long tongue show when its spiny shell is almost closed.
Cloyster|Bivalve|132.5|The small face deep inside is surrounded by two layers of hard shell.
Gastly|Gas|0.1|Its dark centre drifts through the mist while wisps trail behind.
Haunter|Gas|0.1|Its hands reach around a corner before the body comes into view.
Gengar|Shadow|40.5|An extra grin in a patch of darkness is a good reason to look twice.
Onix|Rock Snake|210|The boulders of its body turn against one another as it winds through a tunnel.
Drowzee|Hypnosis|32.4|Its short trunk twitches above the pillow of a particularly restless sleeper.
Hypno|Hypnosis|75.6|The pendulum keeps a measured beat while its free hand remains still.
Krabby|River Crab|6.5|It backs down the shore, raising both pincers above the retreating foam.
Kingler|Pincer|60|Its larger claw makes a deep print on soft mud when it comes to rest.
Voltorb|Ball|10.4|That red-and-white sphere on the floor may be watching you approach.
Electrode|Ball|66.6|It rolls down a slope with a grin that is occasionally upside down.
Exeggcute|Egg|2.5|The six gather together again no matter how the group is scattered.
Exeggutor|Coconut|120|Different expressions pass across the faces beneath its swaying leaves.
Cubone|Lonely|6.5|It adjusts the skull on its head with one hand while the other holds a bone.
Marowak|Bone Keeper|45|The worn grip of its bone club shows exactly where its strong hands close.
Hitmonlee|Kicking|49.8|The rings in its legs stretch apart just before a kick reaches full length.
Hitmonchan|Punching|50.2|Its feet shift almost imperceptibly before a flurry of punches begins.
Lickitung|Licking|65.5|It can test a berry with its long tongue without moving from its patch of shade.
Koffing|Poison Gas|1|Puffs of gas from its round body keep it bobbing in the air.
Weezing|Poison Gas|9.5|The smaller head tilts as gas passes between the two joined bodies.
Rhyhorn|Spikes|115|Its armoured feet crush little stones into the path without slowing down.
Rhydon|Drill|120|The spiral on its horn catches the light as it leans toward a rock face.
Chansey|Egg|34.6|It steadies the egg in its pouch when the ground underfoot turns rough.
Tangela|Vine|35|Two red feet hurry along beneath a shifting curtain of blue vines.
Kangaskhan|Parent|80|It turns its whole body to keep its young sheltered in the pouch.
Horsea|Dragon|8|It anchors its tail to sea grass while its narrow snout points into the tide.
Seadra|Dragon|25|The current slips between its spines as it holds position in deep water.
Goldeen|Goldfish|15|Its white fins open like fans when it turns in the shallows.
Seaking|Goldfish|39|It presses its horn against a river stone to carve out a nesting hollow.
Staryu|Star Shape|34.5|The red core stays bright while its five arms turn in the wash.
Starmie|Mysterious|80|Its two sets of arms rotate around a jewel that seems to hold several colours at once.
Mr. Mime|Barrier|54.5|You can see where its invisible wall stands by watching the movement of its palms.
Scyther|Mantis|56|A bent blade of grass springs back only after the fast green hunter has passed.
Jynx|Human Shape|40.6|Each turn of its body is matched by a careful movement of its hands.
Electabuzz|Electric|30|Stray sparks snap between its two antennae near a strong electrical supply.
Magmar|Spitfire|44.5|Air wavers over its shoulders as though it has just stepped from a furnace.
Pinsir|Stag Beetle|55|Its enormous horns close around a branch while its feet brace against the trunk.
Tauros|Wild Bull|88.4|Its three tails flick in turn as it lowers its horns and starts to run.
Magikarp|Fish|10|A quick silver splash at the surface usually marks the end of its latest leap.
Gyarados|Atrocious|235|Water piles into a bow wave ahead of its long blue body.
Lapras|Transport|220|Its broad flippers keep a gentle roll beneath the shell on its back.
Ditto|Transform|4|Its soft outline seems to melt away just before another shape takes its place.
Eevee|Evolution|6.5|Its pale ruff lifts and settles while curious ears follow an unfamiliar sound.
Vaporeon|Bubble Jet|29|The fin on its tail draws a smooth line through the surface of the water.
Jolteon|Lightning|24.5|The sharp hairs along its back rise in a ripple as the air begins to crackle.
Flareon|Flame|25|It shakes its thick collar loose to let the heat around its body escape.
Porygon|Virtual|36.5|Its angular outline stays exact even when its movements change direction in an instant.
Omanyte|Spiral|7.5|Small tentacles hold a rock steady beneath its coiled shell.
Omastar|Spiral|35|Its tentacles sweep the bottom while the heavy, spiked shell tilts with the tide.
Kabuto|Shellfish|11.5|A dome in the sand shifts just enough to reveal the bright eyes beneath.
Kabutops|Shellfish|40.5|Its blade-shaped forearms fold close to its shell as it cuts through the water.
Aerodactyl|Fossil|59|The huge wings fold against stone as this ancient flier grips a ledge.
Snorlax|Sleeping|460|A shallow hollow and flattened grass show where it spent its last long nap.
Articuno|Freeze|55.4|Ice crystals catch the light in the wake of its long blue tail.
Zapdos|Electric|52.6|Its jagged wings stand out for an instant against a flash over the power station.
Moltres|Flame|60|Its burning wing feathers cast a moving orange light across the mountainside.
Dratini|Dragon|3.3|A pale fin briefly breaks the water before its slender body follows.
Dragonair|Dragon|16.5|The blue orbs on its neck and tail glimmer as it rises from the lake.
Dragonite|Dragon|210|Its wide feet touch down first, while its small wings beat to ease the landing.
Mewtwo|Genetic|122|Its tail makes tiny corrections while its body hangs almost motionless in the cave.
Mew|New Species|4|A long, thin tail betrays its presence just before the little body slips from sight.`;
export const register = rows.split('\n').map((line, i) => {
  const [name, category, kg, description] = line.split('|');
  return { id: i + 1, name, category, kg: Number(kg), height: pokedexHeight(name), description };
});
export const recordFor = (name) => register.find((e) => e.name === name);
