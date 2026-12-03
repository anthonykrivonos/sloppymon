// Town and interior dialogue, trainer lines, signs, inscriptions, room and object labels, shop talk.
// Text is read with copy('group.key', { value }); a missing key or value throws.
// Names inside a message are written $t(names:group.key), never typed out.
// See docs/LOCALIZATION.md.
import '../names/index.js';
import { createMessages } from '../messages.js';
import outdoors from './copy.en.json';
import interiors from './interiors.en.json';
import gyms from './gyms.en.json';
import early from './early.en.json';

export const { copy, has, resource } = createMessages('world', outdoors, interiors, gyms, early);
