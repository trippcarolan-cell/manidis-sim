import Phaser from 'phaser';
import { type BoatSpriteKey } from '../assets/boatSprites';
import {
  getTerrainDefinition,
  NORMALIZED_TILE_PIXEL_HEIGHT,
  NORMALIZED_TILE_PIXEL_WIDTH,
} from '../assets/terrainCatalog';
import { drawIsoGuide, isoToScreen } from '../iso';
import {
  firstPondMapGlobalSpacingX,
  firstPondMapGlobalSpacingY,
  firstPondMapLabelsMapOnlyOnly,
  firstPondMapShowCellLabels,
  firstPondMapShowTileKeys,
} from '../maps/firstPondMapAdjustments';
import {
  firstPondMapDescription,
  firstPondMapHeight,
  firstPondMapMissingRequirements,
  firstPondMapName,
  firstPondMapPlacements,
  firstPondMapTileCount,
  firstPondMapUniqueTileCount,
  firstPondMapValidationIssues,
  firstPondMapWidth,
} from '../maps/firstPondMap';
import { subscribeToSelectedTile } from '../terrainSelection';

type RenderedMapTile = {
  key: string;
  category: 'grass' | 'water' | 'coast';
  tileX: number;
  tileY: number;
  screenX: number;
  screenY: number;
  normalizedPixelWidth: number;
};

type BoatFacing = 'left' | 'right' | 'up' | 'down';

type BoatMove = {
  deltaX: number;
  deltaY: number;
  facing: BoatFacing;
};

function formatCoastTag(tag: string | undefined): string {
  return tag ? tag.replace(/-/g, ' ') : 'n/a';
}

function isMapOnlyMode(): boolean {
  return new URLSearchParams(window.location.search).get('mapOnly') === '1';
}

function isLabMode(): boolean {
  return new URLSearchParams(window.location.search).get('view') === 'lab';
}

export class TerrainLabScene extends Phaser.Scene {
  private readonly stageOrigin = { x: 520, y: 170 };
  private readonly gridSpacingX = firstPondMapGlobalSpacingX;
  private readonly gridSpacingY = firstPondMapGlobalSpacingY;
  private readonly tileOverdrawWidth = 6;
  private readonly mapOnlyMode = isMapOnlyMode();
  private readonly labMode = isLabMode();
  private readonly showTileUnderlay = this.mapOnlyMode || this.labMode;
  private guide?: Phaser.GameObjects.Graphics;
  private selectionOverlay?: Phaser.GameObjects.Graphics;
  private hud?: Phaser.GameObjects.Text;
  private selectionInfo?: Phaser.GameObjects.Text;
  private dragAnchor?: Phaser.Math.Vector2;
  private unsubscribeSelection?: () => void;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private renderedTiles: RenderedMapTile[] = [];
  private tilesByCoordinate = new Map<string, RenderedMapTile>();
  private sailableCoordinates = new Set<string>();
  private boat?: Phaser.GameObjects.Image;
  private boatTile?: RenderedMapTile;
  private boatMoving = false;
  private boatFacing: BoatFacing = 'right';
  private readonly boatOriginY = 0.95;

  constructor() {
    super('terrain-lab');
  }

  create(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) {
      throw new Error('Keyboard input is required for the terrain lab scene.');
    }

    this.renderedTiles = firstPondMapPlacements
      .map((placement) => {
        const definition = getTerrainDefinition(placement.key);
        const screen = isoToScreen(
          placement.tileX,
          placement.tileY,
          this.stageOrigin.x,
          this.stageOrigin.y,
          this.gridSpacingX,
          this.gridSpacingY,
        );
        return {
          key: placement.key,
          category: definition.category,
          tileX: placement.tileX,
          tileY: placement.tileY,
          screenX: Math.round(screen.x + placement.offsetX),
          screenY: Math.round(screen.y + placement.offsetY),
          normalizedPixelWidth: definition.normalizedPixelWidth,
        };
      })
      .sort((a, b) => a.screenY - b.screenY || a.screenX - b.screenX);

    this.tilesByCoordinate = new Map(
      this.renderedTiles.map((tile) => [this.getCoordinateKey(tile.tileX, tile.tileY), tile]),
    );
    this.sailableCoordinates = new Set(
      this.renderedTiles
        .filter((tile) => this.isSailableTile(tile))
        .map((tile) => this.getCoordinateKey(tile.tileX, tile.tileY)),
    );

