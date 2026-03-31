import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const stagesDir = path.join(rootDir, 'public', 'stages');
const manifestPath = path.join(rootDir, 'src', 'game', 'data', 'stageManifest.ts');

const TOTAL_STAGE_COUNT = 200;
const EXISTING_STAGE_COUNT = 25;
const BOARD = {
  width: 640,
  height: 820
};

const MANUAL_STAGE_META = [
  { id: 'stage-001', title: 'Counter Warmup', flavor: 'Learn reveal order with a hidden bowl.' },
  { id: 'stage-002', title: 'Pantry Latch', flavor: 'Unlock a jar and expose a bonus note.' },
  { id: 'stage-003', title: 'Desk Tangle', flavor: 'Clear blockers and remove a linked pair.' },
  { id: 'stage-004', title: 'Supply Drawer', flavor: 'Free the key, clear the linked tape set, and open the pouch.' },
  { id: 'stage-005', title: 'Rinse Rack', flavor: 'Break the wash pair, reveal the key, and finish the shelf.' },
  { id: 'stage-006', title: 'Packing Pair', flavor: 'Reveal the key, break the tape pair, and unlock the jar.' },
  { id: 'stage-007', title: 'Tea Stack', flavor: 'Uncover two hidden tea pieces in the right order.' },
  { id: 'stage-008', title: 'Divider Draft', flavor: 'Work around the divider and open the pouch.' },
  { id: 'stage-009', title: 'Pocket Sort', flavor: 'Reveal the key with a dual-cover clear and finish the jar.' },
  { id: 'stage-010', title: 'Final Shelf', flavor: 'Combine blocker, link, reveal, and lock for the final board.' },
  { id: 'stage-011', title: 'Drying Relay', flavor: 'Break the wash pair, reveal the bowl, and open the drying jar.' },
  { id: 'stage-012', title: 'Divider Bundle', flavor: 'Peel the stacked cover, clear the cut pair, and unlock the pouch.' },
  { id: 'stage-013', title: 'Tea Cascade', flavor: 'Chain three reveals in a row before you finish the locked jar.' },
  { id: 'stage-014', title: 'Travel Pocket', flavor: 'Free the button card, open the pouch, and pull out the hidden keyring.' },
  { id: 'stage-015', title: 'Grand Tidy', flavor: 'Finish this set with a stacked reveal, a linked pair, and a double lock.' },
  { id: 'stage-016', title: 'Latch Circuit', flavor: 'Peel the cover stack, open the pouch, and finish the double-lock jar.' },
  { id: 'stage-017', title: 'Rinse Archive', flavor: 'Run the reveal chain, clear the wash pair, and open the late jar.' },
  { id: 'stage-018', title: 'Divider Parcel', flavor: 'Work around the divider, free the card stack, and unlock the travel jar.' },
  { id: 'stage-019', title: 'Tea Vault', flavor: 'Open the tea stack in order, then finish the paired lock at the end.' },
  { id: 'stage-020', title: 'Grand Circuit', flavor: 'Finish the new set with a reveal stack, a linked pair, and a double-lock finale.' },
  { id: 'stage-021', title: 'Shelf Relay', flavor: 'Split the reveal routes, clear the wash pair, and open the double-lock jar.' },
  { id: 'stage-022', title: 'Divider Ledger', flavor: 'Peel the card stack, break the cut pair, and unlock the travel jar.' },
  { id: 'stage-023', title: 'Tea Archive', flavor: 'Open the plate chain, break the side pair, and finish the paired lock.' },
  { id: 'stage-024', title: 'Pocket Lattice', flavor: 'Run the notebook stack, crack the wash pair, and clear the banked jar.' },
  { id: 'stage-025', title: 'Archive Crown', flavor: 'Untangle both routes, bank the card, and finish the final double lock.' }
];

const ARC_NAMES = [
  'Studio',
  'Cupboard',
  'Parcel',
  'Archive',
  'Washroom',
  'Pantry',
  'Reserve'
];

const TEMPLATE_META = [
  {
    title: 'Relay',
    theme: 'Split Relay',
    flavor: 'Split the reveal routes, clear the linked pair, and open the late lock.'
  },
  {
    title: 'Ledger',
    theme: 'Divider Gate',
    flavor: 'Work around the divider, crack the pair gate, and finish the delayed vault.'
  },
  {
    title: 'Archive',
    theme: 'Twin Stack',
    flavor: 'Run two stacked reveal lines and unlock the archive finish.'
  },
  {
    title: 'Lattice',
    theme: 'Stored Gate',
    flavor: 'Peel the stack, open the stored gate, and clear the final lock.'
  },
  {
    title: 'Crown',
    theme: 'Obstacle Crown',
    flavor: 'Untangle both routes around the divider and finish the crown lock.'
  },
  {
    title: 'Spiral',
    theme: 'Twin Pair Loop',
    flavor: 'Clear both linked bundles, free the route keys, and cash out the lock.'
  },
  {
    title: 'Vault',
    theme: 'Twin Vault',
    flavor: 'Open the twin vaults in order and finish the banked latch.'
  },
  {
    title: 'Current',
    theme: 'Cross Current',
    flavor: 'Cross the reveal routes, free both keys, and close the reserve finish.'
  }
];

