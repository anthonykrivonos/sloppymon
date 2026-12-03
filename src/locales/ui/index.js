// Menus, options, HUD, control hints, prompts, title and boot screens, notebook, specimen viewer, map, credits and accessible labels.
// Text is read with copy('group.key', { value }); a missing key or value throws.
// Names inside a message are written $t(names:group.key), never typed out.
// See docs/LOCALIZATION.md.
import '../names/index.js';
import { createMessages } from '../messages.js';
import messages from './copy.en.json';
import boot from './boot.en.json';
import dex from './dex.en.json';
import glossary from './glossary.en.json';
import approach from './approach.en.json';

export const { copy, has, resource } = createMessages('ui', messages, dex, boot, glossary, approach);
