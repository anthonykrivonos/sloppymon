import { itemName } from '../locales/names/index.js';
import { copy } from '../locales/ui/index.js';
// Exactly the breakpoints that mount the on-screen pad in interface.css. A real keyboard
// can take over on a tablet; touching the controls immediately restores the A/B labels.
export const touchLayout =
  '(any-pointer: coarse), (hover: none) and (max-width: 950px), (max-width: 600px) and (orientation: portrait), (max-width: 950px) and (max-height: 480px) and (orientation: landscape)';
export function controlHints(touch) {
  return touch
    ? {
        interact: copy('controlHints.touchInteract'),
        run: copy('controlHints.touchRun'),
        start: copy('controlHints.touchStart'),
        landscape: copy('controlHints.touchLandscape'),
        legend: [
          [copy('controlHints.touchMove'), copy('controlHints.touchMoveHow')],
          [copy('controlHints.touchInteractLabel'), copy('controlHints.touchInteractHow')],
          [copy('controlHints.touchRunLabel'), copy('controlHints.touchRunHow')],
          [copy('controlHints.touchStream'), copy('controlHints.touchStreamHow')],
          [copy('controlHints.touchLook'), copy('controlHints.touchLookHow')],
          [copy('controlHints.touchMenu'), copy('controlHints.touchMenuHow')],
          [copy('controlHints.touchChoose'), copy('controlHints.touchChooseHow')],
          [copy('controlHints.touchDialogue'), copy('controlHints.touchDialogueHow')],
          [copy('controlHints.touchBack'), copy('controlHints.touchBackHow')],
          [copy('controlHints.touchParty'), copy('controlHints.touchPartyHow')],
          [itemName('map'), copy('controlHints.touchMapHow')],
        ],
      }
    : {
        interact: copy('controlHints.keysInteract'),
        run: copy('controlHints.keysRun'),
        start: copy('controlHints.keysStart'),
        landscape: copy('controlHints.keysLandscape'),
        legend: [
          [copy('controlHints.keysMove'), copy('controlHints.keysMoveHow')],
          [copy('controlHints.keysInteractLabel'), copy('controlHints.keysInteractHow')],
          [copy('controlHints.keysConfirm'), copy('controlHints.keysConfirmHow')],
          [copy('controlHints.keysBack'), copy('controlHints.keysBackHow')],
          [copy('controlHints.keysMenu'), copy('controlHints.keysMenuHow')],
          [copy('controlHints.keysRunLabel'), copy('controlHints.keysRunHow')],
          [copy('controlHints.keysCamera'), copy('controlHints.keysCameraHow')],
          [copy('controlHints.keysMapParty'), copy('controlHints.keysMapPartyHow')],
          [copy('controlHints.keysStream'), copy('controlHints.keysStreamHow')],
          [copy('controlHints.keysPhoto'), copy('controlHints.keysPhotoHow')],
        ],
      };
}