const POSITIONS = {
  tl: { x: 170, y: 332 },
  tc: { x: 320, y: 332 },
  tr: { x: 500, y: 332 },
  ml: { x: 170, y: 548 },
  mr: { x: 500, y: 548 },
  bl: { x: 170, y: 706 },
  bc: { x: 320, y: 706 },
  br: { x: 500, y: 706 },
  divider: { x: 320, y: 504 }
};

const GOAL_ITEM_IDS = [
  'mug',
  'plate',
  'bowl',
  'spoon',
  'napkin',
  'jar',
  'tin',
  'sponge',
  'soap',
  'cup',
  'keyring',
  'notebook',
  'box',
  'cable',
  'tape',
  'pencilcase',
  'pouch',
  'buttoncard',
  'tags',
  'scissors'
];

const LOCK_TARGET_IDS = ['jar', 'pouch', 'box', 'notebook', 'tin', 'pencilcase', 'bowl', 'mug'];
const PAIR_CANDIDATE_IDS = ['soap', 'cup', 'tape', 'scissors', 'cable', 'tags', 'sponge', 'napkin', 'buttoncard', 'spoon', 'plate', 'mug'];
const COLLECTIBLE_IDS = ['note', 'leaf', 'marble', 'shell', 'acorn'];
const COLLECTIBLE_REWARD_COINS = {
  note: 8,
  leaf: 10,
  marble: 10,
  shell: 10,
  acorn: 8
};

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function shuffle(array, rng) {
  const clone = [...array];
  for (let index = clone.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    [clone[index], clone[swapIndex]] = [clone[swapIndex], clone[index]];
  }
  return clone;
}

function stageNumberToId(stageNumber) {
  return `stage-${String(stageNumber).padStart(3, '0')}`;
}

function loadCatalog() {
  const catalog = new Map();

  for (let stageNumber = 1; stageNumber <= EXISTING_STAGE_COUNT; stageNumber += 1) {
    const stagePath = path.join(stagesDir, `${stageNumberToId(stageNumber)}.json`);
    const stage = JSON.parse(fs.readFileSync(stagePath, 'utf8'));

    for (const object of stage.objects) {
      if (!catalog.has(object.id)) {
        catalog.set(object.id, {
          label: object.label,
          shape: object.shape,
          width: object.width,
          height: object.height,
          palette: object.palette
        });
      }
    }
  }

  return catalog;
}

function createContext(stageNumber, catalog) {
  const seed = stageNumber * 2654435761;
  const rng = createRng(seed);
  const availableIds = shuffle(GOAL_ITEM_IDS, rng);
  const collectibleCycle = (stageNumber - EXISTING_STAGE_COUNT - 1) % COLLECTIBLE_IDS.length;
  const collectibleId = COLLECTIBLE_IDS[collectibleCycle];
  const stageId = stageNumberToId(stageNumber);

  function takeOne(preferredIds = GOAL_ITEM_IDS) {
    const preferredIndex = availableIds.findIndex((id) => preferredIds.includes(id));
    if (preferredIndex >= 0) {
      return availableIds.splice(preferredIndex, 1)[0];
    }

    const fallback = availableIds.shift();
    if (!fallback) {
      throw new Error(`Stage ${stageId} ran out of available object ids.`);
    }

    return fallback;
  }

  function createObject(id, type, slot, layer, extra = {}) {
    const meta = catalog.get(id);
    if (!meta) {
      throw new Error(`Missing base metadata for object id "${id}".`);
    }

    const position = POSITIONS[slot];
    if (!position) {
      throw new Error(`Unknown slot "${slot}".`);
    }

    const object = {
      id,
      label: meta.label,
      type,
      shape: meta.shape,
      x: position.x,
      y: position.y,
      width: meta.width,
      height: meta.height,
      layer,
      palette: meta.palette,
      ...extra
    };

    if (type === 'collectible') {
      delete object.goal;
    } else if (type === 'obstacle') {
      object.removable = false;
      delete object.goal;
    } else if (object.goal === undefined) {
      object.goal = true;
    }

    return object;
  }

  function createDivider(layer = 3) {
    const meta = catalog.get('divider');
    return {
      id: 'divider',
      label: meta.label,
      type: 'obstacle',
      shape: meta.shape,
      x: POSITIONS.divider.x,
      y: POSITIONS.divider.y,
      width: meta.width,
      height: meta.height,
      layer,
      palette: meta.palette,
      removable: false
    };
  }

  function createCollectible(slot, hiddenById) {
    return createObject(collectibleId, 'collectible', slot, 0, {
      hiddenBy: [hiddenById],
      rewardCoins: COLLECTIBLE_REWARD_COINS[collectibleId]
    });
  }

  function takeLockId() {
    return takeOne(LOCK_TARGET_IDS);
  }

  function takePairIds(count = 2) {
    const pairIds = [];
    for (let index = 0; index < count; index += 1) {
      pairIds.push(takeOne(PAIR_CANDIDATE_IDS));
    }
    return pairIds;
  }

  return {
    stageId,
    stageNumber,
    rng,
    takeOne,
    takeLockId,
    takePairIds,
    createObject,
    createDivider,
    createCollectible
  };
}

