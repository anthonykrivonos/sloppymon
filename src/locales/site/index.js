// The public pages around the game (docs/SEO.md): the head of every page, the Sloppydex pages,
// the guide, the share images. Text is read with copy('group.key', { value }); a missing key or
// value throws. Names inside a message are written $t(names:group.key), never typed out.
// The game does not import this area: it is not in the bundle. See docs/LOCALIZATION.md.
import '../names/index.js';
import { createMessages } from '../messages.js';
import messages from './copy.en.json';

export const { copy, has, resource } = createMessages('site', messages);
