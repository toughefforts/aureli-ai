const fs = require('fs');
const path = require('path');

// Load .env.local
const envPath = path.join(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const idx = line.indexOf('=');
    if (idx > 0) {
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

async function testAllPrompts() {
  console.log('=== TESTING AURELI AI GEMINI & MULTIMODAL IMAGE GENERATION ===\n');

  const testPrompts = [
    {
      name: 'Test 1: Futuristic City at Night',
      prompt: 'Generate a photorealistic futuristic city at night.',
      style: 'photorealistic',
      aspectRatio: '16:9',
      resolution: '4K',
    },
    {
      name: 'Test 2: Cinematic Mountain Landscape',
      prompt: 'Create a cinematic mountain landscape in golden-hour lighting.',
      style: 'cinematic',
      aspectRatio: '16:9',
      resolution: '4K',
    },
    {
      name: 'Test 3: Luxury Watch Advertisement',
      prompt: 'Generate a professional luxury watch product advertisement.',
      style: 'product-photography',
      aspectRatio: '1:1',
      resolution: '4K',
    },
    {
      name: 'Test 4: Realistic Portrait with Natural Lighting',
      prompt: 'Create a realistic portrait with natural lighting.',
      style: 'photorealistic',
      aspectRatio: '9:16',
      resolution: '4K',
    },
    {
      name: 'Test 5: Modern Architectural House Design',
      prompt: 'Generate a modern architectural house design.',
      style: 'architecture',
      aspectRatio: '16:9',
      resolution: '4K',
    },
  ];

  const results = [];

  for (let i = 0; i < testPrompts.length; i++) {
    const t = testPrompts[i];
    console.log(`\n[${i + 1}/5] Running: ${t.name}`);
    console.log(`Prompt: "${t.prompt}" | Style: ${t.style} | Ratio: ${t.aspectRatio} | Res: ${t.resolution}`);

    const startTime = Date.now();
    try {
      const res = await fetch('http://localhost:3001/api/images/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: t.prompt,
          style: t.style,
          aspectRatio: t.aspectRatio,
          resolution: t.resolution,
        }),
      });

      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

      if (!res.ok) {
        const err = await res.text();
        console.error(`FAILED (${elapsed}s): HTTP ${res.status} - ${err}`);
        results.push({ name: t.name, status: 'FAIL', error: `HTTP ${res.status}` });
        continue;
      }

      const data = await res.json();
      if (!data.success || !data.image) {
        console.error(`FAILED (${elapsed}s): Invalid response format`, data);
        results.push({ name: t.name, status: 'FAIL', error: 'Invalid response' });
        continue;
      }

      const img = data.image;
      console.log(`SUCCESS in ${elapsed}s!`);
      console.log(` - ID: ${img.id}`);
      console.log(` - Engine: ${img.engine}`);
      console.log(` - Dimensions: ${img.width}x${img.height} (${img.resolutionLabel})`);
      console.log(` - Branded Watermarked URL: ${img.url}`);
      console.log(` - Clean URL: ${img.cleanUrl}`);
      console.log(` - File Size: ${(img.fileSizeBytes / 1024).toFixed(1)} KB`);

      // Verify that the files actually exist on disk
      const localPath = path.join(process.cwd(), 'public', img.url.replace(/^\//, ''));
      const exists = fs.existsSync(localPath);
      console.log(` - Disk verification: ${exists ? 'EXISTS' : 'NOT FOUND'} at ${localPath}`);

      results.push({
        name: t.name,
        status: exists ? 'PASS' : 'FAIL',
        engine: img.engine,
        dimensions: `${img.width}x${img.height}`,
        url: img.url,
        elapsed: `${elapsed}s`,
      });
    } catch (err) {
      console.error(`EXCEPTION in ${t.name}:`, err.message);
      results.push({ name: t.name, status: 'FAIL', error: err.message });
    }
  }

  console.log('\n========================================');
  console.log('SUMMARY OF 5 REQUIRED GENERATION TESTS');
  console.log('========================================');
  console.table(results);
}

testAllPrompts();