function buildTemplate0(context) {
  const finalLock = context.takeLockId();
  const leftKey = context.takeOne();
  const rightKey = context.takeOne();
  const leftMid = context.takeOne();
  const rightMid = context.takeOne();
  const leftStart = context.takeOne();
  const rightStart = context.takeOne();
  const [pairA, pairB] = context.takePairIds();
  const bonusGoal = context.takeOne();
  const group = `${context.stageId}-relay`;

  return [
    context.createCollectible('tl', leftStart),
    context.createObject(finalLock, 'locked', 'br', 1, { lockedBy: [leftKey, rightKey] }),
    context.createObject(leftKey, 'hidden', 'bl', 1, { hiddenBy: [leftMid] }),
    context.createObject(rightKey, 'hidden', 'bc', 1, { hiddenBy: [rightMid] }),
    context.createObject(leftMid, 'hidden', 'bl', 2, { hiddenBy: [pairA, pairB] }),
    context.createObject(rightMid, 'hidden', 'tr', 2, { hiddenBy: [rightStart] }),
    context.createObject(bonusGoal, 'hidden', 'tl', 3, { hiddenBy: [leftStart] }),
    context.createObject(leftStart, 'normal', 'tl', 4),
    context.createObject(rightStart, 'normal', 'tr', 5),
    context.createObject(pairA, 'linked', 'ml', 6, { linkedGroup: group }),
    context.createObject(pairB, 'linked', 'mr', 7, { linkedGroup: group })
  ];
}

function buildTemplate1(context) {
  const finalLock = context.takeLockId();
  const gateLock = context.takeLockId();
  const gateKey = context.takeOne();
  const routeKey = context.takeOne();
  const routeMid = context.takeOne();
  const leftMid = context.takeOne();
  const leftStart = context.takeOne();
  const rightStart = context.takeOne();
  const [pairA, pairB] = context.takePairIds();
  const group = `${context.stageId}-ledger`;

  return [
    context.createCollectible('tl', leftStart),
    context.createObject(finalLock, 'locked', 'br', 1, { lockedBy: [gateKey, routeKey] }),
    context.createObject(gateKey, 'hidden', 'bl', 1, { hiddenBy: [gateLock] }),
    context.createObject(routeKey, 'hidden', 'bc', 1, { hiddenBy: [routeMid, leftMid] }),
    context.createObject(gateLock, 'locked', 'bl', 2, { lockedBy: [pairA, pairB] }),
    context.createObject(routeMid, 'hidden', 'tr', 2, { hiddenBy: [rightStart] }),
    context.createDivider(3),
    context.createObject(leftMid, 'hidden', 'tl', 3, { hiddenBy: [leftStart] }),
    context.createObject(leftStart, 'normal', 'tl', 4),
    context.createObject(rightStart, 'normal', 'tr', 5),
    context.createObject(pairA, 'linked', 'ml', 6, { linkedGroup: group }),
    context.createObject(pairB, 'linked', 'mr', 7, { linkedGroup: group })
  ];
}

function buildTemplate2(context) {
  const finalLock = context.takeLockId();
  const leftKey = context.takeOne();
  const rightKey = context.takeOne();
  const leftMid = context.takeOne();
  const rightMid = context.takeOne();
  const sideSupport = context.takeOne();
  const bridge = context.takeOne();
  const leftStart = context.takeOne();
  const rightStart = context.takeOne();

  return [
    context.createCollectible('bl', leftStart),
    context.createObject(finalLock, 'locked', 'br', 1, { lockedBy: [leftKey, rightKey] }),
    context.createObject(leftKey, 'hidden', 'bl', 1, { hiddenBy: [leftMid] }),
    context.createObject(rightKey, 'hidden', 'bc', 1, { hiddenBy: [rightMid, bridge] }),
    context.createObject(leftMid, 'hidden', 'bl', 2, { hiddenBy: [leftStart] }),
    context.createObject(rightMid, 'hidden', 'tr', 2, { hiddenBy: [rightStart, sideSupport] }),
    context.createObject(sideSupport, 'normal', 'tl', 4),
    context.createObject(bridge, 'normal', 'ml', 5),
    context.createObject(rightStart, 'normal', 'tr', 6),
    context.createObject(leftStart, 'normal', 'bl', 7)
  ];
}

