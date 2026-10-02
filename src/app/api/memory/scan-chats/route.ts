import { NextResponse } from 'next/server';
import {
  scanWorkspaceChats,
  loadCollectiveMemory,
  getWorkspaceCollectiveBrief
} from '@/lib/memory/chat-scanner';

export async function GET() {
  try {
    let memory = loadCollectiveMemory();
    if (!memory) {
      memory = await scanWorkspaceChats();
    }
    return NextResponse.json({
      success: true,
      collectiveMemory: memory
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to retrieve collective memory' },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const freshlyScanned = await scanWorkspaceChats();
    return NextResponse.json({
      success: true,
      scanned: true,
      collectiveMemory: freshlyScanned
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to scan workspace chats' },
      { status: 500 }
    );
  }
}
