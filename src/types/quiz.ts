export type OptionKey = 'A' | 'B' | 'C' | 'D';

export interface Question {
  id: number;
  question: string;
  options: Record<OptionKey, string>;
  correct_answer: OptionKey;
  explanation: string;
  question_image: string | null;
  explanation_images: string[];
}

export interface ChapterData {
  chapter_id: number;
  chapter_name: string;
  total_questions: number;
  questions: Question[];
}

export type QuizMode = 'practice' | 'exam';
