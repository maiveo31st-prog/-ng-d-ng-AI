// FIX: Removed self-import of `ChatRole` which was causing a circular dependency and declaration conflict.
export enum ChatRole {
  USER = 'user',
  MODEL = 'model',
}

export interface Quiz {
  question: string;
  options: string[];
  correctOptionIndex: number;
  userAnswerIndex?: number; // Optional: to store which option the user selected
}

export interface ChatMessage {
  role: ChatRole;
  text: string;
}

export interface LessonData {
  id: string;
  savedAt?: number;
  story: string;
  characterName: string;
  avatarUrl: string;
  characterPronoun: string; // e.g., 'tớ', 'cô'
  studentPronoun: string; // e.g., 'bạn', 'em'
  characterGender: 'male' | 'female' | 'other';
  characterAge: 'child' | 'teenager' | 'young adult' | 'adult' | 'elderly';
  quizzes: Quiz[];
  chatHistory?: ChatMessage[];
}

export interface User {
  username: string; // Changed from email
}
