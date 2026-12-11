export async function loadSelectorAvatar(
  url: string,
  fallbackUrl: string,
  createImage: () => HTMLImageElement = () => new Image(),
): Promise<HTMLImageElement | null> {
  if (!url || url === fallbackUrl) return null;

  const image = createImage();
  image.src = url;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}
