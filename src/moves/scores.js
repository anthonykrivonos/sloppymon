// Original animation scores, NOT a move table for the rules (that is src/core/moves.js).
// Numbering follows English Yellow.
// Each row: actor take, travel/blocking, hand-inked silhouette, landing, pigment, timing, recipient.
// Timings are seconds of anticipation, travel and recovery. Hits/turns/HP never come from a score:
// a move that strikes twice is played once for each blow the rules report, and a two-turn move
// is played on its gathering turn (held at the user's side) and again when it strikes.
const timings = {
  tap: [0.1, 0.18, 0.25],
  cut: [0.12, 0.19, 0.27],
  dash: [0.09, 0.16, 0.29],
  pair: [0.15, 0.26, 0.27],
  wheel: [0.17, 0.3, 0.32],
  weight: [0.2, 0.25, 0.34],
  leap: [0.17, 0.33, 0.32],
  pour: [0.14, 0.31, 0.32],
  hush: [0.18, 0.29, 0.33],
  grow: [0.2, 0.31, 0.36],
  storm: [0.21, 0.33, 0.34],
  charge: [0.25, 0.31, 0.37],
};
const rows = `
Pound|palm jab palm stamp ochre tap|Open palm pats down; a broad print lifts away.
Karate Chop|chop rake edge cleft ivory cut|A raised edge drops across one diagonal and leaves a notch.
Double Slap|palm pair palm split coral pair|Two open prints face across the same contact plane.
Comet Punch|box fan comet streak gold pair|A compact fist drives a comet cluster ahead of its tails.
Mega Punch|box surge fist press ochre weight|A loaded shoulder drives a squared fist and a compression ring.
Pay Day|flick lob coin scatter gold tap|One spinning coin clears an arc and skips into little rims.
Fire Punch|box jab flame cinder ember weight|A fist coils back; a flame cuff opens into short embers.
Ice Punch|box sweep crystal frost ice weight|A frosted hook sheds an angular chip on the follow-through.
Thunder Punch|box fork fist spark amber cut|A clenched outline closes a low zigzag at the end of a punch.
Scratch|rake rake claw notch ivory tap|A forepaw rakes three short parallel grooves.
Vice Grip|clamp pincer claw clasp iron weight|Opposing claw tips draw inward and hold at the seam.
Guillotine|clamp rake shear cleft iron charge|Two broad blades scissor shut and withdraw in profile.
Razor Wind|wing scythe blade slice mint charge|Wing tips gather wind into one tall crescent that sails out.
Swords Dance|turn orbit swords rise iron wheel self|Crossed blades climb around a turning user and part overhead.
Cut|chop scythe blade notch leaf cut|One shallow hooked cut parts the air from low to high.
Gust|wing wheel gust drift mint pour|The wings fold back; a widening curl of air unrolls forward.
Wing Attack|wing sweep feather slice ivory cut|A leading feather sweeps sideways and trails a thin wake.
Whirlwind|call wash funnel lift mist storm|A broad funnel rolls forward and slips past the target.
Fly|dive vault wing settle sky leap|Lift and bank on the first turn; a feathered dive and a flared landing on the second.
Bind|coil tether loop clasp sand hush|A taut binding reaches out and tightens once at its seam.
Slam|tail sweep bar stamp ochre weight|A heavy sweeping bar falls flat across the contact point.
Vine Whip|lash tether vine snap leaf cut|A kink travels down a long vine; its curled tip cracks and retracts.
Stomp|stamp drop hoof crater soil weight|A lifted foot drops a broad sole onto the ground plane.
Double Kick|kick pair heel split coral pair|Left heel, then right: one for each of the two blows the rules report.
Mega Kick|kick surge heel press gold weight|A deeply cocked leg releases a single long heel print.
Jump Kick|kick vault heel skid ivory leap|A raised knee opens at the top of a shallow arc.
Rolling Kick|spin wheel heel sweep ochre wheel|The body turns through a corkscrew ending in a side heel.
Sand Attack|rake skim grain scatter sand tap|A low scrape throws a fan of grit up from the floor.
Headbutt|head surge brow press iron weight|Lowered brow leads a blunt arc; the head draws back after contact.
Horn Attack|horn jab horn prick ivory tap|One pointed horn and narrow trailing lines meet the body.
Fury Attack|horn fan horn notch ivory pair|Staggered lance silhouettes funnel toward one focal point.
Horn Drill|horn wheel auger cleft iron charge|A spiralling horn winds forward and unwinds from its point.
Tackle|rush surge shoulder skid sand dash|Weight shifts to the rear foot; the shoulder drives through a low wake.
Body Slam|belly vault bulk crater ochre weight|A broad belly silhouette rises, drops and flattens the dust underneath.
Wrap|coil coil ribbon clasp plum hush|A wide ribbon spirals across the gap and closes its loose end.
Take Down|rush skim shoulder skid ochre weight|A low shoulder scrapes out a long dusty skid, then braces.
Thrash|spin scythe burst scatter coral wheel|A wild cross-body strike scatters a ragged burst.
Double-Edge|rush pair edge cleft ivory weight|Two keen wakes converge around one driving shoulder.
Tail Whip|wag sweep tail wane honey wheel|The rump turns; the tail draws a big teasing loop without hitting.
Poison Sting|sting jab needle prick toxin tap|A tapered barb shoots point-first; a small puncture resolves it.
Twineedle|sting pair needle prick honey pair|Two long parallel needles reach a single shared damage frame.
Pin Missile|sting fan dart scatter leaf pair|A fan of short fletched pins closes into one volley.
Leer|stare gaze eye wane coral hush|A narrow eye opens above a still face, then the gaze tightens.
Bite|jaw pincer fang clasp ochre cut|Two banks of teeth snap toward a dark seam and spring apart.
Growl|call voice ripple wane honey hush|Chest forward; low pressure rings broaden, then subside without a hit.
Roar|call wash maw lift coral storm|An open throat sends out a thick-fronted bow wave.
Sing|sing voice note sleep lilac hush|A rising phrase of crooked notes drifts over and droops into sleep.
Supersonic|call coil tuning wobble sky pour|Close-spaced tuning forks spiral out of phase.
Sonic Boom|call beam shock press ivory dash|A narrow pressure cone breaks into one broad ring.
Disable|stare gaze lock seal lilac hush|A geometric latch closes and the two halves hold.
Acid|spit fan droplet etch lime pour|Thin caustic droplets fan forward and spread into a low etched pool.
Ember|spit lob coal cinder ember tap|A compact glowing coal arcs and breaks into a few drifting sparks.
Flamethrower|breathe jet flame cinder ember pour|The mouth opens into a sustained tapering jet with flickering tongues, not flashes.
Mist|guard veil cloud guard mist grow self|Vapour drapes down around the user and rests like a veil.
Water Gun|spit jet droplet splash sky tap|A slender straight water jet beads and breaks against one spot.
Hydro Pump|brace beam nozzle splash ocean charge|A braced wide pressure column carries a hollow crown of water.
Surf|swell wash breaker foam ocean storm|A low rising wall of water curls over on a foamy crest.
Ice Beam|cast beam crystal frost ice pour|An angular frozen spine grows along a straight line and splinters.
Blizzard|wing powder flake frost frost storm|A high wind carries a sideways curtain of uneven snow crystals.
Psybeam|cast coil prism iris orchid pour|A rotating prism braids two winding bands into a narrow focus.
Bubble Beam|spit jet bubble foam sky pour|A necklace of hollow bubbles streams in a narrow band and pops once.
Aurora Beam|cast ribbon veil iris polar pour|A folded auroral ribbon ripples back and forth across a luminous chord.
Hyper Beam|brace beam aperture seal amber charge|A closing aperture opens a broad axial beam; the light narrows on recovery.
Peck|head jab beak prick ivory tap|A short economical head jab leaves a tiny triangular beak mark.
Drill Peck|horn wheel beak notch sky wheel|A sharply tucked beak corkscrews through a cylindrical air trail.
Submission|grapple pincer loop press coral weight|An arm hooks, draws a loop tight, then releases; recoil has its own rules beat.
Low Kick|kick skim heel skid sand cut|A foot skims the floor and traces a sideways and upward heel arc.
Counter|guard back fist snap iron weight|A braced fist catches its returning arc and snaps it forward.
Seismic Toss|grapple vault globe crater soil leap|A cupped lift carries a globe high and lets its orbit fall.
Strength|brace surge boulder press iron weight|A two-handed push drives an angular mass ahead of the stance.
Absorb|draw tether bead siphon leaf hush|A single filament tags the target; a reported heal brings one bead back.
Mega Drain|draw fork seed siphon lime grow|Rootlike branches find the target; a reported heal draws a thicker braided return.
Leech Seed|sow lob seed bloom leaf grow|A seed pod arcs down, roots and opens its first two leaves.
Growth|swell rise sprout bloom leaf grow self|A sprout unfurls upward beside the user and fans out into leaves.
Razor Leaf|flick fan leaf slice leaf cut|Thin leaves fly edge-on in a spread and leave a cut along their tips.
Solar Beam|draw beam sun ray gold charge|Petal-like rays gather inward, then form a straight solar ray.
Poison Powder|sow powder grain wilt toxin hush|Dense grains drift sideways, clump and settle in a low violet haze.
Stun Spore|sow fan spore bind honey hush|Charged spores fan out and leave a small lattice at the recipient.
Sleep Powder|sow powder feather sleep lilac hush|Light feathery grains drift down; the last hangs in a crescent.
Petal Dance|turn wheel petal drift rose wheel|A turning body casts a helix of petals, which flutter free at the end.
String Shot|spit tether spool bind silk pour|A thin continuous silk thread opens a spool around its endpoint.
Dragon Rage|breathe coil dragon cinder cobalt storm|Two currents curl into a horned head before breaking into hot cinders.
Fire Spin|turn wheel flame clasp ember wheel|A ribbon of fire winds around a small centre and closes in.
Thunder Shock|spark fork spark spark amber tap|A compact sideways spark bridges a short chain and fades at contact.
Thunderbolt|spark fork bolt notch amber pour|Two branching elbows grow from the user along a sustained jagged spine.
Thunder Wave|cast voice zig bind gold hush|A shallow, non-damaging zigzag rides a widening wave and leaves a lattice.
Thunder|call sky bolt crater honey storm|A narrow leader climbs; one broad bolt descends from above the target.
Rock Throw|pitch lob pebble chip soil weight|A single asymmetrical stone tumbles up and chips on landing.
Earthquake|stamp seam crack crater soil storm|Ground-level fissures travel from the feet and lift chips under the target.
Fissure|stamp seam chasm cleft iron charge|A deep tapering seam opens in the ground and closes from its far end.
Dig|burrow burrow mound lift soil leap|The body dips on the first turn; a trail of mounds surfaces at the opponent on the second.
Toxic|spit lob skull wilt toxin grow|A heavy marked drop settles into a dark, slowly spreading pool.
Confusion|tilt gaze spiral wobble orchid hush|A tilted head bends a small spiral inward and lets the target rock back.
Psychic|focus shellcast brackets lift plum grow|Opposing brackets squeeze the target upward before relaxing their grip.
Hypnosis|focus voice pendulum sleep lilac hush|A pendulum swings under a trail of rings and slows above the target.
Meditate|focus rise bead rise lilac hush self|Hands draw inward; one centred bead rises and settles between them.
Agility|dash orbit wing streak sky dash self|A quick pivot throws two side wakes around the user, not at the foe.
Quick Attack|dash skim arrow streak ivory dash|A short low dash leaves pointed chevrons, then a fast stop.
Rage|rush surge flare snap coral tap|A tight quivering flare rides a short jab; the rules report each rise in attack.
Teleport|fold veil portal fold plum hush self|A narrow doorway folds in on a stationary centre and closes.
Night Shade|loom veil mask eclipse plum grow|A dark mask slips across the gap and eclipses the target briefly.
Mimic|study mirror mirror fold silver hush self|A reflected outline crosses back to the user and fits into place.
Screech|call fan saw wane coral pour|Ragged sawtooth wavefronts widen until their edges dissipate.
Double Team|dash orbit echo split mist dash self|Two offset outlines peel to either side and collapse on the user.
Recover|mend rise cross mend jade grow self|Small folded crosses gather and rise through the user's body.
Harden|guard shell facets guard iron grow self|A faceted shell closes down around the user and loses its sheen.
Minimize|fold shell dot fold silver hush self|Wide rings contract toward a single dot without scaling the actor.
Smokescreen|spit powder cloud veil ash hush|A puff opens sideways into a low occluding curtain.
Confuse Ray|cast ribbon wisp wobble plum hush|A wandering light traces an S and breaks into an off-balance orbit.
Withdraw|tuck shell shell guard ocean hush self|Shell plates draw inward from the sides as the head tucks home.
Defense Curl|coil orbit loop guard sand grow self|A rolling outline folds into a compact protective coil.
Barrier|guard plane pane guard orchid grow self|Three rigid panes hinge into place around the user and settle upright.
Light Screen|guard plane grid iris gold grow self|Fine luminous mesh rises as a flat sheet in front of the user.
Haze|breathe wash cloud veil ash grow field|Low haze spreads across the whole space and thins evenly.
Reflect|guard plane mirror fold silver hush self|A silver surface stands on edge, catches a glint and folds back.
Focus Energy|focus shell aperture rise honey charge self|Concentric sight apertures close toward one steady point.
Bide|brace shell knot seal ochre charge self|Nested loops settle into a tight, held knot before release.
Metronome|wag orbit finger wobble rose hush self|One raised finger swings left, then right, through a tiny arc.
Mirror Move|study mirror feather fold sky hush self|A feathered reflection draws back from the observed move.
Self-Destruct|swell burst shell scatter amber weight|An expanding shell ring fractures into local fragments without a screen flash.
Egg Bomb|pitch lob egg split sand weight|A marked egg tips over an arc, splits along its seam and scatters.
Lick|lash tether tongue snap rose tap|A long rounded tongue curls out, touches and whips back.
Smog|breathe powder soot drift ash pour|Soot curls out in a broad uneven cloud and separates into wisps.
Sludge|spit lob glob splash toxin weight|A thick glob sags in flight and flattens into rounded spatters.
Bone Club|chop sweep bone chip ivory weight|A knuckled club follows an overhead hook and sheds a little grit.
Fire Blast|breathe fan pyre cinder ember storm|The fire fans into a five-pronged branching crest on arrival.
Waterfall|swell sky breaker foam ocean leap|Rising drops hang in a high lip, then spill in a vertical sheet.
Clamp|clamp pincer shell clasp ocean weight|Two fluted shell halves close across the target and ease apart.
Swift|flick fan star streak gold dash|A fan of five-pointed stars sails on converging tracks.
Skull Bash|head surge skull press iron charge|The head lowers behind a broad brow, then drives straight through.
Spike Cannon|sting jet dart scatter iron pair|A narrow barrel line sends a compact cluster of finned needles.
Constrict|coil tether ribbon bind leaf hush|A thin cord pulls tight with one small gathering knot.
Amnesia|tilt rise thought fold lilac hush self|A thought cloud rises and its three dots drift apart.
Kinesis|focus gaze spoon wane silver hush|A spoon's reflective bowl bends sideways under a steady gaze.
Soft-Boiled|mend shell egg mend honey grow self|An egg opens between the user's arms and a warm centre settles inward.
High Jump Kick|kick vault boot skid gold leap|A high arcing instep descends with a stretched boot silhouette.
Glare|stare gaze fang bind coral hush|A hard fanged gaze closes a jagged frame around its recipient.
Dream Eater|draw mirror moon siphon plum hush|A crescent crosses through a reflected dream; any return follows its own heal beat.
Poison Gas|breathe wash vapor wilt toxin grow|A low cloudy band rolls out, then gathers into loose vapour.
Barrage|pitch fan egg scatter sand pair|An uneven cluster of small seeds flies in a widening scatter.
Leech Life|sting pincer barb siphon rose cut|A hooked barb latches; only a reported drain carries red motes back.
Lovely Kiss|kiss lob heart sleep rose hush|A tilted heart floats close, turns edge-on and drifts shut.
Sky Attack|dive sky wing ray cobalt charge|A folded wing rises high, then cuts a steep descending line.
Transform|study mirror twin copy plum grow self|The other silhouette is scanned; the user assumes the actual copied form at resolution.
Bubble|spit lob bubble foam sky tap|A loose bubble rises on a lazy arc and collapses into one rim.
Dizzy Punch|box wheel spiral wobble coral wheel|A roundhouse fist unwinds a corkscrew at its knuckles.
Spore|sow drop mushroom sleep sand hush|Round mushroom caps rain straight down and settle as a sleepy veil.
Flash|stare gaze lantern iris honey hush|A hooded lantern opens locally, then closes; no full-screen light change.
Psywave|cast ribbon wave wobble orchid pour|An uneven thought wave rises, dips and pulls out into a thin tail.
Splash|hop rise splash settle sky leap self|The user hops in place; a small floor ripple recedes without an attack.
Acid Armor|melt veil droplet guard jade grow self|The outline softens into a sliding droplet curtain and gathers itself.
Crabhammer|hammer drop pincer splash ocean weight|A high claw drops like a mallet; a water crown folds outward.
Explosion|swell burst burst crater coral storm|Concentric pressure rings push a ragged local shell outward and die away.
Fury Swipes|rake fan claw notch ivory pair|A staggered fan of hooked swipes gathers on one contact plane.
Bonemerang|pitch back bone chip ivory wheel|A curved bone skims out along a bow and returns on an offset arc.
Rest|tuck shell moon sleep lilac grow self|A crescent draws down like a blanket and rests over the user.
Rock Slide|brace sky boulder chip soil storm|A slanting scree face sheds three angular rocks into the landing.
Hyper Fang|jaw pincer tusk prick ivory weight|An elongated pair of fangs snaps to a sharp point and releases.
Sharpen|guard shell edge rise iron cut self|Facets pare inward and leave a single sharpened ridge.
Conversion|study shell grid fold cobalt grow self|Polygon cells fold around a centre that changes its facet orientation.
Tri Attack|cast tri triangle iris polar pour|Three unlike vertices travel as one triangular formation and converge together.
Super Fang|jaw pair tusk cleft gold weight|Two long tusk cuts close into a split circle.
Slash|rake scythe claw slice ivory cut|One broad diagonal claw sweep leaves a long tapering crescent.
Substitute|fold rise decoy settle jade hush self|A little stand-in silhouette steps out beside the user and settles.
Struggle|flail sweep scuff skid sand wheel|An unsteady flail scuffs the floor; the separate recoil beat hits the user.
`
  .trim()
  .split('\n');