function buildTemplate3(context) {
  const finalLock = context.takeLockId();
  const gateLock = context.takeLockId();
  const gateKey = context.takeOne();
  const stackKey = context.takeOne();
  const stackMid = context.takeOne();
  const leftStart = context.takeOne();
  const rightStart = context.takeOne();
  const leftBonus = context.takeOne();
  const [pairA, pairB] = context.takePairIds();
  const group = `${context.stageId}-lattice`;

  return [
    context.createCollectible('mr', pairA),
    context.createObject(finalLock, 'locked', 'br', 1, { lockedBy: [gateKey, stackKey] }),
    context.createObject(gateKey, 'hidden', 'bl', 1, { hiddenBy: [gateLock] }),
    context.createObject(stackKey, 'hidden', 'bc', 1, { hiddenBy: [stackMid] }),
    context.createObject(gateLock, 'locked', 'bl', 2, { lockedBy: [pairA, pairB] }),
    context.createObject(stackMid, 'hidden', 'tr', 2, { hiddenBy: [rightStart] }),
    context.createObject(leftBonus, 'hidden', 'tl', 3, { hiddenBy: [leftStart] }),
    context.createObject(leftStart, 'normal', 'tl', 4),
    context.createObject(rightStart, 'normal', 'tr', 5),
    context.createObject(pairA, 'linked', 'ml', 6, { linkedGroup: group }),
    context.createObject(pairB, 'linked', 'mr', 7, { linkedGroup: group })
  ];
}

function buildTemplate4(context) {
  const finalLock = context.takeLockId();
  const gateLock = context.takeLockId();
  const gateKey = context.takeOne();
  const leftKey = context.takeOne();
  const rightKey = context.takeOne();
  const leftMid = context.takeOne();
  const rightMid = context.takeOne();
  const leftStart = context.takeOne();
  const rightStart = context.takeOne();
  const [pairA, pairB] = context.takePairIds();
  const group = `${context.stageId}-crown`;

  return [
    context.createCollectible('tr', rightStart),
    context.createObject(finalLock, 'locked', 'br', 1, { lockedBy: [gateKey, leftKey, rightKey] }),
    context.createObject(gateKey, 'hidden', 'bl', 1, { hiddenBy: [gateLock] }),
    context.createObject(leftKey, 'hidden', 'bc', 1, { hiddenBy: [leftMid] }),
    context.createObject(rightKey, 'hidden', 'tc', 1, { hiddenBy: [rightMid] }),
    context.createObject(gateLock, 'locked', 'bl', 2, { lockedBy: [pairA, pairB] }),
    context.createObject(leftMid, 'hidden', 'tl', 2, { hiddenBy: [leftStart] }),
    context.createObject(rightMid, 'hidden', 'tr', 2, { hiddenBy: [rightStart] }),
    context.createDivider(3),
    context.createObject(leftStart, 'normal', 'tl', 4),
    context.createObject(rightStart, 'normal', 'tr', 5),
    context.createObject(pairA, 'linked', 'ml', 6, { linkedGroup: group }),
    context.createObject(pairB, 'linked', 'mr', 7, { linkedGroup: group })
  ];
}

function buildTemplate5(context) {
  const finalLock = context.takeLockId();
  const leftKey = context.takeOne();
  const rightKey = context.takeOne();
  const rightMid = context.takeOne();
  const centerBonus = context.takeOne();
  const [pairA, pairB, pairC, pairD] = context.takePairIds(4);
  const groupA = `${context.stageId}-spiral-a`;
  const groupB = `${context.stageId}-spiral-b`;

  return [
    context.createCollectible('tl', pairA),
    context.createObject(finalLock, 'locked', 'br', 1, { lockedBy: [leftKey, rightKey] }),
    context.createObject(leftKey, 'hidden', 'bl', 1, { hiddenBy: [pairA, pairB] }),
    context.createObject(rightKey, 'hidden', 'bc', 1, { hiddenBy: [rightMid] }),
    context.createObject(rightMid, 'hidden', 'mr', 2, { hiddenBy: [pairC, pairD] }),
    context.createObject(centerBonus, 'hidden', 'tc', 3, { hiddenBy: [pairA, pairB] }),
    context.createObject(pairA, 'linked', 'tl', 4, { linkedGroup: groupA }),
    context.createObject(pairB, 'linked', 'tr', 5, { linkedGroup: groupA }),
    context.createObject(pairC, 'linked', 'ml', 6, { linkedGroup: groupB }),
    context.createObject(pairD, 'linked', 'mr', 7, { linkedGroup: groupB })
  ];
}

