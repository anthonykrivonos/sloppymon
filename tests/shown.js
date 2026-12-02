// Internal IDs keep the words they were first given, so that saves, models and cues still match.
// What the game shows instead is in src/locales/names/copy.en.json. This is that mapping for an ID
// which is otherwise its own English name.
export const shown = (id) =>
  id.replaceAll('Pokémon', 'SloppyMon').replaceAll('Pokédex', 'Sloppydex').replaceAll('Poké ', 'Sloppy ');
