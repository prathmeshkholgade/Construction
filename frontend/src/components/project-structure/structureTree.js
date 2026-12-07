// The tree of a project structure, computed from the flat `items` of the API: parents before
// their children, siblings in their order (docs/modules/project-structure/README.md, "Objects").

/** Map of parentId (null for level 1) to its children in order. */
export function childrenByParent(items) {
  const children = new Map([[null, []]]);
  for (const item of items) {
    if (!children.has(item.parentId)) children.set(item.parentId, []);
    children.get(item.parentId).push(item);
  }
  return children;
}

/** The items in tree order again, after a change to one list of siblings. */
function flatten(children, parentId = null, out = []) {
  for (const item of children.get(parentId) ?? []) {
    out.push(item);
    flatten(children, item.id, out);
  }
  return out;
}

/** Every item below this one (not the item itself), in tree order. */
export function descendantsOf(items, itemId) {
  return flatten(childrenByParent(items), itemId);
}

/** "Floor" -> "Floors", "Facility" -> "Facilities", "Box" -> "Boxes". Item types are free text. */
export function plural(word, count) {
  if (count === 1) return word;
  if (/[^aeiou]y$/i.test(word)) return `${word.slice(0, -1)}ies`;
  if (/(s|x|z|ch|sh)$/i.test(word)) return `${word}es`;
  return `${word}s`;
}

/**
 * Counts per level and item type, in tree order: [{ level, itemType, count }].
 * Item types that differ only in case are counted together, under the first spelling.
 */
export function countByType(items) {
  const groups = new Map();
  for (const { level, itemType } of items) {
    const key = `${level}:${itemType.toLowerCase()}`;
    const group = groups.get(key) ?? { level, itemType, count: 0 };
    group.count += 1;
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => a.level - b.level);
}

/** "3 Floors · 8 Units": what is below an item. Empty when nothing is. */
export function countsText(counts) {
  return counts.map(({ itemType, count }) => `${count} ${plural(itemType, count)}`).join(' · ');
}

/** The items with the new item added last among its siblings. */
export function insertItem(items, item) {
  const children = childrenByParent(items);
  children.set(item.parentId, [...(children.get(item.parentId) ?? []), item]);
  return flatten(children);
}

/** The items with one item changed (type, name, code, specifications). */
export function replaceItem(items, item) {
  return items.map((current) => (current.id === item.id ? { ...current, ...item } : current));
}

/** The items with the siblings of parentId in the order of itemIds (the answer of a move). */
export function orderSiblings(items, parentId, itemIds) {
  const children = childrenByParent(items);
  const siblings = children.get(parentId) ?? [];
  const byId = new Map(siblings.map((item) => [item.id, item]));
  const ordered = itemIds.map((id) => byId.get(id)).filter(Boolean);
  // Siblings the answer does not name (added meanwhile) stay at the end.
  children.set(parentId, [...ordered, ...siblings.filter((item) => !itemIds.includes(item.id))]);
  return flatten(children);
}

/** The ids of the siblings after moving itemId to position (1 = first). */
export function movedIds(items, item, position) {
  const ids = (childrenByParent(items).get(item.parentId) ?? [])
    .map(({ id }) => id)
    .filter((id) => id !== item.id);
  ids.splice(position - 1, 0, item.id);
  return ids;
}

/** The items without this item and everything below it. */
export function removeBranch(items, itemId) {
  const removed = new Set([itemId, ...descendantsOf(items, itemId).map(({ id }) => id)]);
  return items.filter(({ id }) => !removed.has(id));
}

/** itemCount and levelCount of the Structure object, for a changed list of items. */
export function structureCounts(items) {
  return {
    itemCount: items.length,
    levelCount: items.reduce((deepest, { level }) => Math.max(deepest, level), 0),
  };
}

const normalize = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/**
 * Search in names and codes, ignoring case and accents. Returns null without a query, otherwise
 * { matches: ids that match, visible: the matches and all their ancestors }.
 */
export function searchItems(items, query) {
  const text = normalize(query.trim());
  if (!text) return null;
  const byId = new Map(items.map((item) => [item.id, item]));
  const matches = new Set();
  const visible = new Set();
  for (const item of items) {
    if (normalize(item.name).includes(text) || normalize(item.code).includes(text)) {
      matches.add(item.id);
      for (let current = item; current; current = byId.get(current.parentId)) {
        visible.add(current.id);
      }
    }
  }
  return { matches, visible, text };
}

/**
 * The parts of a text for highlighting a search: [{ text, match }]. Matching ignores case and
 * accents; NFD keeps one character per letter here only for text without combined letters,
 * so the positions are taken from the normalized text when its length is the same.
 */
export function highlightParts(value, text) {
  if (!text) return [{ text: value, match: false }];
  const normalized = normalize(value);
  if (normalized.length !== value.length) {
    return [{ text: value, match: normalized.includes(text) }];
  }
  const parts = [];
  let from = 0;
  for (let at = normalized.indexOf(text); at !== -1; at = normalized.indexOf(text, from)) {
    if (at > from) parts.push({ text: value.slice(from, at), match: false });
    parts.push({ text: value.slice(at, at + text.length), match: true });
    from = at + text.length;
  }
  if (from < value.length) parts.push({ text: value.slice(from), match: false });
  return parts;
}

/** The labels of Figma for each level. Not stored (README, "Structure items"). */
export const LEVEL_ROLES = { 1: 'Root Container', 2: 'Sub-Container', 3: 'Terminal Nodes' };
