import { NextResponse } from 'next/server';
import { isAllowedCaptionUrl } from '@/features/concept-beats/vtt';

export async function GET(request: Request) {
  const src = new URL(request.url).searchParams.get('src') ?? '';
  if (!isAllowedCaptionUrl(src)) {
    return NextResponse.json({ message: 'Caption URL is not allowed.' }, { status: 400 });
  }

  const response = await fetch(src);
  if (!response.ok) {
    return NextResponse.json({ message: 'Caption file could not be loaded.' }, { status: 502 });
  }

  const text = await response.text();
  return new NextResponse(text, {
    headers: { 'Content-Type': 'text/vtt; charset=utf-8' },
  });
}