function buildTemplate6(context) {
  const finalLock = context.takeLockId();
  const firstVault = context.takeLockId();
  const secondVault = context.takeLockId();
  const firstKey = context.takeOne();
  const secondKey = context.takeOne();
  const sideKey = context.takeOne();
  const leftStart = context.takeOne();
  const bridge = context.takeOne();
  const rightStart = context.takeOne();

  return [
    context.createCollectible('tl', leftStart),
    context.createObject(finalLock, 'locked', 'br', 1, { lockedBy: [secondKey, sideKey] }),
    context.createObject(firstKey, 'hidden', 'bl', 1, { hiddenBy: [firstVault] }),
    context.createObject(secondKey, 'hidden', 'bc', 1, { hiddenBy: [secondVault] }),
    context.createObject(sideKey, 'hidden', 'mr', 1, { hiddenBy: [rightStart] }),
    context.createObject(firstVault, 'locked', 'bl', 2, { lockedBy: [leftStart, bridge] }),
    context.createObject(secondVault, 'locked', 'bc', 2, { lockedBy: [firstKey, rightStart] }),
    context.createObject(leftStart, 'normal', 'tl', 4),
    context.createObject(bridge, 'normal', 'ml', 5),
    context.createObject(rightStart, 'normal', 'tr', 6)
  ];
}

function buildTemplate7(context) {
  const finalLock = context.takeLockId();
  const leftKey = context.takeOne();
  const rightKey = context.takeOne();
  const leftMid = context.takeOne();
  const rightMid = context.takeOne();
  const leftStart = context.takeOne();
  const rightStart = context.takeOne();
  const [pairA, pairB] = context.takePairIds();
  const bridge = context.takeOne();
  const group = `${context.stageId}-current`;

  return [
    context.createCollectible('tl', leftStart),
    context.createObject(finalLock, 'locked', 'br', 1, { lockedBy: [leftKey, rightKey] }),
    context.createObject(leftKey, 'hidden', 'bl', 1, { hiddenBy: [leftMid, pairA, pairB] }),
    context.createObject(rightKey, 'hidden', 'bc', 1, { hiddenBy: [rightMid, pairA, pairB] }),
    context.createObject(leftMid, 'hidden', 'tl', 2, { hiddenBy: [leftStart] }),
    context.createObject(rightMid, 'hidden', 'tr', 2, { hiddenBy: [rightStart, bridge] }),
    context.createDivider(3),
    context.createObject(bridge, 'normal', 'tc', 4),
    context.createObject(leftStart, 'normal', 'tl', 5),
    context.createObject(rightStart, 'normal', 'tr', 6),
    context.createObject(pairA, 'linked', 'ml', 6, { linkedGroup: group }),
    context.createObject(pairB, 'linked', 'mr', 7, { linkedGroup: group })
  ];
}

const TEMPLATE_BUILDERS = [
  buildTemplate0,
  buildTemplate1,
  buildTemplate2,
  buildTemplate3,
  buildTemplate4,
  buildTemplate5,
  buildTemplate6,
  buildTemplate7
];

const ARC_TEMPLATE_POOLS = [
  [0, 2, 3],
  [0, 1, 2, 3],
  [1, 3, 4, 6],
  [3, 4, 5, 6],
  [4, 5, 6, 7],
  [4, 5, 6, 7],
  [5, 6, 7, 4]
];

const ARC_MOVE_SLACK = [3, 2, 2, 1, 1, 0, 0];
const MODIFIER_CHAIN_SLOTS = ['tc', 'ml', 'mr', 'bl', 'bc'];
const MODIFIER_PAIR_SLOTS = [
  ['ml', 'mr'],
  ['tl', 'tr'],
  ['bl', 'bc'],
  ['tc', 'mr'],
  ['ml', 'bc']
];

function getGeneratedMeta(stageNumber, templateIndexOverride = null) {
  const generatedIndex = stageNumber - EXISTING_STAGE_COUNT - 1;
  const arcIndex = Math.floor(generatedIndex / 25);
  const withinArcIndex = generatedIndex % 25;
  const templateIndex = templateIndexOverride ?? (withinArcIndex % TEMPLATE_META.length);
  const passIndex = Math.floor(withinArcIndex / TEMPLATE_META.length) + 1;
  const arcName = ARC_NAMES[Math.min(arcIndex, ARC_NAMES.length - 1)];
  const templateMeta = TEMPLATE_META[templateIndex];
  const romanSuffix = ['I', 'II', 'III', 'IV'][Math.min(passIndex - 1, 3)] ?? String(passIndex);

  return {
    id: stageNumberToId(stageNumber),
    title: `${arcName} ${templateMeta.title} ${romanSuffix}`,
    flavor: templateMeta.flavor,
    theme: `${arcName} ${templateMeta.theme}`
  };
}

