import fs from 'fs';
import path from 'path';
import type { ChapterData } from '@/types/quiz';

export interface ChapterSummary {
  section: string;
  slug: string;
  chapter_id: number;
  chapter_name: string;
  total_questions: number;
}

export interface SectionSummary {
  id: string;
  name: string;
  chapterCount: number;
  chapters: ChapterSummary[];
}

const APP_ROOT = process.cwd();
const IGNORED_DIRS = new Set(['src', 'public', 'node_modules', '.next', '.git']);

function formatSectionName(folderName: string): string {
  // e.g. "Surgery_54_Chapters_JSON_PNG_Complete" -> "Surgery"
  const cleaned = folderName
    .replace(/_\d+_Chapters.*$/i, '')
    .replace(/_JSON_PNG_Complete$/i, '')
    .replace(/_/g, ' ')
    .trim();
  return cleaned || folderName;
}

function resolveImageUrl(section: string, slug: string, imgPath: string | null): string | null {
  if (!imgPath) return null;
  if (
    imgPath.startsWith('data:') ||
    imgPath.startsWith('http://') ||
    imgPath.startsWith('https://') ||
    imgPath.startsWith('/api/')
  ) {
    return imgPath;
  }
  const clean = imgPath.replace(/^\.?\//, '');
  return `/api/chapters/${encodeURIComponent(slug)}/image?section=${encodeURIComponent(section)}&file=${encodeURIComponent(clean)}`;
}

function loadChaptersFromDir(sectionId: string, sectionDir: string): ChapterSummary[] {
  const entries = fs.readdirSync(sectionDir, { withFileTypes: true });
  const summaries: ChapterSummary[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const slug = entry.name;
    const jsonPath = path.join(sectionDir, slug, `${slug}.json`);
    if (!fs.existsSync(jsonPath)) continue;

    try {
      const raw = fs.readFileSync(jsonPath, 'utf-8');
      const parsed = JSON.parse(raw) as ChapterData;
      summaries.push({
        section: sectionId,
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

export function getAllSections(): SectionSummary[] {
  const entries = fs.readdirSync(APP_ROOT, { withFileTypes: true });
  const sections: SectionSummary[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory() || IGNORED_DIRS.has(entry.name) || entry.name.startsWith('.')) {
      continue;
    }
    const sectionDir = path.join(APP_ROOT, entry.name);
    const chapters = loadChaptersFromDir(entry.name, sectionDir);
    if (chapters.length > 0) {
      sections.push({
        id: entry.name,
        name: formatSectionName(entry.name),
        chapterCount: chapters.length,
        chapters,
      });
    }
  }

  return sections.sort((a, b) => a.name.localeCompare(b.name));
}

export function getChapterBySlug(section: string, slug: string): ChapterData | null {
  const safeSection = path.basename(section);
  const safeSlug = path.basename(slug);
  const jsonPath = path.join(APP_ROOT, safeSection, safeSlug, `${safeSlug}.json`);
  if (!fs.existsSync(jsonPath)) return null;

  const raw = fs.readFileSync(jsonPath, 'utf-8');
  const parsed = JSON.parse(raw) as ChapterData;

  return {
    ...parsed,
    questions: (parsed.questions ?? []).map((q) => ({
      ...q,
      question_image: resolveImageUrl(safeSection, safeSlug, q.question_image),
      explanation_images: (q.explanation_images ?? [])
        .map((img) => resolveImageUrl(safeSection, safeSlug, img))
        .filter((img): img is string => Boolean(img)),
    })),
  };
}

export function getChapterImagePath(section: string, slug: string, relativeFile: string): string | null {
  const safeSection = path.basename(section);
  const safeSlug = path.basename(slug);
  const chapterDir = path.join(APP_ROOT, safeSection, safeSlug);
  const targetPath = path.resolve(chapterDir, relativeFile);

  if (!targetPath.startsWith(chapterDir + path.sep)) {
    return null;
  }
  if (!fs.existsSync(targetPath)) {
    return null;
  }
  return targetPath;
}
