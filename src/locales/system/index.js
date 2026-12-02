// Save, load and error messages, the music and cue-pack interface, notices shown in the game.
// Text is read with copy('group.key', { value }); a missing key or value throws.
// Names inside a message are written $t(names:group.key), never typed out.
// See docs/LOCALIZATION.md.
import '../names/index.js';
import { createMessages } from '../messages.js';
import messages from './copy.en.json';

export const { copy, has, resource } = createMessages('system', messages);
