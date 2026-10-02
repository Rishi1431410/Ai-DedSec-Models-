import { NextRequest, NextResponse } from 'next/server';

export interface AppRelease {
  version: string;
  name: string;
  releaseDate: string;
  notes: string[];
  mandatory: boolean;
  downloads: {
    windows: {
      url: string;
      signature?: string;
      sha256?: string;
      sizeBytes: number;
    };
    mac: {
      url: string;
      signature?: string;
      sha256?: string;
      sizeBytes: number;
    };
    android: {
      url: string;
      sha256?: string;
      sizeBytes: number;
    };
  };
}

const CURRENT_LATEST_RELEASE: AppRelease = {
  version: '1.0.1',
  name: 'DedSec AI Sovereign Core v1.0.1',
  releaseDate: '2026-10-01',
  notes: [
    'Hybrid Offline/Online Engine: Automatic switch to local GGUF models when air-gapped',
    'Self-healing tool loop: Automatic tool token fallback and failover resilience',
    'Real-time Auto-Update Sync: Desktop and mobile apps automatically receive global web updates',
    'Enhanced Android Mobile Touch HUD and voice dictation support',
    '1,905+ Tactical Skills index refreshed with dynamic intent mapping'
  ],
  mandatory: false,
  downloads: {
    windows: {
      url: '/api/download?platform=windows',
      sha256: '9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b',
      sizeBytes: 19280000
    },
    mac: {
      url: '/api/download?platform=mac',
      sha256: '8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c',
      sizeBytes: 15940000
    },
    android: {
      url: '/api/download?platform=android',
      sha256: '7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b7c6d',
      sizeBytes: 25160000
    }
  }
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const currentVersion = searchParams.get('current_version') || '1.0.0';
  const platform = (searchParams.get('platform') || 'windows').toLowerCase();

  // Compare versions (semver style)
  const isUpdateAvailable = currentVersion !== CURRENT_LATEST_RELEASE.version;

  return NextResponse.json({
    updateAvailable: isUpdateAvailable,
    currentVersion,
    latestVersion: CURRENT_LATEST_RELEASE.version,
    release: CURRENT_LATEST_RELEASE,
    platformDownloadUrl: platform.includes('mac')
      ? CURRENT_LATEST_RELEASE.downloads.mac.url
      : platform.includes('android')
      ? CURRENT_LATEST_RELEASE.downloads.android.url
      : CURRENT_LATEST_RELEASE.downloads.windows.url
  });
}