    const horizontalPadding = Math.max(this.gridSpacingX, NORMALIZED_TILE_PIXEL_WIDTH);
    const minX = Math.min(...this.renderedTiles.map((tile) => tile.screenX - horizontalPadding));
    const maxX = Math.max(...this.renderedTiles.map((tile) => tile.screenX + horizontalPadding));
    const minY = Math.min(...this.renderedTiles.map((tile) => tile.screenY - NORMALIZED_TILE_PIXEL_HEIGHT));
    const maxY = Math.max(...this.renderedTiles.map((tile) => tile.screenY + 180));
    const bounds = new Phaser.Geom.Rectangle(minX - 220, minY - 160, maxX - minX + 440, maxY - minY + 320);
    const mapCenter = new Phaser.Math.Vector2((minX + maxX) / 2, (minY + maxY) / 2);
    const issueSummary =
      firstPondMapValidationIssues.length === 0
        ? 'Rule check: clean'
        : `Rule check: ${firstPondMapValidationIssues.length} issue${firstPondMapValidationIssues.length === 1 ? '' : 's'}`;
    const missingSummary =
      firstPondMapMissingRequirements.map((requirement) => requirement.description).join(' ') ||
      'No missing canonical tile requirements.';

    this.cameras.main.setBounds(bounds.x, bounds.y, bounds.width, bounds.height);
    this.cameras.main.centerOn(mapCenter.x, mapCenter.y + 40);
    this.cameras.main.setZoom(1);
    this.cameras.main.setBackgroundColor('#061017');

    this.add.rectangle(bounds.x, bounds.y, bounds.width, bounds.height, 0x061017).setOrigin(0).setDepth(-100);

    if (!this.mapOnlyMode && this.labMode) {
      this.guide = this.add.graphics();
      drawIsoGuide(
        this.guide,
        firstPondMapWidth,
        firstPondMapHeight,
        this.stageOrigin.x,
        this.stageOrigin.y,
        this.gridSpacingX,
        this.gridSpacingY,
      );

      this.add
        .text(mapCenter.x, minY - 74, firstPondMapName, {
          color: '#dff3ef',
          fontFamily: 'Aptos, Segoe UI Variable Display, Trebuchet MS, sans-serif',
          fontSize: '28px',
          fontStyle: '700',
          align: 'center',
          stroke: '#08131b',
          strokeThickness: 4,
        })
        .setOrigin(0.5);

      this.add
        .text(mapCenter.x, minY - 34, firstPondMapDescription, {
          color: '#98b4b0',
          fontFamily: 'Aptos, Segoe UI Variable Display, Trebuchet MS, sans-serif',
          fontSize: '16px',
          align: 'center',
          wordWrap: { width: 620 },
        })
        .setOrigin(0.5, 0);
    }

    const tileUnderlay = this.showTileUnderlay ? this.add.graphics().setDepth(120) : undefined;

    for (const tile of this.renderedTiles) {
      tileUnderlay?.fillStyle(this.getTileUnderlayColor(tile), 1);
      tileUnderlay?.fillPoints(this.getDiamond(tile.screenX, tile.screenY, 4, 2), true);

      const tileRenderX = Math.round(tile.screenX);
      const tileRenderY = Math.round(tile.screenY + this.gridSpacingY / 2);
      const sprite = this.add.image(tileRenderX, tileRenderY, tile.key).setOrigin(0.5, 1).setDepth(tile.screenY + 200);
      const sourceImage = this.textures.get(tile.key).getSourceImage() as { width: number };
      const tileScale = (tile.normalizedPixelWidth + this.tileOverdrawWidth) / sourceImage.width;
      sprite.setScale(tileScale);
    }

    if (this.shouldRenderAdjustmentLabels()) {
      this.renderAdjustmentLabels();
    }

    this.createBoat();

