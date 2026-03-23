import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'file:///C:/Users/hhy01/.codex/skills/develop-web-game/node_modules/playwright/index.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:4175/';
const outputDir = process.argv[3] ?? path.resolve('output/web-game/stage21-25-batch');

const PROGRESS_STORAGE_KEY = 'layer-sweep-progress-v1';
const AUDIO_STORAGE_KEY = 'layer-sweep-audio-enabled-v1';
const VIEWPORT_WIDTH = 1280;
const VIEWPORT_HEIGHT = 720;
const GAME_WIDTH = 720;
const GAME_HEIGHT = 1280;
const BOARD_OFFSET_X = 40;
const BOARD_OFFSET_Y = 220;

const seedProgress = {
  version: 3,
  unlockedStageCount: 25,
  lastPlayedStageIndex: 20,
  completedStageIds: Array.from({ length: 20 }, (_, index) => `stage-${`${index + 1}`.padStart(3, '0')}`),
  bestCoinsByStage: {},
  bestMovesLeftByStage: {},
  totalCoins: 640,
  hintCharges: 5,
  extraMoveCharges: 2,
  continueCharges: 1,
  collectedItemIds: ['leaf', 'shell', 'acorn'],
  lastDailyRewardDate: null,
  dailyRewardStreak: 0
};

const stageChecks = [
  {
    stageId: 'stage-021',
    localIndex: 0,
    openClickableIds: ['tags', 'notebook', 'soap', 'cup'],
    steps: [
      { clickId: 'tags', removedIds: ['tags'] },
      { clickId: 'notebook', removedIds: ['notebook'] },
      { clickId: 'soap', removedIds: ['soap', 'cup'] },
      { clickId: 'bowl', removedIds: ['bowl'] },
      { clickId: 'keyring', removedIds: ['keyring'] },
      { clickId: 'spoon', removedIds: ['spoon'] },
      { clickId: 'cable', removedIds: ['cable'] },
      { clickId: 'jar', removedIds: ['jar'] }
    ]
  },
  {
    stageId: 'stage-022',
    localIndex: 1,
    openClickableIds: ['sponge', 'box', 'tape', 'scissors'],
    steps: [
      { clickId: 'sponge', removedIds: ['sponge'] },
      { clickId: 'box', removedIds: ['box'] },
      { clickId: 'buttoncard', removedIds: ['buttoncard'] },
      { clickId: 'notebook', removedIds: ['notebook'] },
      { clickId: 'tape', removedIds: ['tape', 'scissors'] },
      { clickId: 'pouch', removedIds: ['pouch'] },
      { clickId: 'keyring', removedIds: ['keyring'] },
      { clickId: 'tin', removedIds: ['tin'] },
      { clickId: 'jar', removedIds: ['jar'] }
    ]
  },
  {
    stageId: 'stage-023',
    localIndex: 2,
    openClickableIds: ['mug', 'napkin', 'cable', 'scissors'],
    steps: [
      { clickId: 'mug', removedIds: ['mug'] },
      { clickId: 'plate', removedIds: ['plate'] },
      { clickId: 'bowl', removedIds: ['bowl'] },
      { clickId: 'spoon', removedIds: ['spoon'] },
      { clickId: 'cable', removedIds: ['cable', 'scissors'] },
      { clickId: 'tin', removedIds: ['tin'] },
      { clickId: 'napkin', removedIds: ['napkin'] },
      { clickId: 'keyring', removedIds: ['keyring'] },
      { clickId: 'jar', removedIds: ['jar'] }
    ]
  },
  {
    stageId: 'stage-024',
    localIndex: 3,
    openClickableIds: ['tags', 'notebook', 'soap', 'cup'],
    steps: [
      { clickId: 'tags', removedIds: ['tags'] },
      { clickId: 'notebook', removedIds: ['notebook'] },
      { clickId: 'box', removedIds: ['box'] },
      { clickId: 'buttoncard', removedIds: ['buttoncard'] },
      { clickId: 'cable', removedIds: ['cable'] },
      { clickId: 'soap', removedIds: ['soap', 'cup'] },
      { clickId: 'pouch', removedIds: ['pouch'] },
      { clickId: 'keyring', removedIds: ['keyring'] },
      { clickId: 'jar', removedIds: ['jar'] }
    ]
  },
  {
    stageId: 'stage-025',
    localIndex: 4,
    openClickableIds: ['notebook', 'mug', 'soap', 'cup'],
    steps: [
      { clickId: 'notebook', removedIds: ['notebook'] },
      { clickId: 'box', removedIds: ['box'] },
      { clickId: 'buttoncard', removedIds: ['buttoncard'] },
      { clickId: 'mug', removedIds: ['mug'] },
      { clickId: 'plate', removedIds: ['plate'] },
      { clickId: 'bowl', removedIds: ['bowl'] },
      { clickId: 'cable', removedIds: ['cable'] },
      { clickId: 'soap', removedIds: ['soap', 'cup'] },
      { clickId: 'pouch', removedIds: ['pouch'] },
      { clickId: 'keyring', removedIds: ['keyring'] },
      { clickId: 'jar', removedIds: ['jar'] }
    ]
  }
];

