// One i18next instance for the whole game, one namespace per area (names, ui, battle, story,
// world, system). English is bundled and initialised synchronously; nothing is fetched.
// A message that is missing THROWS instead of rendering its key. See docs/LOCALIZATION.md.
import { createInstance } from 'i18next';

export const locale = 'en';
const overrides = [];
let revision = 0;

export const i18n = createInstance(
  {
    lng: locale,
    fallbackLng: locale,
    supportedLngs: [locale],
    ns: [],
    defaultNS: false,
    fallbackNS: false,
    resources: { [locale]: {} },
    initAsync: false,
    showSupportNotice: false,
    nsSeparator: ':',
    keySeparator: '.',
    interpolation: { escapeValue: false, skipOnVariables: true },
    returnNull: false,
    returnEmptyString: true,
    appendNamespaceToMissingKey: true,
    parseMissingKeyHandler: (key) => {
      throw new Error(`Missing ${locale} copy for ${key}`);
    },
    // A message that declares {{value}} must be given it; never show the braces to a player.
    missingInterpolationHandler: (text, match) => {
      throw new Error(`Missing value ${match[0]} for copy "${text}"`);
    },
  },
  () => undefined,
);

function check(area, resource) {
  for (const [group, entries] of Object.entries(resource)) {
    if (!entries || typeof entries !== 'object' || Array.isArray(entries))
      throw new Error(`${area}:${group} must be a group of messages`);
    for (const [key, value] of Object.entries(entries))
      if (typeof value !== 'string') throw new Error(`${area}:${group}.${key} must be a string`);
  }
}

/**
 * Registers the catalog of one area and returns its reader.
 *   createMessages('world', interiors, towns)   several files of one area are merged; a message
 *                                               (group.key) may be written in only one of them.
 *   copy('group.key', { value })                the English text; throws when the key is unknown
 *                                               or a {{value}} it declares is not given.
 *   has('group.key')                            whether the key (or its plural forms) exists.
 */
export function createMessages(area, ...resources) {
  if (i18n.hasResourceBundle(locale, area)) throw new Error(`Copy area ${area} is defined twice`);
  const merged = {};
  for (const resource of resources) {
    check(area, resource);
    for (const [group, entries] of Object.entries(resource)) {
      merged[group] ??= {};
      for (const [key, value] of Object.entries(entries)) {
        if (Object.hasOwn(merged[group], key))
          throw new Error(`${area}:${group}.${key} is written in two catalog files`);
        merged[group][key] = value;
      }
    }
  }
  i18n.addResourceBundle(locale, area, merged, true, true);
  const has = (key) =>
    i18n.exists(key, { ns: area, lng: locale }) ||
    i18n.exists(key, { ns: area, lng: locale, count: 1 }) ||
    i18n.exists(key, { ns: area, lng: locale, count: 2 });
  return {
    area,
    resource: merged,
    i18n,
    has,
    copy: (key, values) => i18n.t(key, { ...values, ns: area, lng: locale }),
  };
}

/** Bumped whenever a message changes after start-up; lookups that cache compare against it. */
export const copyRevision = () => revision;

/**
 * Replaces messages in memory: { 'names:species.pikachu': 'Sparky' }. For tests and tools (the
 * rename canary); the game itself never calls it. Returns a function that puts the English
 * back. Catalog files are the only place a rename is written down.
 */
export function overrideCopy(changes) {
  const undo = [];
  for (const [address, value] of Object.entries(changes)) {
    const [area, path] = address.split(':');
    const [group, key] = (path || '').split('.');
    if (!area || !group || !key || path.split('.').length !== 2)
      throw new Error(`Write an override as area:group.key, not ${address}`);
    const before = i18n.getResource(locale, area, `${group}.${key}`);
    if (typeof before !== 'string') throw new Error(`Missing ${locale} copy for ${address}`);
    if (typeof value !== 'string') throw new Error(`${address} must be a string`);
    undo.push([area, `${group}.${key}`, before]);
    i18n.addResource(locale, area, `${group}.${key}`, value);
  }
  overrides.push(undo);
  revision++;
  return () => {
    const at = overrides.indexOf(undo);
    if (at < 0) return;
    overrides.splice(at, 1);
    for (const [area, path, before] of undo.reverse()) i18n.addResource(locale, area, path, before);
    revision++;
  };
}
