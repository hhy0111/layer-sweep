import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'file:///C:/Users/hhy01/.codex/skills/develop-web-game/node_modules/playwright/index.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:4180/';
const outputDir = process.argv[3] ?? path.resolve('output/web-game/meta-flow');

const GAME_OFFSET_X = 437.5;
const GAME_SCALE = 0.5625;
const PROGRESS_STORAGE_KEY = 'layer-sweep-progress-v1';
const AUDIO_STORAGE_KEY = 'layer-sweep-audio-enabled-v1';

const seedProgress = {
  version: 2,
  unlockedStageCount: 10,
  lastPlayedStageIndex: 0,
  completedStageIds: [],
  bestCoinsByStage: {},
  bestMovesLeftByStage: {},
  totalCoins: 0,
  hintCharges: 3,
  collectedItemIds: [],
  lastDailyRewardDate: null,
  dailyRewardStreak: 0
};

await fs.mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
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

async function clickGame(gameX, gameY, pauseMs = 300) {
  const screenX = GAME_OFFSET_X + gameX * GAME_SCALE;
  const screenY = gameY * GAME_SCALE;
  await page.mouse.click(screenX, screenY);
  await page.waitForTimeout(pauseMs);
}

async function clickViewport(screenX, screenY, pauseMs = 300) {
  await page.mouse.click(screenX, screenY);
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
  assert.equal(menuInitial.totalCoins, 0);
  assert.equal(menuInitial.hintCharges, 3);
  assert.equal(menuInitial.collectionCount, 0);
  assert.equal(menuInitial.dailyRewardClaimable, true);

  await clickGame(166, 327);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.mode === 'menu' && payload.dailyRewardClaimable === false;
  });

  const menuAfterDaily = await writeSnapshot('menu-after-daily');
  assert.equal(menuAfterDaily.totalCoins, 20);
  assert.equal(menuAfterDaily.hintCharges, 3);
  assert.equal(menuAfterDaily.dailyRewardClaimable, false);
  assert.equal(menuAfterDaily.dailyRewardStreak, 1);

  await clickGame(542, 1089);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.stageId === 'stage-005' && payload.mode === 'playing';
  });

  const stage5Open = await writeSnapshot('stage5-open');
  assert.equal(stage5Open.stageId, 'stage-005');
  assert.equal(stage5Open.hintCharges, 3);

  await clickGame(525, 107);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.hintCharges === 2;
  });

  const stage5AfterHint = await writeSnapshot('stage5-after-hint');
  assert.equal(stage5AfterHint.hintCharges, 2);

  await clickGame(285, 1011);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.clickableIds.includes('leaf');
  });

  const stage5AfterMug = await writeSnapshot('stage5-after-mug');
  assert.equal(stage5AfterMug.collectionCount, 0);

  await clickGame(198, 926);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.collectionCount === 1;
  });

  const stage5AfterLeaf = await writeSnapshot('stage5-after-leaf');
  assert.equal(stage5AfterLeaf.collectionCount, 1);
  assert.equal(stage5AfterLeaf.hintCharges, 2);

  await page.keyboard.press('m');
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.mode === 'menu';
  });

  const menuAfterStage5 = await writeSnapshot('menu-after-stage5');
  assert.equal(menuAfterStage5.collectionCount, 1);
  assert.equal(menuAfterStage5.hintCharges, 2);
  assert.equal(menuAfterStage5.totalCoins, 20);

  await page.reload({ waitUntil: 'networkidle' });
  await waitForGameReady();

  const menuAfterReload = await writeSnapshot('menu-after-reload');
  assert.equal(menuAfterReload.collectionCount, 1);
  assert.equal(menuAfterReload.hintCharges, 2);
  assert.equal(menuAfterReload.totalCoins, 20);
  assert.equal(menuAfterReload.dailyRewardClaimable, false);

  await clickGame(542, 465);
  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.stageId === 'stage-001' && payload.mode === 'playing';
  });

  await clickViewport(703, 263);
  await clickViewport(706, 401);
  await clickViewport(564, 294);
  await clickViewport(630, 315);
  await clickViewport(631, 318, 450);

  await page.waitForFunction(() => {
    const payload = JSON.parse(window.render_game_to_text());
    return payload.mode === 'result' && payload.stageId === 'stage-001';
  });

  const stage1Clear = await writeSnapshot('stage1-clear');
  assert.equal(stage1Clear.totalCoins, 30);
  assert.equal(stage1Clear.hintCharges, 2);
  assert.equal(stage1Clear.collectionCount, 1);
  assert.ok(stage1Clear.completedStageIds.includes('stage-001'));
  assert.ok(stage1Clear.unlockedStageCount >= 2);

  await fs.writeFile(
    path.join(outputDir, 'errors.json'),
    `${JSON.stringify(errors, null, 2)}\n`,
    'utf8'
  );

  if (errors.length > 0) {
    throw new Error(`Console or page errors detected: ${errors[0].message}`);
  }
} finally {
  await browser.close();
}

