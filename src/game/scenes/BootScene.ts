import Phaser from 'phaser';
import { boatSprites } from '../assets/boatSprites';
import { terrainTiles } from '../assets/terrainTiles';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    const width = this.scale.width;
    const height = this.scale.height;

    const progressBox = this.add.rectangle(width / 2, height / 2, 340, 22, 0x10202b, 0.95);
    progressBox.setStrokeStyle(1, 0x2f5865, 1);

    const progressFill = this.add.rectangle(width / 2 - 166, height / 2, 0, 14, 0x6dd6dc, 1);
    progressFill.setOrigin(0, 0.5);

    const label = this.add.text(width / 2, height / 2 - 38, 'Loading terrain lab', {
      color: '#dff3ef',
      fontFamily: 'Aptos, Segoe UI Variable Display, Trebuchet MS, sans-serif',
      fontSize: '20px',
      fontStyle: '700',
    });
    label.setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      progressFill.width = 332 * value;
    });

    terrainTiles.forEach((tile) => {
      this.load.image(tile.key, tile.url);
    });

    boatSprites.forEach((sprite) => {
      this.load.image(sprite.key, sprite.url);
    });
  }

  create(): void {
    this.scene.start('terrain-lab');
  }
}
