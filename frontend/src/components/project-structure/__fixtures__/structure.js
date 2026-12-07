// A Structure object as GET /api/projects/:projectId/structure returns it (README, "Objects").
let nextId = 1;
const item = (parentId, level, sequenceNumber, itemType, name, code, specifications = []) => ({
  id: nextId++,
  parentId,
  level,
  sequenceNumber,
  wbsId: `WBS-PRJ-001.${sequenceNumber}`,
  itemType,
  name,
  code,
  specifications,
});

/**
 * Tower A > Floor 01 > Unit 101, 102, 103 and Floor 02 > Unit 201; Tower B > Floor B1; Clubhouse.
 * Fresh ids for every call.
 */
export function makeStructure(overrides = {}) {
  nextId = 1;
  const towerA = item(null, 1, 1, 'Tower', 'Tower A', 'T-A');
  const floor01 = item(towerA.id, 2, 1, 'Floor', 'Floor 01', 'FL-01');
  const units = [
    item(floor01.id, 3, 1, 'Unit', 'Unit 101', 'U-101', [
      { name: 'Type', value: '2BHK Residential' },
      { name: 'Area', value: '1250 sq.ft.' },
    ]),
    item(floor01.id, 3, 2, 'Unit', 'Unit 102', 'U-102', [
      { name: 'Type', value: '3BHK Residential' },
    ]),
    item(floor01.id, 3, 3, 'Unit', 'Unit 103', 'U-103'),
  ];
  const floor02 = item(towerA.id, 2, 2, 'Floor', 'Floor 02', 'FL-02');
  const unit201 = item(floor02.id, 3, 1, 'Unit', 'Unit 201', 'U-201');
  const towerB = item(null, 1, 2, 'Tower', 'Tower B', 'T-B');
  const floorB1 = item(towerB.id, 2, 1, 'Floor', 'Floor B1', 'FL-B1');
  const clubhouse = item(null, 1, 3, 'Facility', 'Clubhouse', 'Club 01');
  const items = [towerA, floor01, ...units, floor02, unit201, towerB, floorB1, clubhouse];
  return {
    projectId: 7,
    projectName: 'ABC Residential Tower',
    projectCode: 'PRJ-001',
    wbsId: 'WBS-PRJ-001',
    status: 'published',
    publishedAt: '2026-12-07T10:00:00.000Z',
    itemCount: items.length,
    levelCount: 3,
    items,
    ...overrides,
  };
}