    if (!this.mapOnlyMode && this.labMode) {
      this.selectionOverlay = this.add.graphics();
      this.selectionOverlay.setDepth(2000);

      this.hud = this.add.text(
        24,
        24,
        `${firstPondMapName}\n${firstPondMapWidth} x ${firstPondMapHeight} layout\n${firstPondMapTileCount} map cells\n${firstPondMapUniqueTileCount} terrain sprites in use\nArrow keys move boat | WASD pans camera\n${issueSummary}\n${missingSummary}`,
        {
          color: '#dff3ef',
          fontFamily: 'Aptos, Segoe UI Variable Display, Trebuchet MS, sans-serif',
          fontSize: '15px',
          lineSpacing: 6,
          backgroundColor: 'rgba(8, 19, 26, 0.84)',
          padding: { x: 14, y: 12 },
          wordWrap: { width: 360 },
        },
      );
      this.hud.setScrollFactor(0).setDepth(3000);

      this.selectionInfo = this.add.text(24, 218, '', {
        color: '#dff3ef',
        fontFamily: 'Aptos, Segoe UI Variable Display, Trebuchet MS, sans-serif',
        fontSize: '15px',
        lineSpacing: 6,
        backgroundColor: 'rgba(8, 19, 26, 0.84)',
        padding: { x: 14, y: 12 },
        wordWrap: { width: 320 },
      });
      this.selectionInfo.setScrollFactor(0).setDepth(3000);
    }

