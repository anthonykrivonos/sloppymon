// Battle messages, move and effect text, capture, evolution, experience, the battle-entry slate and the Center treatment.
// Text is read with copy('group.key', { value }); a missing key or value throws.
// Names inside a message are written $t(names:group.key), never typed out.
// See docs/LOCALIZATION.md.
import '../names/index.js';
import { createMessages } from '../messages.js';
import messages from './copy.en.json';

export const { copy, has, resource } = createMessages('battle', messages);
