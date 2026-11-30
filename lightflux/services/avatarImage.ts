import { AVATAR_IMAGE_MAX_LENGTH, isAvatarImage } from '../types/todo';

/** Longest edge of the stored photo, in pixels. Avatars never draw larger. */
export const AVATAR_IMAGE_SIZE = 256;
const MAX_INPUT_BYTES = 20 * 1024 * 1024;

export type AvatarImageError = 'not-image' | 'too-large' | 'unreadable';

export class AvatarImageFailure extends Error {
  constructor(readonly reason: AvatarImageError) {
    super(reason);
  }
}

const decode = (file: Blob): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new AvatarImageFailure('unreadable'));
    };
    image.src = url;
  });

/**
 * Center-crops a photo to a square, scales it to AVATAR_IMAGE_SIZE and
 * encodes it as JPEG (every WebView can encode JPEG; WebKit cannot encode
 * WebP). Transparent areas become white rather than black.
 */
export const processAvatarImage = async (file: Blob): Promise<string> => {
  if (!file.type.startsWith('image/')) throw new AvatarImageFailure('not-image');
  if (file.size > MAX_INPUT_BYTES) throw new AvatarImageFailure('too-large');

  const image = await decode(file);
  const side = Math.min(image.naturalWidth, image.naturalHeight);
  if (side === 0) throw new AvatarImageFailure('unreadable');
  const size = Math.min(AVATAR_IMAGE_SIZE, side);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new AvatarImageFailure('unreadable');
  context.fillStyle = 'white';
  context.fillRect(0, 0, size, size);
  context.imageSmoothingQuality = 'high';
  context.drawImage(
    image,
    (image.naturalWidth - side) / 2,
    (image.naturalHeight - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );

  for (const quality of [0.86, 0.72, 0.55]) {
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= AVATAR_IMAGE_MAX_LENGTH && isAvatarImage(dataUrl)) return dataUrl;
  }
  throw new AvatarImageFailure('too-large');
};

/** Opens the system file picker for one image; resolves null if cancelled. */
export const pickAvatarFile = (): Promise<File | null> =>
  new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp,image/gif,image/heic';
    input.style.display = 'none';
    input.addEventListener('change', () => {
      resolve(input.files?.[0] ?? null);
      input.remove();
    });
    input.addEventListener('cancel', () => {
      resolve(null);
      input.remove();
    });
    document.body.appendChild(input);
    input.click();
  });
