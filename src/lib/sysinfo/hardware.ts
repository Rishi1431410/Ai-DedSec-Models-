import os from 'os';
import { exec } from 'child_process';
import util from 'util';
import { HardwareStatus } from '../types';
import { OllamaAdapter } from '../providers/ollama';

const execAsync = util.promisify(exec);

export async function getHardwareStatus(): Promise<HardwareStatus> {
  const cpus = os.cpus();
  const cpuModel = cpus[0]?.model || 'Standard CPU';
  const cpuCores = cpus.length;

  const totalRamMb = Math.round(os.totalmem() / (1024 * 1024));
  const freeRamMb = Math.round(os.freemem() / (1024 * 1024));
  const usedRamMb = totalRamMb - freeRamMb;

  // Approximate CPU usage
  let cpuUsagePercent = 12;
  try {
    const loadAvg = os.loadavg();
    if (loadAvg && loadAvg[0] > 0) {
      cpuUsagePercent = Math.min(100, Math.round((loadAvg[0] / cpuCores) * 100));
    }
  } catch {
    // fallback
  }

  // Check Ollama status
  const ollama = new OllamaAdapter();
  const ollamaHealth = await ollama.checkHealth();
  let loadedLocalModels: string[] = [];

  if (ollamaHealth.online) {
    try {
      const running = await ollama.listRunning();
      loadedLocalModels = running.map((m) => m.name);
    } catch {
      // ignore
    }
  }

  // Probe NVIDIA GPU via nvidia-smi if available
  let gpuName: string | undefined = undefined;
  let totalVramMb: number | undefined = undefined;
  let usedVramMb: number | undefined = undefined;
  let gpuTempC: number | undefined = undefined;

  try {
    const { stdout } = await execAsync('nvidia-smi --query-gpu=name,memory.total,memory.used,temperature.gpu --format=csv,noheader,nounits', {
      timeout: 1000
    });
    const parts = stdout.trim().split(',');
    if (parts.length >= 4) {
      gpuName = parts[0].trim();
      totalVramMb = parseInt(parts[1].trim(), 10);
      usedVramMb = parseInt(parts[2].trim(), 10);
      gpuTempC = parseInt(parts[3].trim(), 10);
    }
  } catch {
    // NVIDIA GPU not present or nvidia-smi not in PATH; fallback to CPU/Integrated
    gpuName = process.platform === 'darwin' ? 'Apple Silicon Neural Engine' : 'Integrated Graphics / CPU Engine';
    totalVramMb = Math.round(totalRamMb * 0.5); // Shared memory approximation
    usedVramMb = Math.round(usedRamMb * 0.3);
  }

  return {
    platform: `${os.type()} ${os.arch()}`,
    cpuModel,
    cpuCores,
    cpuUsagePercent,
    totalRamMb,
    usedRamMb,
    freeRamMb,
    gpuName,
    totalVramMb,
    usedVramMb,
    gpuTempC,
    ollamaOnline: ollamaHealth.online,
    ollamaVersion: ollamaHealth.version,
    loadedLocalModels
  };
}
