import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'file:///C:/Users/hhy01/.codex/skills/develop-web-game/node_modules/playwright/index.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:4175/';
const outputDir = process.argv[3] ?? path.resolve('output/web-game/shop-bundle-flow');

const PROGRESS_STORAGE_KEY = 'layer-sweep-progress-v1';
const AUDIO_STORAGE_KEY = 'layer-sweep-audio-enabled-v1';
const VIEWPORT_WIDTH = 1280;
const VIEWPORT_HEIGHT = 720;
const GAME_WIDTH = 720;
const GAME_HEIGHT = 1280;

const seedProgress = {
  version: 3,
  unlockedStageCount: 25,
  lastPlayedStageIndex: 20,
  completedStageIds: Array.from({ length: 20 }, (_, index) => `stage-${`${index + 1}`.padStart(3, '0')}`),
  bestCoinsByStage: {},
  bestMovesLeftByStage: {},
  totalCoins: 180,
  hintCharges: 1,
  extraMoveCharges: 0,
  continueCharges: 0,
  collectedItemIds: ['leaf', 'shell'],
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
  assert.equal(menuInitial.totalCoins, 180);
  assert.equal(menuInitial.hintCharges, 1);
  assert.equal(menuInitial.extraMoveCharges, 0);
  assert.equal(menuInitial.continueCharges, 0);

  await clickGame(254, 327);
  await clickGame(556, 748);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.totalCoins === 125 && payload.hintCharges === 2 && payload.extraMoveCharges === 1;
  });

  await clickGame(556, 806);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.totalCoins === 55 && payload.hintCharges === 3 && payload.extraMoveCharges === 1 && payload.continueCharges === 1;
  });

  const menuAfterPacks = await writeSnapshot('menu-after-packs');
  assert.equal(menuAfterPacks.totalCoins, 55);
  assert.equal(menuAfterPacks.hintCharges, 3);
  assert.equal(menuAfterPacks.extraMoveCharges, 1);
  assert.equal(menuAfterPacks.continueCharges, 1);

  await page.reload({ waitUntil: 'networkidle' });
  await waitForGameReady();

  const menuAfterReload = await writeSnapshot('menu-after-reload');
  assert.equal(menuAfterReload.totalCoins, 55);
  assert.equal(menuAfterReload.hintCharges, 3);
  assert.equal(menuAfterReload.extraMoveCharges, 1);
  assert.equal(menuAfterReload.continueCharges, 1);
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