function getNextLayer(objects) {
  return objects.reduce((maxLayer, object) => Math.max(maxLayer, object.layer), 0) + 1;
}

function getGoalObjectCount(objects) {
  return objects.filter((object) => object.goal).length;
}

function hasGoalBudget(objects, extraGoalCount) {
  return getGoalObjectCount(objects) + extraGoalCount <= GOAL_ITEM_IDS.length;
}

function appendUniqueIds(existing = [], additions = []) {
  return [...new Set([...existing, ...additions])];
}

function findFinalLock(objects) {
  return [...objects]
    .filter((object) => object.type === 'locked' && object.goal)
    .sort((left, right) => (right.x + right.y) - (left.x + left.y) || left.layer - right.layer)[0] ?? null;
}

function findPrimaryModifierTarget(objects, excludedIds = []) {
  return [...objects]
    .filter((object) => (
      object.goal
      && object.type !== 'linked'
      && object.type !== 'collectible'
      && object.type !== 'obstacle'
      && !excludedIds.includes(object.id)
    ))
    .sort((left, right) => left.layer - right.layer || (left.x + left.y) - (right.x + right.y))[0] ?? null;
}

function addCoverChain(objects, context, targetId, slot, depth) {
  const target = objects.find((object) => object.id === targetId);
  if (!target || depth <= 0) {
    return [];
  }

  const coverIds = [];
  for (let index = 0; index < depth; index += 1) {
    coverIds.push(context.takeOne());
  }

  target.hiddenBy = appendUniqueIds(target.hiddenBy, [coverIds[0]]);

  coverIds.forEach((coverId, index) => {
    const hiddenBy = index < coverIds.length - 1 ? [coverIds[index + 1]] : undefined;
    const type = hiddenBy ? 'hidden' : 'normal';
    objects.push(
      context.createObject(
        coverId,
        type,
        slot,
        getNextLayer(objects),
        hiddenBy ? { hiddenBy } : {}
      )
    );
  });

  return coverIds;
}

function addExtraFinalKeyChain(objects, context, slot, depth) {
  const finalLock = findFinalLock(objects);
  if (!finalLock) {
    return null;
  }

  const keyId = context.takeOne();
  finalLock.lockedBy = appendUniqueIds(finalLock.lockedBy, [keyId]);

  if (depth <= 0) {
    objects.push(context.createObject(keyId, 'normal', slot, getNextLayer(objects)));
    return keyId;
  }

  const coverIds = [];
  for (let index = 0; index < depth; index += 1) {
    coverIds.push(context.takeOne());
  }

  objects.push(
    context.createObject(keyId, 'hidden', slot, getNextLayer(objects), {
      hiddenBy: [coverIds[0]]
    })
  );

  coverIds.forEach((coverId, index) => {
    const hiddenBy = index < coverIds.length - 1 ? [coverIds[index + 1]] : undefined;
    const type = hiddenBy ? 'hidden' : 'normal';
    objects.push(
      context.createObject(
        coverId,
        type,
        slot,
        getNextLayer(objects),
        hiddenBy ? { hiddenBy } : {}
      )
    );
  });

  return keyId;
}

function addLinkedGate(objects, context, targetId, slots) {
  const target = objects.find((object) => object.id === targetId);
  if (!target) {
    return [];
  }

  const [pairA, pairB] = context.takePairIds();
  const group = `${context.stageId}-gate-${targetId}-${objects.length}`;
  target.hiddenBy = appendUniqueIds(target.hiddenBy, [pairA, pairB]);

  objects.push(
    context.createObject(pairA, 'linked', slots[0], getNextLayer(objects), { linkedGroup: group }),
    context.createObject(pairB, 'linked', slots[1], getNextLayer(objects), { linkedGroup: group })
  );

  return [pairA, pairB];
}

