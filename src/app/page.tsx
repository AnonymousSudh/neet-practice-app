import QuizApp from '@/components/QuizApp';
import defaultData from '@/data/default_practice.json';
import { getAllChapters, getChapterBySlug } from '@/lib/chapters';
import type { ChapterData } from '@/types/quiz';

export default function Home() {
  const chapters = getAllChapters();
  const firstChapter =
    chapters.length > 0 ? getChapterBySlug(chapters[0].slug) : null;

  return (
    <QuizApp
      initialData={(firstChapter ?? defaultData) as ChapterData}
      chapters={chapters}
      initialSlug={chapters[0]?.slug}
    />
  );
}