    this.cursors = keyboard.createCursorKeys();
    this.keys = keyboard.addKeys('W,A,S,D') as Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
    keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.W,
      Phaser.Input.Keyboard.KeyCodes.A,
      Phaser.Input.Keyboard.KeyCodes.S,
      Phaser.Input.Keyboard.KeyCodes.D,
    ]);

    this.input.mouse?.disableContextMenu();
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.dragAnchor = new Phaser.Math.Vector2(pointer.x, pointer.y);
    });
    this.input.on('pointerup', () => {
      this.dragAnchor = undefined;
    });
    this.input.on('pointerupoutside', () => {
      this.dragAnchor = undefined;
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown || !this.dragAnchor) {
        return;
      }

      const deltaX = pointer.x - this.dragAnchor.x;
      const deltaY = pointer.y - this.dragAnchor.y;
      this.cameras.main.scrollX -= deltaX / this.cameras.main.zoom;
      this.cameras.main.scrollY -= deltaY / this.cameras.main.zoom;
      this.dragAnchor.set(pointer.x, pointer.y);
    });
    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _objects: unknown, _deltaX: number, deltaY: number) => {
      const nextZoom = Phaser.Math.Clamp(this.cameras.main.zoom - deltaY * 0.001, 0.6, 1.8);
      this.cameras.main.setZoom(nextZoom);
    });

    if (!this.mapOnlyMode && this.labMode) {
      this.unsubscribeSelection = subscribeToSelectedTile((tile) => {
        this.refreshSelectionOverlay(tile.label, tile.key);
      });
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribeSelection?.();
      this.unsubscribeSelection = undefined;
    });
  }

  update(_time: number, delta: number): void {
    const step = (420 * delta) / 1000 / this.cameras.main.zoom;

    if (this.keys.A.isDown) {
      this.cameras.main.scrollX -= step;
    }
    if (this.keys.D.isDown) {
      this.cameras.main.scrollX += step;
    }
    if (this.keys.W.isDown) {
      this.cameras.main.scrollY -= step;
    }
    if (this.keys.S.isDown) {
      this.cameras.main.scrollY += step;
    }

    this.handleBoatMovementInput();
  }

  private shouldRenderAdjustmentLabels(): boolean {
    if (!firstPondMapShowCellLabels && !firstPondMapShowTileKeys) {
      return false;
    }

    return !firstPondMapLabelsMapOnlyOnly || this.mapOnlyMode;
  }

  private renderAdjustmentLabels(): void {
    for (const tile of this.renderedTiles) {
      const lines: string[] = [];

      if (firstPondMapShowCellLabels) {
        lines.push(`${tile.tileX},${tile.tileY}`);
      }

      if (firstPondMapShowTileKeys) {
        lines.push(tile.key);
      }

      this.add
        .text(tile.screenX, tile.screenY - this.gridSpacingY * 0.18, lines.join('\n'), {
          color: '#f6fffb',
          fontFamily: 'Consolas, Courier New, monospace',
          fontSize: '12px',
          align: 'center',
          stroke: '#061017',
          strokeThickness: 3,
          lineSpacing: 2,
        })
        .setOrigin(0.5)
        .setDepth(tile.screenY + 600);
    }
  }

  private refreshSelectionOverlay(label: string, key: string): void {
    if (!this.selectionOverlay || !this.selectionInfo) {
      return;
    }

    const definition = getTerrainDefinition(key);
    const matches = this.renderedTiles.filter((tile) => tile.key === key);

    this.selectionOverlay.clear();
    this.selectionOverlay.fillStyle(0xffcf72, 0.14);
    this.selectionOverlay.lineStyle(3, 0xffcf72, 0.95);

    for (const match of matches) {
      const diamond = this.getDiamond(match.screenX, match.screenY);
      this.selectionOverlay.fillPoints(diamond, true);
      this.selectionOverlay.strokePoints(diamond, true);
    }

    const countLabel = matches.length === 1 ? '1 placement' : `${matches.length} placements`;
    this.selectionInfo.setText(
      `Selected tile\n${label}\n\nCategory\n${definition.category}\n\nCoast tag\n${formatCoastTag(definition.coastTag)}\n\nHighlighted in map\n${countLabel}`,
    );
  }

  private createBoat(): void {
    const startingTile = this.getStartingBoatTile();
    if (!startingTile) {
      return;
    }

    const position = this.getBoatPosition(startingTile);
    this.boatTile = startingTile;
    this.boat = this.add.image(position.x, position.y, 'boat_down_right').setOrigin(0.5, this.boatOriginY);
    this.applyBoatFacing();
    this.syncBoatDepth();
    this.emitLandingPulse(startingTile);
  }

  private getStartingBoatTile(): RenderedMapTile | undefined {
    const centerX = (firstPondMapWidth - 1) / 2;
    const centerY = (firstPondMapHeight - 1) / 2;

    return this.renderedTiles
      .filter((tile) => this.sailableCoordinates.has(this.getCoordinateKey(tile.tileX, tile.tileY)))
      .sort((a, b) => {
        const aDistance = Math.abs(a.tileX - centerX) + Math.abs(a.tileY - centerY);
        const bDistance = Math.abs(b.tileX - centerX) + Math.abs(b.tileY - centerY);

        if (aDistance !== bDistance) {
          return aDistance - bDistance;
        }

        return a.tileY - b.tileY || a.tileX - b.tileX;
      })[0];
  }

  private handleBoatMovementInput(): void {
    if (this.boatMoving || !this.boatTile || !this.boat) {
      return;
    }

    let move: BoatMove | undefined;

    if (Phaser.Input.Keyboard.JustDown(this.cursors.left)) {
      move = { deltaX: -1, deltaY: 0, facing: 'left' };
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.right)) {
      move = { deltaX: 1, deltaY: 0, facing: 'right' };
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.up)) {
      move = { deltaX: 0, deltaY: -1, facing: 'up' };
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.down)) {
      move = { deltaX: 0, deltaY: 1, facing: 'down' };
    }

    if (!move) {
      return;
    }

    const nextCoordinate = this.getCoordinateKey(this.boatTile.tileX + move.deltaX, this.boatTile.tileY + move.deltaY);
    if (!this.sailableCoordinates.has(nextCoordinate)) {
      return;
    }

    const nextTile = this.tilesByCoordinate.get(nextCoordinate);
    if (!nextTile) {
      return;
    }

    this.moveBoatTo(nextTile, move.facing);
  }

  private moveBoatTo(nextTile: RenderedMapTile, facing: BoatFacing): void {
    if (!this.boat) {
      return;
    }

    this.boatMoving = true;
    this.boatFacing = facing;
    this.applyBoatFacing();

    const position = this.getBoatPosition(nextTile);

    this.tweens.add({
      targets: this.boat,
      x: position.x,
      y: position.y,
      duration: 220,
      ease: 'Cubic.Out',
      onUpdate: () => {
        this.syncBoatDepth();
      },
      onComplete: () => {
        this.boatTile = nextTile;
        this.syncBoatDepth();
        this.emitLandingPulse(nextTile);
        this.playBoatBounce(() => {
          this.boatMoving = false;
        });
      },
    });
  }

  private playBoatBounce(onComplete: () => void): void {
    if (!this.boat) {
      onComplete();
      return;
    }

    const restingY = this.boat.y;
    this.tweens.add({
      targets: this.boat,
      y: restingY - 8,
      duration: 90,
      ease: 'Sine.Out',
      yoyo: true,
      onUpdate: () => {
        this.syncBoatDepth();
      },
      onComplete: () => {
        this.syncBoatDepth();
        onComplete();
      },
    });
  }

  private emitLandingPulse(tile: RenderedMapTile): void {
    const center = this.getLandingPulseCenter(tile);
    const pulse = this.add
      .polygon(
        center.x,
        center.y,
        [
          0,
          -this.gridSpacingY * 0.46,
          this.gridSpacingX * 0.48,
          0,
          0,
          this.gridSpacingY * 0.46,
          -this.gridSpacingX * 0.48,
          0,
        ],
        0x7de4ff,
        0.3,
      )
      .setDepth(center.y + 320)
      .setScale(0.82)
      .setStrokeStyle(2, 0xe8ffff, 0.9);

    this.tweens.add({
      targets: pulse,
      scaleX: 1.08,
      scaleY: 1.08,
      alpha: 0,
      duration: 240,
      ease: 'Cubic.Out',
      onComplete: () => {
        pulse.destroy();
      },
    });
  }

  private getLandingPulseCenter(tile: RenderedMapTile): Phaser.Math.Vector2 {
    if (this.boat && this.boatTile === tile) {
      const boatBottomY = this.boat.y + this.boat.displayHeight * (1 - this.boat.originY);
      return new Phaser.Math.Vector2(this.boat.x, boatBottomY - this.gridSpacingY * 0.14);
    }

    return this.getTileSurfaceCenter(tile);
  }

  private getTileSurfaceCenter(tile: RenderedMapTile): Phaser.Math.Vector2 {
    return new Phaser.Math.Vector2(tile.screenX, tile.screenY);
  }

  private getBoatPosition(tile: RenderedMapTile): Phaser.Math.Vector2 {
    const center = this.getLandingPulseCenter(tile);
    return new Phaser.Math.Vector2(center.x, center.y - this.gridSpacingY * 0.34);
  }

  private applyBoatFacing(): void {
    if (!this.boat) {
      return;
    }

    const visual = this.getBoatVisual(this.boatFacing);
    this.boat.setTexture(visual.texture);
    this.boat.setAngle(0);
    this.boat.resetFlip();
    this.syncBoatScale();
  }

  private getBoatVisual(facing: BoatFacing): { texture: BoatSpriteKey } {
    switch (facing) {
      case 'left':
        return { texture: 'boat_up_left' };
      case 'up':
        return { texture: 'boat_up_right' };
      case 'down':
        return { texture: 'boat_down_left' };
      case 'right':
      default:
        return { texture: 'boat_down_right' };
    }
  }

  private syncBoatScale(): void {
    if (!this.boat) {
      return;
    }

    const sourceImage = this.textures.get(this.boat.texture.key).getSourceImage() as { width: number };
    this.boat.setScale((this.gridSpacingX * 0.58) / sourceImage.width);
  }

  private syncBoatDepth(): void {
    if (!this.boat) {
      return;
    }

    const bottomY = this.boat.y + this.boat.displayHeight * (1 - this.boat.originY);
    this.boat.setDepth(bottomY + 500);
  }
  private isSailableTile(tile: RenderedMapTile): boolean {
    return (
      tile.category === 'water' &&
      tile.tileX > 1 &&
      tile.tileY > 1 &&
      tile.tileX < firstPondMapWidth - 2 &&
      tile.tileY < firstPondMapHeight - 2
    );
  }

  private getCoordinateKey(tileX: number, tileY: number): string {
    return `${tileX},${tileY}`;
  }

  private getTileUnderlayColor(tile: RenderedMapTile): number {
    switch (tile.category) {
      case 'water':
        return 0x8fecee;
      case 'coast':
      case 'grass':
      default:
        return 0xa4e24a;
    }
  }

  private getDiamond(centerX: number, centerY: number, expandX = 0, expandY = 0): Phaser.Math.Vector2[] {
    return [
      new Phaser.Math.Vector2(centerX, centerY - this.gridSpacingY / 2 - expandY),
      new Phaser.Math.Vector2(centerX + this.gridSpacingX / 2 + expandX, centerY),
      new Phaser.Math.Vector2(centerX, centerY + this.gridSpacingY / 2 + expandY),
      new Phaser.Math.Vector2(centerX - this.gridSpacingX / 2 - expandX, centerY),
    ];
  }
}















