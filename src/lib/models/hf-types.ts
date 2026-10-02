export interface HFVisionModel {
  id: string;
  repoId: string;
  name: string;
  author: string;
  parameters: string;
  quantization: string;
  fileSizeEstimateGb: number;
  downloadUrl: string;
  fileName: string;
  isVision: boolean;
  isUncensored: boolean;
  description: string;
  likes?: number;
  downloads?: number;
}

/**
 * Curated list of verified 2B / 3B Vision (Image-Text-to-Text) GGUF models on Hugging Face
 */
export const CURATED_VISION_GGUF_MODELS: HFVisionModel[] = [
  {
    id: 'qwen2-vl-2b-instruct-q4km',
    repoId: 'bartowski/Qwen2-VL-2B-Instruct-GGUF',
    name: 'Qwen2-VL-2B-Instruct (Q4_K_M)',
    author: 'Qwen / bartowski',
    parameters: '2.2B',
    quantization: 'Q4_K_M',
    fileSizeEstimateGb: 1.48,
    fileName: 'Qwen2-VL-2B-Instruct-Q4_K_M.gguf',
    downloadUrl: 'https://huggingface.co/bartowski/Qwen2-VL-2B-Instruct-GGUF/resolve/main/Qwen2-VL-2B-Instruct-Q4_K_M.gguf',
    isVision: true,
    isUncensored: true,
    description: 'Premier 2B Vision Language Model. Excels at technical diagrams, OCR, CTF screenshot inspection, and code extraction.',
    likes: 428,
    downloads: 38200
  },
  {
    id: 'moondream2-gguf-q4',
    repoId: 'vikhyatk/moondream2',
    name: 'Moondream2 Vision (1.86B Q4)',
    author: 'vikhyatk',
    parameters: '1.86B',
    quantization: 'Q4_K_M',
    fileSizeEstimateGb: 1.15,
    fileName: 'moondream2-q4_k_m.gguf',
    downloadUrl: 'https://huggingface.co/vikhyatk/moondream2/resolve/main/moondream2-q4_k_m.gguf',
    isVision: true,
    isUncensored: true,
    description: 'Extremely fast 1.86B vision model. Capable of real-time image captioning, object detection, and visual Q&A on low VRAM.',
    likes: 1205,
    downloads: 145000
  },
  {
    id: 'smolvlm-instruct-q4km',
    repoId: 'HuggingFaceTB/SmolVLM-Instruct-GGUF',
    name: 'SmolVLM Instruct 2.2B (Q4_K_M)',
    author: 'HuggingFaceTB',
    parameters: '2.2B',
    quantization: 'Q4_K_M',
    fileSizeEstimateGb: 1.35,
    fileName: 'SmolVLM-Instruct-Q4_K_M.gguf',
    downloadUrl: 'https://huggingface.co/HuggingFaceTB/SmolVLM-Instruct-GGUF/resolve/main/SmolVLM-Instruct-Q4_K_M.gguf',
    isVision: true,
    isUncensored: true,
    description: 'Compact multimodal model designed for edge devices. Efficient memory consumption with multi-image comprehension.',
    likes: 312,
    downloads: 24600
  },
  {
    id: 'minicpm-v-2-6-q4km',
    repoId: 'openbmb/MiniCPM-V-2_6-gguf',
    name: 'MiniCPM-V 2.6 (2.8B Q4_K_M)',
    author: 'OpenBMB',
    parameters: '2.8B',
    quantization: 'Q4_K_M',
    fileSizeEstimateGb: 1.85,
    fileName: 'MiniCPM-V-2_6-Q4_K_M.gguf',
    downloadUrl: 'https://huggingface.co/openbmb/MiniCPM-V-2_6-gguf/resolve/main/MiniCPM-V-2_6-Q4_K_M.gguf',
    isVision: true,
    isUncensored: true,
    description: 'High-density 2.8B vision model matching GPT-4V level OCR and detailed visual chain-of-thought analysis.',
    likes: 890,
    downloads: 91000
  }
];
