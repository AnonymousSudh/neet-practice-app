import QuizApp from '@/components/QuizApp';
import defaultData from '@/data/default_practice.json';
import { getAllSections, getChapterBySlug } from '@/lib/chapters';
import type { ChapterData } from '@/types/quiz';

export default function Home() {
  const sections = getAllSections();
  const firstChapter =
    sections[0]?.chapters[0]
      ? getChapterBySlug(sections[0].id, sections[0].chapters[0].slug)
      : null;

  return (
    <QuizApp
      initialData={(firstChapter ?? defaultData) as ChapterData}
      sections={sections}
    />
  );
}