await fs.mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT } });
const errors = [];

page.on('pageerror', (error) => {
  errors.push({
    type: 'pageerror',
    message: error.message
  });
});

page.on('console', (message) => {
  if (message.type() === 'error') {
    errors.push({
      type: 'console',
      message: message.text()
    });
  }
});

async function waitForGameReady() {
  await page.waitForFunction(() => typeof window.render_game_to_text === 'function');
  await page.waitForTimeout(250);
}

async function readState() {
  const text = await page.evaluate(() => window.render_game_to_text());
  return JSON.parse(text);
}

async function writeSnapshot(name) {
  const screenshotPath = path.join(outputDir, `${name}.png`);
  const statePath = path.join(outputDir, `${name}.json`);
  const state = await readState();

  await page.screenshot({ path: screenshotPath });
  await fs.writeFile(statePath, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  return state;
}

async function clickGame(gameX, gameY, pauseMs = 320) {
  const point = await page.evaluate(({ x, y, viewportWidth, viewportHeight, gameWidth, gameHeight }) => {
    const canvas = document.querySelector('canvas');
    if (!canvas) {
      return null;
    }

    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(viewportWidth / gameWidth, viewportHeight / gameHeight);
    const offsetX = (viewportWidth - gameWidth * scale) / 2;
    const offsetY = (viewportHeight - gameHeight * scale) / 2;

    return {
      x: rect.left + offsetX + x * scale,
      y: rect.top + offsetY + y * scale
    };
  }, {
    x: gameX,
    y: gameY,
    viewportWidth: VIEWPORT_WIDTH,
    viewportHeight: VIEWPORT_HEIGHT,
    gameWidth: GAME_WIDTH,
    gameHeight: GAME_HEIGHT
  });

  if (!point) {
    throw new Error('Unable to resolve game click point.');
  }

  await page.mouse.click(point.x, point.y);
  await page.waitForTimeout(pauseMs);
}

async function clickStageButton(localIndex) {
  const centerY = 465 + localIndex * 156;
  await clickGame(542, centerY, 420);
}

async function clickObject(clickId, removedIds) {
  const state = await readState();
  const target = state.visibleObjects.find((object) => object.id === clickId);
  assert.ok(target, `Expected visible object ${clickId}.`);

  await clickGame(target.x + BOARD_OFFSET_X, target.y + BOARD_OFFSET_Y, 420);
  await page.waitForFunction((expectedIds) => {
    const payload = JSON.parse(window.render_game_to_text());
    return expectedIds.every((id) => !payload.visibleObjects.some((object) => object.id === id));
  }, removedIds);
}

try {
  await page.goto(url, { waitUntil: 'networkidle' });
  await waitForGameReady();

  await page.evaluate(({ progressKey, audioKey, progress }) => {
    window.localStorage.setItem(progressKey, JSON.stringify(progress));
    window.localStorage.setItem(audioKey, '1');
  }, {
    progressKey: PROGRESS_STORAGE_KEY,
    audioKey: AUDIO_STORAGE_KEY,
    progress: seedProgress
  });

  await page.reload({ waitUntil: 'networkidle' });
  await waitForGameReady();

  const initialMenu = await writeSnapshot('menu-page-5');
  assert.equal(initialMenu.mode, 'menu');
  assert.equal(initialMenu.unlockedStageCount, 25);

  for (const stageCheck of stageChecks) {
    await clickStageButton(stageCheck.localIndex);
    await page.waitForFunction((stageId) => {
      const payload = JSON.parse(window.render_game_to_text());
      return payload.mode === 'playing' && payload.stageId === stageId;
    }, stageCheck.stageId);

    const openState = await writeSnapshot(`${stageCheck.stageId}-open`);
    assert.equal(openState.stageId, stageCheck.stageId);
    for (const requiredId of stageCheck.openClickableIds) {
      assert.ok(
        openState.clickableIds.includes(requiredId),
        `${stageCheck.stageId} should expose ${requiredId} on open.`
      );
    }

    for (const step of stageCheck.steps) {
      await clickObject(step.clickId, step.removedIds);
    }

    await page.waitForFunction((stageId) => {
      const payload = JSON.parse(window.render_game_to_text());
      return payload.mode === 'result' && payload.stageId === stageId;
    }, stageCheck.stageId);

    const clearState = await writeSnapshot(`${stageCheck.stageId}-clear`);
    assert.equal(clearState.mode, 'result');
    assert.equal(clearState.stageId, stageCheck.stageId);
    assert.ok(clearState.completedStageIds.includes(stageCheck.stageId));

    await page.keyboard.press('m');
    await page.waitForFunction(() => {
      const payload = JSON.parse(window.render_game_to_text());
      return payload.mode === 'menu';
    });
  }

  await writeSnapshot('menu-after-batch');
} finally {
  await fs.writeFile(
    path.join(outputDir, 'errors.json'),
    `${JSON.stringify(errors, null, 2)}\n`,
    'utf8'
  );
  await browser.close();
}

if (errors.length > 0) {
  throw new Error(`Console or page errors detected: ${errors[0].message}`);
}
