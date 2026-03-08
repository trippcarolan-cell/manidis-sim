import boatDownLeftUrl from '../../assets/boats/boat_down_left.png';
import boatDownRightUrl from '../../assets/boats/boat_down_right.png';
import boatUpLeftUrl from '../../assets/boats/boat_up_left.png';
import boatUpRightUrl from '../../assets/boats/boat_up_right.png';

export const boatSprites = [
  { key: 'boat_down_left', url: boatDownLeftUrl },
  { key: 'boat_down_right', url: boatDownRightUrl },
  { key: 'boat_up_left', url: boatUpLeftUrl },
  { key: 'boat_up_right', url: boatUpRightUrl },
] as const;

export type BoatSpriteKey = (typeof boatSprites)[number]['key'];
