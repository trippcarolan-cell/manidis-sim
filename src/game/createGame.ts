import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { TerrainLabScene } from './scenes/TerrainLabScene';

export function createGame(parent: string): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#07161f',
    render: {
      antialias: false,
      pixelArt: true,
      roundPixels: true,
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 1280,
      height: 900,
      min: {
        width: 900,
        height: 600,
      },
    },
    scene: [BootScene, TerrainLabScene],
  });
}
