import { NextResponse } from 'next/server';
import { getChapterBySlug } from '@/lib/chapters';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const chapter = getChapterBySlug(decodeURIComponent(slug));

  if (!chapter) {
    return NextResponse.json({ error: 'Chapter not found' }, { status: 404 });
  }

  return NextResponse.json(chapter);
}
