import './style.css';
import { GameApp } from './game/GameApp';

const root = document.getElementById('app');

if (!(root instanceof HTMLElement)) {
  throw new Error('Missing #app root element.');
}

const rootElement = root;

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return `${error.name}: ${error.message}${error.stack ? `\n\n${error.stack}` : ''}`;
  }

  return String(error);
}

function showFatalError(message: string): void {
  console.error('[boot] fatal', message);
  window.__BOOT_ERRORS__ = [...(window.__BOOT_ERRORS__ ?? []), message];
  const panel = document.createElement('pre');
  panel.textContent = `Boot failed\n\n${message}`;
  panel.style.position = 'fixed';
  panel.style.left = '16px';
  panel.style.right = '16px';
  panel.style.top = '16px';
  panel.style.bottom = '16px';
  panel.style.margin = '0';
  panel.style.padding = '18px';
  panel.style.borderRadius = '18px';
  panel.style.background = 'rgba(28, 32, 38, 0.92)';
  panel.style.color = '#f8f4ea';
  panel.style.font = '14px/1.45 Consolas, monospace';
  panel.style.whiteSpace = 'pre-wrap';
  panel.style.overflow = 'auto';
  panel.style.zIndex = '9999';
  rootElement.appendChild(panel);
}

console.info('[boot] main.ts loaded');

window.addEventListener('error', (event) => {
  showFatalError(toErrorMessage(event.error ?? event.message));
});

window.addEventListener('unhandledrejection', (event) => {
  showFatalError(toErrorMessage(event.reason));
});

const gameApp = new GameApp(rootElement);
void gameApp.init().catch((error) => {
  console.error('[bootstrap] GameApp.init failed', error);
  showFatalError(toErrorMessage(error));
});
