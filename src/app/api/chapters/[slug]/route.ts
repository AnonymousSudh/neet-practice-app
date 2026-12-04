import { NextResponse } from 'next/server';
import { getChapterBySlug } from '@/lib/chapters';

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(request.url);
  const section = searchParams.get('section') || 'Surgery_54_Chapters_JSON_PNG_Complete';

  const chapter = getChapterBySlug(decodeURIComponent(section), decodeURIComponent(slug));

  if (!chapter) {
    return NextResponse.json({ error: 'Chapter not found' }, { status: 404 });
  }

  return NextResponse.json(chapter);
}
