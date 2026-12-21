export type CategoryType = "Umumy" | "Iş" | "Şahsy" | "Okuw";

export const CATEGORIES: CategoryType[] = ["Umumy", "Iş", "Şahsy", "Okuw"];

export type TabRoute = "notes" | "tasks" | "settings";

export type ThemeMode = "light" | "dark";

export type LanguageCode = "tk" | "en" | "ru";

export interface AppSettings {
  theme: ThemeMode;
  language: LanguageCode;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: CategoryType;
  completed: boolean;
  updatedAt: number;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
}

export interface SecretVaultData {
  notes: NoteItem[];
  tasks: TaskItem[];
}
