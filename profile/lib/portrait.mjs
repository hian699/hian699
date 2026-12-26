import sharp from 'sharp';

/**
 * Resizes and optimizes the cropped character artwork into a crisp inline JPEG data URI
 * suitable for embedding inside an SVG <image> tag while keeping GitHub Camo payloads fast.
 */
export async function buildPortraitDataUri(imagePath, width = 320, height = 372) {
  const buf = await sharp(imagePath)
    .resize(width, height, { fit: 'cover', position: 'attention', kernel: 'lanczos3' })
    .sharpen({ sigma: 0.45 })
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();

  return {
    dataUri: `data:image/jpeg;base64,${buf.toString('base64')}`,
    bytes: buf.length,
    width,
    height
  };
}
