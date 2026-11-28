import sharp from 'sharp';

export interface WatermarkOptions {
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  opacity?: number; // 0.1 to 1.0
}

/**
 * Generates an SVG watermark containing ONLY the official Aureli logo symbol.
 * Strict Requirement: NO brand name text, symbol only.
 */
function createLogoOnlyWatermarkSvg(
  dimension: number,
  opacity: number = 0.85
): Buffer {
  const radius = Math.round(dimension / 2);
  const iconPadding = Math.round(dimension * 0.16);
  const iconDrawSize = dimension - (iconPadding * 2);
  const strokeOpacity = Math.min(1.0, opacity + 0.15);

  const svg = `<svg width="${dimension}" height="${dimension}" viewBox="0 0 ${dimension} ${dimension}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="aureli_sym_grad_1" x1="12" y1="36" x2="38" y2="8" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#783BFF" />
        <stop offset="100%" stop-color="#C4A3FF" />
      </linearGradient>
      <linearGradient id="aureli_sym_grad_2" x1="6" y1="42" x2="26" y2="16" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#5B21B6" />
        <stop offset="100%" stop-color="#9333EA" />
      </linearGradient>
      <filter id="sym_shadow" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#000000" flood-opacity="0.6"/>
      </filter>
    </defs>
    <!-- Circular glass-morphic backdrop ensuring high contrast across any background -->
    <circle 
      cx="${radius}" 
      cy="${radius}" 
      r="${radius - 1.5}" 
      fill="#0B0F19" 
      fill-opacity="${opacity * 0.9}" 
      stroke="#783BFF" 
      stroke-width="1.5" 
      stroke-opacity="${strokeOpacity}" 
      filter="url(#sym_shadow)"
    />
    <!-- Official Aureli Two-Petal Logo Symbol Only -->
    <g transform="translate(${iconPadding}, ${iconPadding}) scale(${iconDrawSize / 48})">
      <path d="M12 40 C 6 32, 10 20, 24 16 C 26 26, 22 36, 12 40 Z" fill="url(#aureli_sym_grad_2)" />
      <path d="M18 42 C 22 28, 30 10, 39 8 C 42 18, 34 36, 18 42 Z" fill="url(#aureli_sym_grad_1)" />
    </g>
  </svg>`;

  return Buffer.from(svg);
}

/**
 * Composites the official Aureli AI brand symbol watermark onto an image buffer.
 * In accordance with brand specifications:
 * - Symbol ONLY, no typography or text.
 * - Positioned in the bottom-right corner by default.
 * - Dynamically scaled based on target resolution.
 */
export async function applyAureliWatermark(
  imageBuffer: Buffer,
  options: WatermarkOptions = {}
): Promise<Buffer> {
  const {
    position = 'bottom-right',
    opacity = 0.85,
  } = options;

  const image = sharp(imageBuffer);
  const metadata = await image.metadata();

  const width = metadata.width || 1024;
  const height = metadata.height || 1024;

  // Proportionally scale logo based on image resolution
  // At 1024px width: symbol is ~54px diameter with ~20px margin
  // At 2048px (2K): symbol is ~90px diameter with ~32px margin
  // At 3072px/3840px (4K): symbol is ~135px diameter with ~48px margin
  const baseScale = Math.max(0.8, Math.min(2.8, width / 1200));
  const dimension = Math.round(52 * baseScale);
  const margin = Math.round(20 * baseScale);

  const watermarkSvgBuffer = createLogoOnlyWatermarkSvg(
    dimension,
    Math.max(0.2, Math.min(1.0, opacity))
  );

  let top = height - dimension - margin;
  let left = width - dimension - margin;

  if (position === 'bottom-left') {
    top = height - dimension - margin;
    left = margin;
  } else if (position === 'top-right') {
    top = margin;
    left = width - dimension - margin;
  } else if (position === 'top-left') {
    top = margin;
    left = margin;
  }

  const watermarkedBuffer = await image
    .composite([
      {
        input: watermarkSvgBuffer,
        top,
        left,
      },
    ])
    .toBuffer();

  return Buffer.from(watermarkedBuffer);
}

