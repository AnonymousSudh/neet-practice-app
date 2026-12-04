import QuizApp from '@/components/QuizApp';
import defaultData from '@/data/default_practice.json';
import type { ChapterData } from '@/types/quiz';

export default function Home() {
  return <QuizApp initialData={defaultData as ChapterData} />;
}
