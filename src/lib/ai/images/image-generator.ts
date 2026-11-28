import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { applyAureliWatermark } from './watermark';

export type ImageResolutionLevel = 'HD' | 'FHD' | '2K' | '4K';
export type ImageAspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '21:9';
export type ImageStylePreset =
  | 'natural'
  | 'photorealistic'
  | 'cinematic'
  | '3d-render'
  | 'anime'
  | 'digital-art'
  | 'product-photography'
  | 'architecture'
  | 'cyberpunk'
  | 'watercolor'
  | 'minimalist'
  | 'none'
  | 'auto';

export interface ImageGenerationOptions {
  prompt: string;
  negativePrompt?: string;
  style?: ImageStylePreset;
  aspectRatio?: ImageAspectRatio;
  resolution?: ImageResolutionLevel;
  seed?: number;
  engine?: 'auto' | 'gemini' | 'imagen' | 'dall-e-3' | 'flux';
  userId?: string;
  watermark?: {
    enabled?: boolean;
    position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
    opacity?: number;
  };
}

export interface GeneratedImageResult {
  id: string;
  url: string; // Default watermarked URL
  cleanUrl: string; // Clean unbranded URL
  pngUrl: string; // Lossless PNG version
  cleanPngUrl: string; // Clean Lossless PNG version
  prompt: string;
  enhancedPrompt: string;
  negativePrompt?: string;
  style: string;
  aspectRatio: string;
  resolutionLabel: string;
  width: number;
  height: number;
  createdAt: string;
  engine: string;
  fileSizeBytes: number;
}

const STYLE_PROMPT_ENHANCERS: Record<string, string> = {
  natural: '',
  none: '',
  auto: '',
  photorealistic: 'photorealistic, high detail, sharp focus, natural lighting',
  cinematic: 'cinematic lighting, film still, atmospheric depth, high resolution',
  '3d-render': '3D render, smooth raytracing, clean Octane lighting',
  anime: 'anime art style, vibrant aesthetic, detailed key visual',
  'digital-art': 'digital art, detailed illustration, trending on ArtStation',
  'product-photography': 'commercial product photography, clean backdrop, studio lighting',
  architecture: 'architectural photography, interior and exterior design, clean perspective',
  cyberpunk: 'cyberpunk style, neon lights, futuristic atmosphere',
  watercolor: 'watercolor painting, delicate pigment wash, paper texture',
  minimalist: 'minimalist composition, clean geometric balance',
};

// Target dimensions for different Aspect Ratio + Resolution combinations
const RESOLUTION_TARGETS: Record<ImageResolutionLevel, Record<ImageAspectRatio, { width: number; height: number; label: string }>> = {
  HD: {
    '1:1': { width: 1024, height: 1024, label: 'Standard HD (1024 × 1024)' },
    '16:9': { width: 1280, height: 720, label: 'Standard HD (1280 × 720)' },
    '9:16': { width: 720, height: 1280, label: 'Standard HD (720 × 1280)' },
    '4:3': { width: 1024, height: 768, label: 'Standard HD (1024 × 768)' },
    '21:9': { width: 1344, height: 576, label: 'Standard HD (1344 × 576)' },
  },
  FHD: {
    '1:1': { width: 1440, height: 1440, label: 'Full HD (1440 × 1440)' },
    '16:9': { width: 1920, height: 1080, label: 'Full HD 1080p (1920 × 1080)' },
    '9:16': { width: 1080, height: 1920, label: 'Full HD 1080p (1080 × 1920)' },
    '4:3': { width: 1440, height: 1080, label: 'Full HD (1440 × 1080)' },
    '21:9': { width: 2016, height: 864, label: 'Full HD (2016 × 864)' },
  },
  '2K': {
    '1:1': { width: 2048, height: 2048, label: '2K QHD (2048 × 2048)' },
    '16:9': { width: 2560, height: 1440, label: '2K QHD (2560 × 1440)' },
    '9:16': { width: 1440, height: 2560, label: '2K QHD (1440 × 2560)' },
    '4:3': { width: 2048, height: 1536, label: '2K QHD (2048 × 1536)' },
    '21:9': { width: 2560, height: 1080, label: '2K Ultrawide (2560 × 1080)' },
  },
  '4K': {
    '1:1': { width: 3072, height: 3072, label: '4K Ultra HD (3072 × 3072)' },
    '16:9': { width: 3840, height: 2160, label: '4K Ultra HD (3840 × 2160)' },
    '9:16': { width: 2160, height: 3840, label: '4K Ultra HD (2160 × 3840)' },
    '4:3': { width: 2880, height: 2160, label: '4K Ultra HD (2880 × 2160)' },
    '21:9': { width: 3840, height: 1644, label: '4K Ultrawide (3840 × 1644)' },
  },
};

