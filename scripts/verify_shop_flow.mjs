import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'file:///C:/Users/hhy01/.codex/skills/develop-web-game/node_modules/playwright/index.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:4175/';
const outputDir = process.argv[3] ?? path.resolve('output/web-game/shop-flow');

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
  unlockedStageCount: 20,
  lastPlayedStageIndex: 15,
  completedStageIds: Array.from({ length: 15 }, (_, index) => `stage-${`${index + 1}`.padStart(3, '0')}`),
  bestCoinsByStage: {},
  bestMovesLeftByStage: {},
  totalCoins: 120,
  hintCharges: 1,
  extraMoveCharges: 0,
  continueCharges: 0,
  collectedItemIds: [],
  lastDailyRewardDate: null,
  dailyRewardStreak: 0
};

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

async function readStorage() {
  return page.evaluate(({ progressKey, audioKey }) => ({
    progress: window.localStorage.getItem(progressKey),
    audio: window.localStorage.getItem(audioKey)
  }), { progressKey: PROGRESS_STORAGE_KEY, audioKey: AUDIO_STORAGE_KEY });
}

async function writeSnapshot(name) {
  const screenshotPath = path.join(outputDir, `${name}.png`);
  const statePath = path.join(outputDir, `${name}.json`);
  const storagePath = path.join(outputDir, `${name}-storage.json`);
  const state = await readState();
  const storage = await readStorage();

  await page.screenshot({ path: screenshotPath });
  await fs.writeFile(statePath, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  await fs.writeFile(storagePath, `${JSON.stringify(storage, null, 2)}\n`, 'utf8');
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

async function clickObject(clickId, removedIds, pauseMs = 420) {
  const state = await readState();
  const target = state.visibleObjects.find((object) => object.id === clickId);
  assert.ok(target, `Expected visible object ${clickId}.`);
  assert.equal(target.locked, false, `Expected ${clickId} to be unlocked.`);

  await clickGame(target.x + BOARD_OFFSET_X, target.y + BOARD_OFFSET_Y, pauseMs);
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
  }, { progressKey: PROGRESS_STORAGE_KEY, audioKey: AUDIO_STORAGE_KEY, progress: seedProgress });

  await page.reload({ waitUntil: 'networkidle' });
  await waitForGameReady();

  const menuInitial = await writeSnapshot('menu-initial');
  assert.equal(menuInitial.mode, 'menu');
  assert.equal(menuInitial.totalCoins, 120);
  assert.equal(menuInitial.hintCharges, 1);
  assert.equal(menuInitial.extraMoveCharges, 0);
  assert.equal(menuInitial.continueCharges, 0);

  await clickGame(254, 327);
  await clickGame(556, 578);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.totalCoins === 95 && payload.hintCharges === 2;
  });

  await clickGame(556, 640);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.totalCoins === 60 && payload.extraMoveCharges === 1;
  });

  await clickGame(556, 702);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.totalCoins === 10 && payload.continueCharges === 1;
  });

  const menuAfterBuys = await writeSnapshot('menu-after-buys');
  assert.equal(menuAfterBuys.hintCharges, 2);
  assert.equal(menuAfterBuys.extraMoveCharges, 1);
  assert.equal(menuAfterBuys.continueCharges, 1);

  await page.reload({ waitUntil: 'networkidle' });
  await waitForGameReady();

  const menuAfterReload = await writeSnapshot('menu-after-reload');
  assert.equal(menuAfterReload.totalCoins, 10);
  assert.equal(menuAfterReload.hintCharges, 2);
  assert.equal(menuAfterReload.extraMoveCharges, 1);
  assert.equal(menuAfterReload.continueCharges, 1);

  await clickGame(542, 465);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.mode === 'playing' && payload.stageId === 'stage-016';
  });

  await clickGame(525, 107);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.hintCharges === 1;
  });

  await clickGame(360, 1139);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.movesLeft === 10 && payload.extraMoveCharges === 0 && payload.extraMovesUsed === true;
  });

  const stage16Boosted = await writeSnapshot('stage16-boosted');
  assert.equal(stage16Boosted.hintCharges, 1);
  assert.equal(stage16Boosted.extraMoveCharges, 0);

  await page.keyboard.press('m');
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.mode === 'menu';
  });

  await clickGame(542, 465);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.mode === 'playing' && payload.stageId === 'stage-016';
  });

  await clickObject('tags', ['tags']);
  await clickObject('notebook', ['notebook']);
  await clickObject('box', ['box']);
  await clickObject('buttoncard', ['buttoncard']);
  await clickObject('scissors', ['scissors', 'tape']);
  await clickObject('shell', ['shell']);
  await clickObject('pouch', ['pouch']);
  await clickObject('keyring', ['keyring']);

  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.mode === 'result' && payload.stageId === 'stage-016' && payload.continueCharges === 1;
  });

  const stage16Failed = await writeSnapshot('stage16-failed');
  assert.equal(stage16Failed.movesLeft, 0);
  assert.equal(stage16Failed.continueCharges, 1);

  await clickGame(523, 648);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.mode === 'playing' && payload.movesLeft === 3 && payload.continueCharges === 0 && payload.continueUsed === true;
  });

  const stage16Continued = await writeSnapshot('stage16-continued');
  assert.equal(stage16Continued.movesLeft, 3);
  assert.equal(stage16Continued.continueCharges, 0);

  await clickObject('jar', ['jar']);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.mode === 'result' && payload.stageId === 'stage-016' && payload.completedStageIds.includes('stage-016');
  });

  const stage16Clear = await writeSnapshot('stage16-clear');
  assert.ok(stage16Clear.totalCoins > 10);
  assert.equal(stage16Clear.hintCharges, 1);
  assert.equal(stage16Clear.extraMoveCharges, 0);
  assert.equal(stage16Clear.continueCharges, 0);
  assert.ok(stage16Clear.collectionCount >= 1);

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
