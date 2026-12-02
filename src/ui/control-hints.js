// Exactly the breakpoints that mount the on-screen pad in interface.css. A real keyboard
// can take over on a tablet; touching the controls immediately restores the A/B labels.
export const touchLayout =
  '(any-pointer: coarse), (hover: none) and (max-width: 950px), (max-width: 600px) and (orientation: portrait), (max-width: 950px) and (max-height: 480px) and (orientation: landscape)';
export function controlHints(touch) {
  return touch
    ? {
        interact: 'A',
        run: 'B',
        start: 'TAP',
        landscape:
          '3D Kanto landscape. Drag the left pad to move, tap A to interact, hold B to run, and drag the scenery to look.',
        legend: [
          ['Move', 'Drag the left pad'],
          ['Interact', 'Tap A or the action prompt'],
          ['Run', 'Hold B while moving'],
          ['Look', 'Drag the scenery'],
          ['Start menu', 'Tap MENU'],
          ['Choose / confirm', 'Tap the item or button'],
          ['Dialogue', 'Tap ▼ to continue'],
          ['Back', 'Tap Back'],
          ['Party', 'MENU → Pokémon'],
          ['Town Map', 'MENU → Bag → Key items → Town Map → Use'],
        ],
      }
    : {
        interact: 'E',
        run: 'Shift',
        start: 'ENTER',
        landscape:
          '3D Kanto landscape. Use WASD or arrow keys to move, drag to look, E to interact, and hold Shift to run.',
        legend: [
          ['Move / choose', 'WASD / arrows'],
          ['Interact', 'E'],
          ['Confirm', 'Enter / Z / Space'],
          ['Back', 'Esc / X / Backspace'],
          ['Start menu', 'Enter / Esc'],
          ['Run', 'Hold Shift'],
          ['Camera', 'Drag / scroll'],
          ['Town Map / Party', 'M / P'],
          ['Photo mode', 'V / F'],
        ],
      };
}
