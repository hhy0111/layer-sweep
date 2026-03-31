import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'file:///C:/Users/hhy01/.codex/skills/develop-web-game/node_modules/playwright/index.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:4175/';
const outputDir = process.argv[3] ?? path.resolve('output/web-game/daily-play-flow');

const PROGRESS_STORAGE_KEY = 'layer-sweep-progress-v1';
const AUDIO_STORAGE_KEY = 'layer-sweep-audio-enabled-v1';
const VIEWPORT_WIDTH = 1280;
const VIEWPORT_HEIGHT = 720;
const GAME_WIDTH = 720;
const GAME_HEIGHT = 1280;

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

  const todayKey = await page.evaluate(() => {
    const date = new Date();
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  });

  await page.evaluate(({ progressKey, audioKey, today }) => {
    window.localStorage.setItem(progressKey, JSON.stringify({
      version: 4,
      unlockedStageCount: 1,
      lastPlayedStageIndex: 0,
      completedStageIds: [],
      bestCoinsByStage: {},
      bestMovesLeftByStage: {},
      totalCoins: 150,
      hintCharges: 3,
      extraMoveCharges: 0,
      continueCharges: 0,
      collectedItemIds: [],
      lastDailyRewardDate: today,
      dailyRewardStreak: 1,
      dailyPlayDate: today,
      dailyAttemptsUsed: 10,
      dailyAdBundleClaims: 0
    }));
    window.localStorage.setItem(audioKey, '1');
  }, { progressKey: PROGRESS_STORAGE_KEY, audioKey: AUDIO_STORAGE_KEY, today: todayKey });

  await page.reload({ waitUntil: 'networkidle' });
  await waitForGameReady();

  const exhaustedMenu = await writeSnapshot('menu-exhausted');
  assert.equal(exhaustedMenu.mode, 'menu');
  assert.equal(exhaustedMenu.dailyPlay.attemptsRemaining, 0);
  assert.equal(exhaustedMenu.billing.products.daily_play_pass.owned, false);

  await clickGame(542, 543);
  await page.waitForTimeout(400);
  const blockedStart = await readState();
  assert.equal(blockedStart.mode, 'menu');
  assert.equal(blockedStart.dailyPlay.attemptsRemaining, 0);

  await clickGame(215, 363);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.dailyPlay.attemptsRemaining === 5 && payload.dailyPlay.adBundleClaims === 1;
  });

  const refilledMenu = await writeSnapshot('menu-refilled');
  assert.equal(refilledMenu.dailyPlay.totalAttempts, 15);
  assert.equal(refilledMenu.dailyPlay.attemptsRemaining, 5);

  await clickGame(542, 543);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.mode === 'playing' && payload.stageId === 'stage-001' && payload.dailyPlay.attemptsRemaining === 4;
  });

  const stageStarted = await writeSnapshot('stage-started');
  assert.equal(stageStarted.dailyPlay.attemptsRemaining, 4);

  await page.keyboard.press('m');
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.mode === 'menu';
  });

  await clickGame(236, 107);
  await page.waitForTimeout(300);
  await clickGame(556, 534);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.mode === 'menu'
      && payload.billing.products.daily_play_pass.owned === true
      && payload.dailyPlay.totalAttempts === 25
      && payload.dailyPlay.attemptsRemaining === 14;
  });

  const passPurchased = await writeSnapshot('menu-pass-purchased');
  assert.equal(passPurchased.billing.products.daily_play_pass.owned, true);
  assert.equal(passPurchased.dailyPlay.totalAttempts, 25);
  assert.equal(passPurchased.dailyPlay.attemptsRemaining, 14);

  await page.reload({ waitUntil: 'networkidle' });
  await waitForGameReady();

  const reloadedMenu = await writeSnapshot('menu-after-reload');
  assert.equal(reloadedMenu.billing.products.daily_play_pass.owned, true);
  assert.equal(reloadedMenu.dailyPlay.totalAttempts, 25);
  assert.equal(reloadedMenu.dailyPlay.attemptsRemaining, 14);
} finally {
  await fs.writeFile(path.join(outputDir, 'errors.json'), `${JSON.stringify(errors, null, 2)}\n`, 'utf8');
  await browser.close();
}