function applyDifficultyModifiers(stageNumber, objects, context) {
  const generatedIndex = stageNumber - EXISTING_STAGE_COUNT - 1;
  const arcIndex = Math.floor(generatedIndex / 25);
  const withinArcIndex = generatedIndex % 25;
  const finalLock = findFinalLock(objects);
  const primaryTarget = findPrimaryModifierTarget(objects, finalLock ? [finalLock.id] : []);
  const slotA = MODIFIER_CHAIN_SLOTS[(generatedIndex + arcIndex) % MODIFIER_CHAIN_SLOTS.length];
  const slotB = MODIFIER_CHAIN_SLOTS[(generatedIndex + arcIndex + 2) % MODIFIER_CHAIN_SLOTS.length];
  const pairSlotsA = MODIFIER_PAIR_SLOTS[(generatedIndex + withinArcIndex) % MODIFIER_PAIR_SLOTS.length];
  const pairSlotsB = MODIFIER_PAIR_SLOTS[(generatedIndex + withinArcIndex + 2) % MODIFIER_PAIR_SLOTS.length];

  if (arcIndex >= 1 && primaryTarget && hasGoalBudget(objects, withinArcIndex >= 12 ? 2 : 1)) {
    addCoverChain(objects, context, primaryTarget.id, slotA, withinArcIndex >= 12 ? 2 : 1);
  }

  let extraFinalKeyId = null;
  if (arcIndex >= 2 && hasGoalBudget(objects, 2)) {
    extraFinalKeyId = addExtraFinalKeyChain(objects, context, slotB, 1);
  }

  if (arcIndex >= 3 && finalLock && hasGoalBudget(objects, 2)) {
    addLinkedGate(objects, context, finalLock.id, pairSlotsA);
  }

  if (arcIndex >= 4) {
    const secondaryTarget = findPrimaryModifierTarget(
      objects,
      appendUniqueIds(finalLock ? [finalLock.id] : [], extraFinalKeyId ? [extraFinalKeyId] : [])
    );
    if (secondaryTarget && hasGoalBudget(objects, 1)) {
      addCoverChain(objects, context, secondaryTarget.id, MODIFIER_CHAIN_SLOTS[(generatedIndex + 3) % MODIFIER_CHAIN_SLOTS.length], 1);
    }
  }

  if (arcIndex >= 5 && hasGoalBudget(objects, 2)) {
    addExtraFinalKeyChain(objects, context, MODIFIER_CHAIN_SLOTS[(generatedIndex + 4) % MODIFIER_CHAIN_SLOTS.length], 1);
  }

  if (arcIndex >= 6) {
    const finalLockTarget = findFinalLock(objects);
    const gatedKeyTarget = finalLockTarget
      ? objects.find((object) => (finalLockTarget.lockedBy ?? []).includes(object.id))
      : null;
    if (gatedKeyTarget && hasGoalBudget(objects, 2)) {
      addLinkedGate(objects, context, gatedKeyTarget.id, pairSlotsB);
    }
  }

  if (arcIndex >= 3 && !objects.some((object) => object.type === 'obstacle') && withinArcIndex % 5 === 2) {
    objects.push(context.createDivider(3));
  }

  return ARC_MOVE_SLACK[Math.min(arcIndex, ARC_MOVE_SLACK.length - 1)] + (withinArcIndex < 8 ? 1 : 0);
}

function dedupeGroupActions(actions) {
  const map = new Map();
  for (const action of actions) {
    const key = [...action].sort().join('|');
    if (!map.has(key)) {
      map.set(key, action);
    }
  }
  return [...map.values()];
}

function computeAvailableGoalActions(stage, removed) {
  const objectMap = new Map(stage.objects.map((object) => [object.id, object]));
  const available = [];

  for (const object of stage.objects) {
    if (removed.has(object.id) || object.type === 'collectible' || object.type === 'obstacle') {
      continue;
    }

    const hiddenBy = object.hiddenBy ?? [];
    const lockedBy = object.lockedBy ?? [];
    const visible = hiddenBy.every((dependencyId) => removed.has(dependencyId));
    const locked = lockedBy.some((dependencyId) => !removed.has(dependencyId));

    if (!visible || locked) {
      continue;
    }

    if (object.linkedGroup) {
      const members = stage.objects.filter((candidate) => (
        candidate.linkedGroup === object.linkedGroup
        && candidate.type === 'linked'
        && !removed.has(candidate.id)
      ));
      const allVisible = members.every((member) => (
        (member.hiddenBy ?? []).every((dependencyId) => removed.has(dependencyId))
        && !(member.lockedBy ?? []).some((dependencyId) => !removed.has(dependencyId))
      ));
      if (allVisible) {
        available.push(members.map((member) => member.id));
      }
      continue;
    }

    available.push([object.id]);
  }

  return dedupeGroupActions(available).filter((action) => action.some((id) => stage.goalIds.includes(id)));
}

