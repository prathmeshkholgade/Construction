import {
  childrenByParent,
  countByType,
  countsText,
  descendantsOf,
  highlightParts,
  insertItem,
  movedIds,
  orderSiblings,
  plural,
  removeBranch,
  replaceItem,
  searchItems,
  structureCounts,
} from '../structureTree.js';
import { makeStructure } from '../__fixtures__/structure.js';

const names = (items) => items.map(({ name }) => name);
const byName = (items, name) => items.find((item) => item.name === name);

describe('tree order and counts', () => {
  test('children are grouped by parent in their order', () => {
    const { items } = makeStructure();
    const children = childrenByParent(items);
    expect(names(children.get(null))).toEqual(['Tower A', 'Tower B', 'Clubhouse']);
    expect(names(children.get(byName(items, 'Tower A').id))).toEqual(['Floor 01', 'Floor 02']);
  });

  test('descendants are everything below an item, in tree order', () => {
    const { items } = makeStructure();
    expect(names(descendantsOf(items, byName(items, 'Tower A').id))).toEqual([
      'Floor 01',
      'Unit 101',
      'Unit 102',
      'Unit 103',
      'Floor 02',
      'Unit 201',
    ]);
  });

  test.each([
    ['Floor', 3, 'Floors'],
    ['Floor', 1, 'Floor'],
    ['Facility', 2, 'Facilities'],
    ['Box', 2, 'Boxes'],
    ['Day', 2, 'Days'],
  ])('plural of %s (%d) is %s', (word, count, expected) => {
    expect(plural(word, count)).toBe(expected);
  });

  test('counts by level and item type read "2 Floors · 4 Units"; case does not split a type', () => {
    const { items } = makeStructure();
    const below = descendantsOf(items, byName(items, 'Tower A').id);
    expect(countsText(countByType(below))).toBe('2 Floors · 4 Units');
    const mixed = [
      { level: 2, itemType: 'Floor' },
      { level: 2, itemType: 'floor' },
    ];
    expect(countByType(mixed)).toEqual([{ level: 2, itemType: 'Floor', count: 2 }]);
    expect(countsText([])).toBe('');
  });

  test('structure counts: the number of items and the deepest level', () => {
    expect(structureCounts(makeStructure().items)).toEqual({ itemCount: 10, levelCount: 3 });
    expect(structureCounts([])).toEqual({ itemCount: 0, levelCount: 0 });
  });
});

describe('changes to the loaded tree', () => {
  test('a new item goes last among its siblings, after their children', () => {
    const { items } = makeStructure();
    const towerA = byName(items, 'Tower A');
    const floor03 = { ...towerA, id: 99, parentId: towerA.id, level: 2, name: 'Floor 03' };
    const next = insertItem(items, floor03);
    expect(names(next).slice(0, 9)).toEqual([
      'Tower A',
      'Floor 01',
      'Unit 101',
      'Unit 102',
      'Unit 103',
      'Floor 02',
      'Unit 201',
      'Floor 03',
      'Tower B',
    ]);
    expect(names(insertItem([], { ...floor03, parentId: null }))).toEqual(['Floor 03']);
  });

  test('an edit replaces the item in place', () => {
    const { items } = makeStructure();
    const floor = byName(items, 'Floor 02');
    const next = replaceItem(items, { ...floor, name: 'Level 2' });
    expect(next.indexOf(byName(next, 'Level 2'))).toBe(items.indexOf(floor));
  });

  test('a move gives the sibling ids; the answer orders the siblings and keeps the children', () => {
    const { items } = makeStructure();
    const clubhouse = byName(items, 'Clubhouse');
    const ids = movedIds(items, clubhouse, 1);
    expect(ids).toEqual([clubhouse.id, byName(items, 'Tower A').id, byName(items, 'Tower B').id]);
    const next = orderSiblings(items, null, ids);
    expect(names(next)).toEqual([
      'Clubhouse',
      'Tower A',
      'Floor 01',
      'Unit 101',
      'Unit 102',
      'Unit 103',
      'Floor 02',
      'Unit 201',
      'Tower B',
      'Floor B1',
    ]);
  });

  test('siblings the answer does not name stay, at the end', () => {
    const { items } = makeStructure();
    const next = orderSiblings(items, null, [byName(items, 'Tower B').id]);
    expect(names(childrenByParent(next).get(null))).toEqual(['Tower B', 'Tower A', 'Clubhouse']);
  });

  test('a delete removes the item and everything below it', () => {
    const { items } = makeStructure();
    expect(names(removeBranch(items, byName(items, 'Tower A').id))).toEqual([
      'Tower B',
      'Floor B1',
      'Clubhouse',
    ]);
  });
});

describe('search', () => {
  test('no query: no search', () => {
    expect(searchItems(makeStructure().items, '  ')).toBeNull();
  });

  test('matches names and codes ignoring case and accents, with all their ancestors', () => {
    const { items } = makeStructure();
    const found = searchItems(items, 'ú-102');
    expect([...found.matches]).toEqual([byName(items, 'Unit 102').id]);
    expect([...found.visible].sort()).toEqual(
      [
        byName(items, 'Unit 102').id,
        byName(items, 'Floor 01').id,
        byName(items, 'Tower A').id,
      ].sort(),
    );
    expect(searchItems(items, 'TOWER b').matches.has(byName(items, 'Tower B').id)).toBe(true);
  });

  test('the match is marked in the text, every time it occurs', () => {
    expect(highlightParts('Floor 01 floor', 'floor')).toEqual([
      { text: 'Floor', match: true },
      { text: ' 01 ', match: false },
      { text: 'floor', match: true },
    ]);
    expect(highlightParts('Tower A', '')).toEqual([{ text: 'Tower A', match: false }]);
  });
});
