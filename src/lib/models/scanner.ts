import fs from 'fs';
import path from 'path';
import { ModelRecord } from '../types';
import { db } from '../storage';

export const MODELS_STORE_DIR = path.join(process.cwd(), 'models_store');

export interface ScannedGGUF {
  fileName: string;
  filePath: string;
  sizeBytes: number;
  sizeMb: number;
  sizeGb: number;
  quantization: string;
  parameters: string;
  isVision: boolean;
  architecture: string;
  modifiedAt: string;
}

/**
 * Scan the ./models_store directory for all .gguf files
 */
export function scanLocalModelsStore(): ScannedGGUF[] {
  try {
    if (!fs.existsSync(MODELS_STORE_DIR)) {
      try {
        fs.mkdirSync(MODELS_STORE_DIR, { recursive: true });
      } catch {
        // Read-only filesystem (e.g., Vercel / AWS Lambda)
        return [];
      }
      return [];
    }

    const files = fs.readdirSync(MODELS_STORE_DIR);
    const scanned: ScannedGGUF[] = [];

  // First pass: identify all mmproj projector files
  const mmprojFiles = files.filter(
    (f) => f.toLowerCase().endsWith('.gguf') && f.toLowerCase().startsWith('mmproj-')
  );

  // Second pass: scan base models
  for (const file of files) {
    if (!file.toLowerCase().endsWith('.gguf')) continue;
    // Skip standalone mmproj files from being registered as separate chat models
    if (file.toLowerCase().startsWith('mmproj-')) continue;

    const fullPath = path.join(MODELS_STORE_DIR, file);
    try {
      const stat = fs.statSync(fullPath);
      // Skip corrupt or partial files smaller than 10MB
      if (stat.size < 10 * 1024 * 1024) continue;
      const name = file.replace(/\.gguf$/i, '');

      // Parse quantization (Q4_K_M, Q5_K_M, Q6_K_P, Q8_0, Q4_0, FP16, etc.)
      const quantMatch = name.match(/(Q[0-9]_[A-Z0-9_]+|FP16|BF16|Q[0-9]_[0-9])/i);
      const quantization = quantMatch ? quantMatch[1].toUpperCase() : 'GGUF';

      // Parse parameter size (2B, E2B, 3B, 7B, 11B, 14B, etc.)
      const paramMatch = name.match(/([0-9]+(?:\.[0-9]+)?[A-Z]*B)/i);
      const parameters = paramMatch ? paramMatch[1].toUpperCase() : 'Unknown';

      // Check for matching or compatible mmproj projector file
      const baseClean = name.toLowerCase().replace(/[-_](q[0-9].*|f16|f32)/i, '');
      const matchingMmproj = mmprojFiles.find((mp) => {
        const mpClean = mp.toLowerCase().replace(/^mmproj[-_]/i, '').replace(/[-_](q[0-9].*|f16|f32)\.gguf$/i, '');
        return mpClean.includes('gemma') && baseClean.includes('gemma') ||
               baseClean.includes(mpClean) || mpClean.includes(baseClean);
      }) || (mmprojFiles.length > 0 ? mmprojFiles[0] : undefined);

      // Detect if Vision / Multimodal model
      const lower = name.toLowerCase();
      const isVision =
        Boolean(matchingMmproj) ||
        lower.includes('vl') ||
        lower.includes('vision') ||
        lower.includes('vlm') ||
        lower.includes('moondream') ||
        lower.includes('smolvlm') ||
        lower.includes('minicpm') ||
        lower.includes('image');

      // Detect Architecture
      let architecture = 'Transformer';
      if (lower.includes('gemma')) architecture = 'Gemma';
      else if (lower.includes('qwen')) architecture = 'Qwen';
      else if (lower.includes('llama')) architecture = 'Llama';
      else if (lower.includes('moondream')) architecture = 'Moondream';
      else if (lower.includes('smolvlm')) architecture = 'SmolVLM';
      else if (lower.includes('minicpm')) architecture = 'MiniCPM';

      const sizeMb = Math.round(stat.size / (1024 * 1024));
      const sizeGb = Number((stat.size / (1024 * 1024 * 1024)).toFixed(2));

      scanned.push({
        fileName: file,
        filePath: fullPath,
        sizeBytes: stat.size,
        sizeMb,
        sizeGb,
        quantization,
        parameters,
        isVision,
        architecture,
        modifiedAt: stat.mtime.toISOString()
      });

      // Synchronize with database
      const modelId = `local-gguf:${file}`;
      const tags = ['local', 'gguf', quantization.toLowerCase()];
      if (isVision) tags.push('vision', 'multimodal', 'image-to-text');
      if (matchingMmproj) tags.push('mmproj-paired');
      if (lower.includes('uncensored')) tags.push('uncensored', 'real-brain');
      if (parameters.includes('2B') || parameters.includes('3B')) tags.push('fast', 'low-vram');

      // Format display name
      let displayName = name;
      if (lower.includes('gemma') && lower.includes('uncensored')) {
        displayName = `Gemma 4 E2B Uncensored (Multimodal / Vision)`;
      } else if (lower.includes('qwen2-vl')) {
        displayName = `Qwen 2 VL 2B (Vision Instruct)`;
      }

      const record: ModelRecord = {
        id: modelId,
        providerId: 'prov-llamacpp',
        name: file,
        displayName,
        isLocal: true,
        contextLength: 32768,
        parameters,
        quantization,
        vramRequiredMb: Math.round(sizeMb * 1.15),
        ramRequiredMb: Math.round(sizeMb * 1.3),
        isLoaded: true,
        supportsVision: isVision,
        mmprojFile: matchingMmproj,
        tags,
        description: `Local GGUF model stored in ./models_store (${sizeGb} GB). ${
          matchingMmproj ? `👁️ Multimodal Vision enabled with projector: ${matchingMmproj}` : isVision ? '👁️ Multimodal vision supported.' : 'Text model.'
        }`
      };

      db.addOrUpdateModel(record);
    } catch (err) {
      console.error(`Error reading GGUF file ${file}:`, err);
    }
  }

  return scanned;
  } catch (outerErr) {
    return [];
  }
}
