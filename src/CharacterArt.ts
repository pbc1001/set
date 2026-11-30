import type { Card } from '../shared/game';
import atlasUrl from './assets/character-hoods.png';

type CharacterCard = Omit<Card, 'id'>;

export const CHARACTER_NAMES = ['하치와레', '치이카와', '우사기'];
export const CHARACTER_COLORS = ['파랑', '핑크', '노랑'];
export const OUTFIT_NAMES = ['파자마', '문어옷', '기본 복장'];

const FILL_COLUMNS = [1, 2, 0];
const ATLAS_REGIONS = [
  [[73, 70, 320, 329], [455, 79, 340, 324], [851, 68, 332, 349]],
  [[63, 459, 324, 311], [449, 475, 350, 303], [851, 468, 341, 319]],
  [[70, 817, 320, 368], [456, 816, 330, 383], [856, 816, 335, 397]],
] as const;
const CARD_COLORS = [[39, 130, 202], [213, 69, 132], [207, 141, 12]] as const;
export const CHARACTER_ACCENTS = CARD_COLORS.map(channels => `rgb(${channels.join(', ')})`);
const sprites = new Map<number, HTMLCanvasElement>();

let pendingAtlas: Promise<HTMLImageElement> | undefined;
let loadedAtlas: HTMLImageElement | undefined;

export function getCharacterAtlas() { return loadedAtlas; }

export function loadCharacterAtlas() {
  if (!pendingAtlas) {
    const image = new Image();
    image.src = atlasUrl;
    pendingAtlas = image.decode().then(() => {
      loadedAtlas = image;
      return image;
    }).catch(error => {
      pendingAtlas = undefined;
      throw error;
    });
  }
  return pendingAtlas;
}

function tintHood(context: CanvasRenderingContext2D, width: number, height: number, color: number) {
  const frame = context.getImageData(0, 0, width, height);
  const pixels = frame.data;
  const target = CARD_COLORS[color];

  for (let i = 0; i < pixels.length; i += 4) {
    const red = pixels[i];
    const green = pixels[i + 1];
    const blue = pixels[i + 2];
    // Mint fabric is the only green in the atlas. Hair, cheeks and outlines keep their original colors.
    const mint = green - Math.max(red, blue);
    if (mint < 5 || green < 74 || pixels[i + 3] === 0) continue;

    const light = (Math.min(red, blue) + green) / 2;
    const strength = Math.min(.96, .1 + (255 - light) / 105);
    const blend = Math.min(1, (mint - 3) / 6);
    for (let channel = 0; channel < 3; channel++) {
      const tinted = 255 - (255 - target[channel]) * strength;
      pixels[i + channel] += (tinted - pixels[i + channel]) * blend;
    }
  }
  context.putImageData(frame, 0, 0);
}

function outlineFace(sprite: HTMLCanvasElement, color: number) {
  const radius = 5;
  const outlined = document.createElement('canvas');
  outlined.width = sprite.width + radius * 2;
  outlined.height = sprite.height + radius * 2;
  const context = outlined.getContext('2d');
  if (!context) return sprite;

  for (let step = 0; step < 8; step++) {
    const angle = step * Math.PI / 4;
    const x = radius + Math.round(radius * Math.cos(angle));
    const y = radius + Math.round(radius * Math.sin(angle));
    context.drawImage(sprite, x, y);
  }
  context.globalCompositeOperation = 'source-in';
  context.fillStyle = CHARACTER_ACCENTS[color];
  context.fillRect(0, 0, outlined.width, outlined.height);
  context.globalCompositeOperation = 'source-over';
  context.drawImage(sprite, radius, radius);
  return outlined;
}

function characterSprite(atlas: HTMLImageElement, card: CharacterCard) {
  const { color, shape, fill } = card;
  const key = shape * 9 + fill * 3 + color;
  const cached = sprites.get(key);
  if (cached) return cached;

  const [x, y, width, height] = ATLAS_REGIONS[shape][FILL_COLUMNS[fill]];
  const scale = 240 / Math.max(width, height);
  const sprite = document.createElement('canvas');
  sprite.width = Math.round(width * scale);
  sprite.height = Math.round(height * scale);
  const context = sprite.getContext('2d', { willReadFrequently: fill !== 2 });
  if (!context) return sprite;
  context.drawImage(atlas, x, y, width, height, 0, 0, sprite.width, sprite.height);
  if (fill === 2) {
    const outlined = outlineFace(sprite, color);
    sprites.set(key, outlined);
    return outlined;
  }
  tintHood(context, sprite.width, sprite.height, color);
  sprites.set(key, sprite);
  return sprite;
}

export function drawCharacter(context: CanvasRenderingContext2D, card: CharacterCard, y: number, atlas: HTMLImageElement) {
  const sprite = characterSprite(atlas, card);
  const maxWidth = [58, 45, 39][card.count];
  const maxHeight = [63, 39, 27][card.count];
  const scale = Math.min(maxWidth / sprite.width, maxHeight / sprite.height);
  const width = sprite.width * scale;
  const height = sprite.height * scale;
  context.drawImage(sprite, 36 - width / 2, y - height / 2, width, height);
}
