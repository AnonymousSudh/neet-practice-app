import fs from 'fs';
import path from 'path';
import type { ChapterData } from '@/types/quiz';

export interface ChapterSummary {
  slug: string;
  chapter_id: number;
  chapter_name: string;
  total_questions: number;
}

const CHAPTERS_ROOT = path.join(process.cwd(), 'Surgery_54_Chapters_JSON_PNG_Complete');

function resolveImageUrl(slug: string, imgPath: string | null): string | null {
  if (!imgPath) return null;
  if (imgPath.startsWith('data:') || imgPath.startsWith('http://') || imgPath.startsWith('https://') || imgPath.startsWith('/api/')) {
    return imgPath;
  }
  const clean = imgPath.replace(/^\.?\//, '');
  return `/api/chapters/${encodeURIComponent(slug)}/image?file=${encodeURIComponent(clean)}`;
}

export function getAllChapters(): ChapterSummary[] {
  if (!fs.existsSync(CHAPTERS_ROOT)) return [];

  const entries = fs.readdirSync(CHAPTERS_ROOT, { withFileTypes: true });
  const summaries: ChapterSummary[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const slug = entry.name;
    const jsonPath = path.join(CHAPTERS_ROOT, slug, `${slug}.json`);
    if (!fs.existsSync(jsonPath)) continue;

    try {
      const raw = fs.readFileSync(jsonPath, 'utf-8');
      const parsed = JSON.parse(raw) as ChapterData;
      summaries.push({
        slug,
        chapter_id: parsed.chapter_id ?? 0,
        chapter_name: parsed.chapter_name ?? slug,
        total_questions: parsed.total_questions ?? parsed.questions?.length ?? 0,
      });
    } catch {
      // Skip malformed chapter JSON
    }
  }

  return summaries.sort((a, b) => a.chapter_id - b.chapter_id);
}

export function getChapterBySlug(slug: string): ChapterData | null {
  const safeSlug = path.basename(slug);
  const jsonPath = path.join(CHAPTERS_ROOT, safeSlug, `${safeSlug}.json`);
  if (!fs.existsSync(jsonPath)) return null;

  const raw = fs.readFileSync(jsonPath, 'utf-8');
  const parsed = JSON.parse(raw) as ChapterData;

  return {
    ...parsed,
    questions: (parsed.questions ?? []).map((q) => ({
      ...q,
      question_image: resolveImageUrl(safeSlug, q.question_image),
      explanation_images: (q.explanation_images ?? [])
        .map((img) => resolveImageUrl(safeSlug, img))
        .filter((img): img is string => Boolean(img)),
    })),
  };
}

export function getChapterImagePath(slug: string, relativeFile: string): string | null {
  const safeSlug = path.basename(slug);
  const chapterDir = path.join(CHAPTERS_ROOT, safeSlug);
  const targetPath = path.resolve(chapterDir, relativeFile);

  // Prevent path traversal outside the chapter directory
  if (!targetPath.startsWith(chapterDir + path.sep)) {
    return null;
  }
  if (!fs.existsSync(targetPath)) {
    return null;
  }
  return targetPath;
}
