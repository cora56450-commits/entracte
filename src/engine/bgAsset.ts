/**
 * Resolve a script background id to an image URL.
 * `black` has no image (draw a plain black stage); `title` reuses the title-screen stage art.
 */
export function bgImageSrc(bg: string | null | undefined): string | null {
  if (!bg || bg === 'black') return null;
  if (bg === 'title') return './assets/title/title_stage.jpg';
  return `./assets/bg/${bg}.jpg`;
}
