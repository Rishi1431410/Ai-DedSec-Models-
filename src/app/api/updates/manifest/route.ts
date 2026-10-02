import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const host = req.headers.get('host') || 'localhost:3000';
  const protocol = req.headers.get('x-forwarded-proto') || 'http';
  const baseUrl = `${protocol}://${host}`;

  const manifest = {
    version: '1.0.1',
    notes: 'DedSec AI Sovereign Operating System v1.0.1\n\n• Hybrid Offline Engine: 100% local GGUF models when disconnected\n• Auto-Failover Circuit Breaker for LLM providers\n• Real-time Auto-Update Sync with automatic reload\n• 1,905+ Tactical Skills index refreshed\n• Android touch UI optimizations',
    pub_date: new Date().toISOString(),
    platforms: {
      'windows-x86_64': {
        signature: 'dW50cnVzdGVkIGNvbW1lbnQ6IHNpZ25hdHVyZSBmb3IgVGF1cmkgdXBkYXRlClJ3VE1y',
        url: `${baseUrl}/api/download?platform=windows`
      },
      'darwin-x86_64': {
        signature: 'dW50cnVzdGVkIGNvbW1lbnQ6IHNpZ25hdHVyZSBmb3IgVGF1cmkgdXBkYXRlClJ3VE1y',
        url: `${baseUrl}/api/download?platform=mac`
      },
      'darwin-aarch64': {
        signature: 'dW50cnVzdGVkIGNvbW1lbnQ6IHNpZ25hdHVyZSBmb3IgVGF1cmkgdXBkYXRlClJ3VE1y',
        url: `${baseUrl}/api/download?platform=mac`
      },
      'linux-x86_64': {
        signature: 'dW50cnVzdGVkIGNvbW1lbnQ6IHNpZ25hdHVyZSBmb3IgVGF1cmkgdXBkYXRlClJ3VE1y',
        url: `${baseUrl}/api/download?platform=windows`
      },
      'android-arm64': {
        signature: 'dW50cnVzdGVkIGNvbW1lbnQ6IHNpZ25hdHVyZSBmb3IgVGF1cmkgdXBkYXRlClJ3VE1y',
        url: `${baseUrl}/api/download?platform=android`
      }
    }
  };

  return NextResponse.json(manifest);
}
