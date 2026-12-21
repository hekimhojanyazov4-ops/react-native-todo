import { ThemeMode } from "../types/todo";

export interface AppTheme {
  mode: ThemeMode;
  isDark: boolean;
  statusBarStyle: "dark-content" | "light-content";

  // Base surfaces
  background: string;
  backgroundAlt: string;
  surface: string;
  surfaceElevated: string;
  surfaceSecondary: string;
  glass: string;
  glassBorder: string;

  // Primary azure / sapphire palette
  primary: string;
  primaryDark: string;
  primaryLight: string;
  primarySoft: string;
  primaryGlow: string;
  accent: string;
  accentSoft: string;

  // Secret vault exotic aurora palette
  vaultPrimary: string;
  vaultSoft: string;
  vaultBorder: string;
  vaultGlow: string;

  // Typography
  title: string;
  text: string;
  muted: string;
  white: string;

  // Borders & semantic
  border: string;
  danger: string;
  dangerSoft: string;
  success: string;
  successSoft: string;

  // Glass overlay backdrop (pseudo-blur transparent scrim)
  blurBackdrop: string;
  blurOrbA: string;
  blurOrbB: string;
  navBar: string;
  dockBg: string;
  shadowColor: string;
}

export const LIGHT_THEME: AppTheme = {
  mode: "light",
  isDark: false,
  statusBarStyle: "dark-content",

  background: "#F2F6FC",
  backgroundAlt: "#E8EFFB",
  surface: "#FFFFFF",
  surfaceElevated: "#FFFFFF",
  surfaceSecondary: "#EAF1FC",
  glass: "rgba(255, 255, 255, 0.86)",
  glassBorder: "rgba(29, 108, 242, 0.14)",

  primary: "#1D6CF2",
  primaryDark: "#1248B3",
  primaryLight: "#4D92FF",
  primarySoft: "#E6F0FF",
  primaryGlow: "rgba(29, 108, 242, 0.22)",
  accent: "#06B6D4",
  accentSoft: "rgba(6, 182, 212, 0.12)",

  vaultPrimary: "#4F46E5",
  vaultSoft: "rgba(79, 70, 229, 0.11)",
  vaultBorder: "rgba(79, 70, 229, 0.26)",
  vaultGlow: "rgba(79, 70, 229, 0.24)",

  title: "#0B1B33",
  text: "#4B5F7A",
  muted: "#8496B0",
  white: "#FFFFFF",

  border: "#DBE5F4",
  danger: "#E1495E",
  dangerSoft: "#FDECEF",
  success: "#0D9488",
  successSoft: "#E6F7F5",

  blurBackdrop: "rgba(226, 237, 255, 0.78)",
  blurOrbA: "rgba(29, 108, 242, 0.20)",
  blurOrbB: "rgba(79, 70, 229, 0.18)",
  navBar: "rgba(255, 255, 255, 0.94)",
  dockBg: "rgba(255, 255, 255, 0.92)",
  shadowColor: "#143A78",
};

export const DARK_THEME: AppTheme = {
  mode: "dark",
  isDark: true,
  statusBarStyle: "light-content",

  background: "#060A14",
  backgroundAlt: "#0A1224",
  surface: "#0F172A",
  surfaceElevated: "#15203B",
  surfaceSecondary: "#192644",
  glass: "rgba(15, 23, 42, 0.82)",
  glassBorder: "rgba(96, 165, 250, 0.20)",

  primary: "#3B82F6",
  primaryDark: "#2563EB",
  primaryLight: "#60A5FA",
  primarySoft: "rgba(59, 130, 246, 0.16)",
  primaryGlow: "rgba(59, 130, 246, 0.34)",
  accent: "#38BDF8",
  accentSoft: "rgba(56, 189, 248, 0.14)",

  vaultPrimary: "#818CF8",
  vaultSoft: "rgba(129, 140, 248, 0.16)",
  vaultBorder: "rgba(129, 140, 248, 0.32)",
  vaultGlow: "rgba(129, 140, 248, 0.34)",

  title: "#F1F5FF",
  text: "#9BB0CE",
  muted: "#5E7394",
  white: "#FFFFFF",

  border: "rgba(96, 165, 250, 0.16)",
  danger: "#FB7185",
  dangerSoft: "rgba(251, 113, 133, 0.14)",
  success: "#2DD4BF",
  successSoft: "rgba(45, 212, 191, 0.14)",

  blurBackdrop: "rgba(3, 7, 18, 0.78)",
  blurOrbA: "rgba(37, 99, 235, 0.28)",
  blurOrbB: "rgba(99, 102, 241, 0.26)",
  navBar: "rgba(11, 17, 32, 0.96)",
  dockBg: "rgba(15, 23, 42, 0.94)",
  shadowColor: "#000000",
};

export const THEMES: Record<ThemeMode, AppTheme> = {
  light: LIGHT_THEME,
  dark: DARK_THEME,
};