const pairs = rows.map((line, i) => {
  const [name, data, description] = line.split('|');
  const [take, path, mark, landing, ink, meter, target = 'foe'] = data.split(' ');
  if (!timings[meter]) throw new Error('Unknown animation meter: ' + name);
  return [
    name,
    Object.freeze({ id: i + 1, name, take, path, mark, landing, ink, meter, target, description }),
  ];
});
export const MOVE_SCORES = Object.freeze(Object.fromEntries(pairs));
const key = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
const names = new Map(pairs.map(([name, s]) => [key(name), s]));
names.set('hijumpkick', MOVE_SCORES['High Jump Kick']);
names.set('visegrip', MOVE_SCORES['Vice Grip']);
export const scoreFor = (name) =>
  MOVE_SCORES[name]?.id ? MOVE_SCORES[name] : names.get(key(name));
/** A renderer can decline a future unscored move, but must not silently substitute a type hit. */
export function moveTiming(beat) {
  const [wind, flight, tail] = timings[scoreFor(beat.move)?.meter || 'tap'];
  return { wind, flight, tail, land: wind + flight, end: wind + flight + tail };
}
export function resolution(beat) {
  if (beat.result === 'miss') return 'miss';
  if (beat.result === 'none') return 'immune';
  if (beat.result === 'charge' || beat.result === 'recharge') return 'hold';
  if (
    beat.result === 'fail' ||
    (beat.result === 'stat' && beat.change === 0) ||
    (beat.result === 'heal' && beat.amount === 0)
  )
    return 'held';
  // 'done' is a move on the user or the field that worked; 'call' hands over to another move.
  return ['hit', 'status', 'stat', 'heal', 'copy', 'done', 'call', 'study'].includes(beat.result) ? 'land' : 'held';
}