/**
 * High-performance, production-ready AI image generator with 4K upscaling & post-process watermarking
 */
export async function generateAIImage(options: ImageGenerationOptions): Promise<GeneratedImageResult> {
  const {
    prompt,
    negativePrompt = 'blurry, low quality, distorted, bad anatomy, deformed, watermark text, cropped, artifact',
    style = 'auto',
    aspectRatio = '1:1',
    resolution = 'HD',
    seed = Math.floor(Math.random() * 99999999),
    engine = 'auto',
    userId,
    watermark = { enabled: true, position: 'bottom-right', opacity: 0.85 },
  } = options;

  // Determine target dimensions
  const targetConfig = RESOLUTION_TARGETS[resolution]?.[aspectRatio] || RESOLUTION_TARGETS.HD['1:1'];
  const targetWidth = targetConfig.width;
  const targetHeight = targetConfig.height;

  // Preserve exact user prompt fidelity and only apply subtle modifiers when requested
  const trimmedPrompt = prompt.trim();
  const styleEnhancer = STYLE_PROMPT_ENHANCERS[style] || '';
  const enhancedPrompt = styleEnhancer ? `${trimmedPrompt}, ${styleEnhancer}` : trimmedPrompt;

  const imageId = `img_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'generated');
  await fs.mkdir(uploadsDir, { recursive: true });

  // 2. Real AI Image Provider Abstraction (Cloudflare Workers AI Primary, Configurable Fallback)
  const configuredProvider = (process.env.IMAGE_PROVIDER || 'auto').toLowerCase().trim();
  const cfAccountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const cfApiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
  const cfModel = process.env.IMAGE_MODEL?.trim() || '@cf/black-forest-labs/flux-1-schnell';

  let rawBuffer: Buffer | null = null;
  let usedEngine = '';

  const generateWithCloudflare = async (): Promise<Buffer> => {
    if (!cfAccountId || !cfApiToken) {
      throw new Error(
        'Cloudflare Workers AI credentials are not configured. Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN in your server .env file.'
      );
    }

    const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(cfAccountId)}/ai/run/${cfModel}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35000);

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${cfApiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: enhancedPrompt,
          num_steps: 4,
        }),
      });

      if (res.status === 401 || res.status === 403) {
        throw new Error('Cloudflare Workers AI authentication failed (HTTP ' + res.status + '). Verify CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.');
      }
      if (res.status === 429) {
        throw new Error('Cloudflare Workers AI free daily quota or rate limit exceeded (HTTP 429). Please try again later.');
      }
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new Error(`Cloudflare Workers AI error (HTTP ${res.status}): ${errText.slice(0, 180) || 'Image generation failed.'}`);
      }

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = await res.json();
        const b64 = json?.result?.image;
        if (!b64 || typeof b64 !== 'string') {
          throw new Error('Cloudflare Workers AI returned an empty or invalid JSON image payload.');
        }
        return Buffer.from(b64, 'base64');
      }

      const arrayBuf = await res.arrayBuffer();
      if (!arrayBuf || arrayBuf.byteLength < 512) {
        throw new Error('Cloudflare Workers AI returned an empty binary image.');
      }
      return Buffer.from(arrayBuf);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Cloudflare Workers AI image generation timed out after 35 seconds.');
      }
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  };

  const generateWithPollinations = async (): Promise<Buffer> => {
    const genW = Math.min(targetWidth, 1280);
    const genH = Math.min(targetHeight, 1280);
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(enhancedPrompt)}?width=${genW}&height=${genH}&seed=${seed}&nologo=true&model=flux`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 35000);

    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Aureli-Nexus/2.0' },
      });
      if (res.status === 429) {
        throw new Error('Image generation rate limit reached (HTTP 429). Please wait a moment and retry.');
      }
      if (!res.ok) {
        throw new Error(`Image provider returned HTTP ${res.status}.`);
      }
      const cType = res.headers.get('content-type') || '';
      if (!cType.startsWith('image/')) {
        throw new Error('Image provider did not return a valid image binary.');
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.byteLength < 1024) {
        throw new Error('Image provider returned an incomplete image buffer.');
      }
      return buf;
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Image generation request timed out.');
      }
      throw err;
    } finally {
      clearTimeout(timeout);
    }
  };

  if (configuredProvider === 'cloudflare') {
    rawBuffer = await generateWithCloudflare();
    usedEngine = `Cloudflare Workers AI (${cfModel})`;
  } else if (configuredProvider === 'pollinations') {
    rawBuffer = await generateWithPollinations();
    usedEngine = 'Pollinations Flux Diffusion';
  } else {
    // Auto mode: prefer Cloudflare Workers AI when credentials are configured, otherwise use Pollinations Flux
    if (cfAccountId && cfApiToken) {
      rawBuffer = await generateWithCloudflare();
      usedEngine = `Cloudflare Workers AI (${cfModel})`;
    } else {
      rawBuffer = await generateWithPollinations();
      usedEngine = 'Pollinations Flux Diffusion';
    }
  }

  // 3. Genuine High-Precision Upscaling Pipeline (Sharp Lanczos3 + Unsharp Mask)
  let cleanPipeline = sharp(rawBuffer);
  const metadata = await cleanPipeline.metadata();
  const currentW = metadata.width || targetWidth;
  const currentH = metadata.height || targetHeight;

  if (currentW !== targetWidth || currentH !== targetHeight) {
    cleanPipeline = cleanPipeline
      .resize(targetWidth, targetHeight, {
        kernel: sharp.kernel.lanczos3,
        fit: 'cover',
        position: 'center',
      })
      // Subtle edge sharpening unsharp mask to ensure crystal clear details
      .sharpen({
        sigma: 1.1,
        m1: 1.0,
        m2: 0.5,
      });
  }

  // Generate clean master buffer (JPEG 96 quality)
  const cleanJpegBuffer = await cleanPipeline
    .jpeg({ quality: 96, mozjpeg: true })
    .toBuffer();

  // Generate clean PNG buffer (lossless)
  const cleanPngBuffer = await sharp(cleanJpegBuffer)
    .png({ compressionLevel: 8 })
    .toBuffer();

  // 4. Official Aureli Brand Watermark Post-Processing
  let watermarkedJpegBuffer: Buffer = cleanJpegBuffer;
  let watermarkedPngBuffer: Buffer = cleanPngBuffer;

  if (watermark.enabled !== false) {
    const wmJpg = await applyAureliWatermark(cleanJpegBuffer, {
      position: watermark.position || 'bottom-right',
      opacity: watermark.opacity || 0.85,
    });
    watermarkedJpegBuffer = Buffer.from(wmJpg);

    const wmPng = await applyAureliWatermark(cleanPngBuffer, {
      position: watermark.position || 'bottom-right',
      opacity: watermark.opacity || 0.85,
    });
    watermarkedPngBuffer = Buffer.from(wmPng);
  }

  // 5. Persist all files to public/uploads/generated
  const watermarkedJpgName = `${imageId}.jpg`;
  const cleanJpgName = `${imageId}_clean.jpg`;
  const watermarkedPngName = `${imageId}.png`;
  const cleanPngName = `${imageId}_clean.png`;

  await Promise.all([
    fs.writeFile(path.join(uploadsDir, watermarkedJpgName), watermarkedJpegBuffer),
    fs.writeFile(path.join(uploadsDir, cleanJpgName), cleanJpegBuffer),
    fs.writeFile(path.join(uploadsDir, watermarkedPngName), watermarkedPngBuffer),
    fs.writeFile(path.join(uploadsDir, cleanPngName), cleanPngBuffer),
  ]);

  return {
    id: imageId,
    url: `/uploads/generated/${watermarkedJpgName}`,
    cleanUrl: `/uploads/generated/${cleanJpgName}`,
    pngUrl: `/uploads/generated/${watermarkedPngName}`,
    cleanPngUrl: `/uploads/generated/${cleanPngName}`,
    prompt: prompt.trim(),
    enhancedPrompt,
    negativePrompt,
    style,
    aspectRatio,
    resolutionLabel: targetConfig.label,
    width: targetWidth,
    height: targetHeight,
    createdAt: new Date().toISOString(),
    engine: usedEngine,
    fileSizeBytes: watermarkedJpegBuffer.length,
  };
}