function validateStage(stage) {
  const objectIds = new Set();
  const objectMap = new Map();

  for (const object of stage.objects) {
    if (objectIds.has(object.id)) {
      throw new Error(`${stage.id} contains a duplicate object id: ${object.id}`);
    }
    objectIds.add(object.id);
    objectMap.set(object.id, object);
  }

  for (const goalId of stage.goalIds) {
    if (!objectMap.has(goalId)) {
      throw new Error(`${stage.id} references a missing goal id: ${goalId}`);
    }
  }

  const linkedGroups = new Map();
  for (const object of stage.objects) {
    for (const dependencyId of [...(object.hiddenBy ?? []), ...(object.lockedBy ?? [])]) {
      if (!objectMap.has(dependencyId)) {
        throw new Error(`${stage.id} references a missing dependency: ${dependencyId}`);
      }
      if (dependencyId === object.id) {
        throw new Error(`${stage.id} has a self dependency on ${object.id}`);
      }
    }

    if (object.type === 'linked') {
      if (!object.linkedGroup) {
        throw new Error(`${stage.id} has a linked object without a linkedGroup: ${object.id}`);
      }
      const members = linkedGroups.get(object.linkedGroup) ?? [];
      members.push(object.id);
      linkedGroups.set(object.linkedGroup, members);
    }
  }

  for (const [groupId, members] of linkedGroups.entries()) {
    if (members.length < 2) {
      throw new Error(`${stage.id} has an incomplete linked group "${groupId}"`);
    }
  }

  const removed = new Set();
  let moveCount = 0;
  let safety = 0;

  while (safety < 200) {
    safety += 1;
    const actions = computeAvailableGoalActions(stage, removed);
    if (actions.length === 0) {
      break;
    }

    const [nextAction] = actions;
    nextAction.forEach((id) => removed.add(id));
    moveCount += 1;
  }

  const allGoalsReachable = stage.goalIds.every((goalId) => removed.has(goalId));
  if (!allGoalsReachable) {
    throw new Error(`${stage.id} is not solvable with its declared dependency graph.`);
  }

  if (stage.moves < moveCount) {
    throw new Error(`${stage.id} requires at least ${moveCount} moves, but only grants ${stage.moves}.`);
  }
}

function buildStage(stageNumber, catalog) {
  const context = createContext(stageNumber, catalog);
  const generatedIndex = stageNumber - EXISTING_STAGE_COUNT - 1;
  const arcIndex = Math.floor(generatedIndex / 25);
  const withinArcIndex = generatedIndex % 25;
  const templatePool = ARC_TEMPLATE_POOLS[Math.min(arcIndex, ARC_TEMPLATE_POOLS.length - 1)];
  const templateIndex = templatePool[withinArcIndex % templatePool.length];
  const meta = getGeneratedMeta(stageNumber, templateIndex);
  const objects = TEMPLATE_BUILDERS[templateIndex](context)
    .sort((left, right) => left.layer - right.layer || left.id.localeCompare(right.id));
  const moveSlack = applyDifficultyModifiers(stageNumber, objects, context);
  objects.sort((left, right) => left.layer - right.layer || left.id.localeCompare(right.id));

  const linkedGroups = new Set();
  let minimumMoves = 0;
  for (const object of objects) {
    if (!object.goal) {
      continue;
    }
    if (object.linkedGroup) {
      if (linkedGroups.has(object.linkedGroup)) {
        continue;
      }
      linkedGroups.add(object.linkedGroup);
    }
    minimumMoves += 1;
  }

  const stage = {
    id: meta.id,
    name: meta.title,
    theme: meta.theme,
    description: meta.flavor,
    moves: minimumMoves + moveSlack,
    targetCoins: 48 + stageNumber * 3 + arcIndex * 12,
    board: BOARD,
    goalIds: objects.filter((object) => object.goal).map((object) => object.id),
    objects
  };

  validateStage(stage);
  return stage;
}

function writeGeneratedStages(catalog) {
  const generatedManifestMeta = [];

  for (let stageNumber = EXISTING_STAGE_COUNT + 1; stageNumber <= TOTAL_STAGE_COUNT; stageNumber += 1) {
    const stage = buildStage(stageNumber, catalog);
    const stagePath = path.join(stagesDir, `${stage.id}.json`);
    fs.writeFileSync(stagePath, `${JSON.stringify(stage, null, 2)}\n`, 'utf8');
    generatedManifestMeta.push({
      id: stage.id,
      title: stage.name,
      flavor: stage.description
    });
  }

  return generatedManifestMeta;
}

function writeManifest(generatedManifestMeta) {
  const manifestEntries = [...MANUAL_STAGE_META, ...generatedManifestMeta];
  const lines = [
    'export interface StageManifestEntry {',
    '  id: string;',
    '  title: string;',
    '  flavor: string;',
    '  path: string;',
    '}',
    '',
    'export const stageManifest: StageManifestEntry[] = ['
  ];

  manifestEntries.forEach((entry) => {
    lines.push('  {');
    lines.push(`    id: '${entry.id}',`);
    lines.push(`    title: ${JSON.stringify(entry.title)},`);
    lines.push(`    flavor: ${JSON.stringify(entry.flavor)}`);
    lines.push('  },');
  });

  lines.push('].map((entry) => ({');
  lines.push('  ...entry,');
  lines.push('  path: `/stages/${entry.id}.json`');
  lines.push('}));');
  lines.push('');

  fs.writeFileSync(manifestPath, `${lines.join('\n')}`, 'utf8');
}

function main() {
  const catalog = loadCatalog();
  const generatedManifestMeta = writeGeneratedStages(catalog);
  writeManifest(generatedManifestMeta);
  console.log(`Generated stages ${EXISTING_STAGE_COUNT + 1}-${TOTAL_STAGE_COUNT} and refreshed stageManifest.ts`);
}

main();
