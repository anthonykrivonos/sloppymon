// Scripted scenes and quests: Pallet, the lab, expeditions, Lavender and the Tower, the Hideout, the League, the postgame.
// Text is read with copy('group.key', { value }); a missing key or value throws.
// Names inside a message are written $t(names:group.key), never typed out.
// See docs/LOCALIZATION.md.
import '../names/index.js';
import { createMessages } from '../messages.js';
import scenes from './copy.en.json';
import quests from './quests.en.json';

export const { copy, has, resource } = createMessages('story', scenes, quests);
