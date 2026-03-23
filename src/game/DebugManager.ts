import { Container, Graphics, Text, TextStyle } from 'pixi.js';

export class DebugManager {
  private readonly panel = new Graphics();
  private readonly stateText: Text;
  private readonly logText: Text;
  private visible = true;
  private readonly logs: string[] = [];

  constructor(private readonly root: Container) {
    this.stateText = new Text('', new TextStyle({
      fontFamily: 'Courier New',
      fontSize: 18,
      fill: 0xf8f3e7,
      lineHeight: 22,
      wordWrap: true,
      wordWrapWidth: 320
    }));
    this.logText = new Text('', new TextStyle({
      fontFamily: 'Courier New',
      fontSize: 16,
      fill: 0xffe9bd,
      lineHeight: 20,
      wordWrap: true,
      wordWrapWidth: 320
    }));

    this.stateText.position.set(20, 20);
    this.logText.position.set(20, 190);
    this.root.addChild(this.panel, this.stateText, this.logText);
    this.redrawPanel();
  }

  toggle(): void {
    this.visible = !this.visible;
    this.root.visible = this.visible;
  }

  isVisible(): boolean {
    return this.visible;
  }

  log(message: string): void {
    const time = new Date().toLocaleTimeString('en-US', {
      hour12: false,
      minute: '2-digit',
      second: '2-digit'
    });

    this.logs.unshift(`${time} ${message}`);
    this.logs.splice(8);
    this.logText.text = this.logs.join('\n');
  }

  update(snapshot: string): void {
    this.stateText.text = snapshot;
  }

  private redrawPanel(): void {
    this.panel.clear();
    this.panel.beginFill(0x17212b, 0.76);
    this.panel.drawRoundedRect(12, 12, 340, 360, 20);
    this.panel.endFill();
  }
}
