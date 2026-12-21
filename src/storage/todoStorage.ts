import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  AppSettings,
  CATEGORIES,
  CategoryType,
  LanguageCode,
  NoteItem,
  SecretVaultData,
  TaskItem,
  ThemeMode,
} from "../types/todo";
import {
  decryptWithKeys,
  deriveVaultKeys,
  EncryptedEnvelope,
  encryptWithKeys,
  isEncryptedEnvelope,
  VaultKeys,
} from "../utils/crypto";

// --------------------------------------------------
// Storage configuration
// --------------------------------------------------

const STORAGE_KEYS = {
  NOTES: "@notes_zametka_v2",
  TASKS: "@tasks_todo_v2",
  SETTINGS: "@app_settings_v1",
  VAULT: "@secret_vault_v1",
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "light",
  language: "tk",
};

const EMPTY_VAULT: SecretVaultData = {
  notes: [],
  tasks: [],
};

const THEME_SET = new Set<ThemeMode>(["light", "dark"]);
const LANGUAGE_SET = new Set<LanguageCode>(["tk", "en", "ru"]);
const CATEGORY_SET = new Set<string>(CATEGORIES);

// --------------------------------------------------
// Generic storage utilities
// --------------------------------------------------

async function readStorage<T>(
  key: string,
  validator: (data: unknown) => data is T,
): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(key);

    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      console.warn(`Invalid storage format: ${key}`);
      return [];
    }

    const validItems = parsed.filter(validator);

    if (validItems.length !== parsed.length) {
      console.warn(`Invalid stored data detected: ${key}`);
    }

    return validItems;
  } catch (error) {
    console.error(`Storage read error [${key}]:`, error);
    return [];
  }
}

async function writeStorage<T>(key: string, data: T[]): Promise<boolean> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error(`Storage write error [${key}]:`, error);
    return false;
  }
}

// --------------------------------------------------
// Data validators
// --------------------------------------------------

function isCategoryType(value: unknown): value is CategoryType {
  return typeof value === "string" && CATEGORY_SET.has(value);
}

function isNoteItem(data: unknown): data is NoteItem {
  if (!data || typeof data !== "object") {
    return false;
  }

  const item = data as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.content === "string" &&
    isCategoryType(item.category) &&
    typeof item.completed === "boolean" &&
    typeof item.updatedAt === "number" &&
    Number.isFinite(item.updatedAt)
  );
}

function isTaskItem(data: unknown): data is TaskItem {
  if (!data || typeof data !== "object") {
    return false;
  }

  const item = data as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    typeof item.title === "string" &&
    typeof item.completed === "boolean" &&
    typeof item.createdAt === "number" &&
    Number.isFinite(item.createdAt)
  );
}

function parseVaultData(rawJson: string): SecretVaultData {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== "object") {
      return EMPTY_VAULT;
    }

    const record = parsed as Record<string, unknown>;
    const notes = Array.isArray(record.notes)
      ? record.notes.filter(isNoteItem)
      : [];
    const tasks = Array.isArray(record.tasks)
      ? record.tasks.filter(isTaskItem)
      : [];

    return { notes, tasks };
  } catch {
    return EMPTY_VAULT;
  }
}

// --------------------------------------------------
// Notes storage
// --------------------------------------------------

export const loadNotes = (): Promise<NoteItem[]> =>
  readStorage(STORAGE_KEYS.NOTES, isNoteItem);

export const saveNotes = (notes: NoteItem[]): Promise<boolean> =>
  writeStorage(STORAGE_KEYS.NOTES, notes);

// --------------------------------------------------
// Tasks storage
// --------------------------------------------------

export const loadTasks = (): Promise<TaskItem[]> =>
  readStorage(STORAGE_KEYS.TASKS, isTaskItem);

export const saveTasks = (tasks: TaskItem[]): Promise<boolean> =>
  writeStorage(STORAGE_KEYS.TASKS, tasks);

// --------------------------------------------------
// Settings storage
// --------------------------------------------------

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) {
      return DEFAULT_SETTINGS;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return DEFAULT_SETTINGS;
    }

    const record = parsed as Record<string, unknown>;
    const theme = THEME_SET.has(record.theme as ThemeMode)
      ? (record.theme as ThemeMode)
      : DEFAULT_SETTINGS.theme;
    const language = LANGUAGE_SET.has(record.language as LanguageCode)
      ? (record.language as LanguageCode)
      : DEFAULT_SETTINGS.language;

    return { theme, language };
  } catch (error) {
    console.error("Settings read error:", error);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<boolean> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    return true;
  } catch (error) {
    console.error("Settings write error:", error);
    return false;
  }
}

// --------------------------------------------------
// Encrypted Secret Vault storage
// --------------------------------------------------

async function loadVaultEnvelope(): Promise<EncryptedEnvelope | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.VAULT);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    return isEncryptedEnvelope(parsed) ? parsed : null;
  } catch (error) {
    console.error("Vault envelope read error:", error);
    return null;
  }
}

export async function hasEncryptedVault(): Promise<boolean> {
  const envelope = await loadVaultEnvelope();
  return envelope !== null;
}

export async function setupEncryptedVault(
  password: string,
): Promise<{ keys: VaultKeys; data: SecretVaultData } | null> {
  try {
    const keys = deriveVaultKeys(password);
    const data: SecretVaultData = { notes: [], tasks: [] };
    const envelope = encryptWithKeys(keys, JSON.stringify(data));
    await AsyncStorage.setItem(STORAGE_KEYS.VAULT, JSON.stringify(envelope));
    return { keys, data };
  } catch (error) {
    console.error("Vault setup error:", error);
    return null;
  }
}

export async function unlockEncryptedVault(
  password: string,
): Promise<{ keys: VaultKeys; data: SecretVaultData } | null> {
  try {
    const envelope = await loadVaultEnvelope();
    if (!envelope) return null;

    const keys = deriveVaultKeys(password, envelope.salt, envelope.iterations);
    const plaintext = decryptWithKeys(keys, envelope);

    if (plaintext === null) {
      return null;
    }

    return {
      keys,
      data: parseVaultData(plaintext),
    };
  } catch (error) {
    console.error("Vault unlock error:", error);
    return null;
  }
}

export async function saveEncryptedVault(
  keys: VaultKeys,
  data: SecretVaultData,
): Promise<boolean> {
  try {
    const envelope = encryptWithKeys(keys, JSON.stringify(data));
    await AsyncStorage.setItem(STORAGE_KEYS.VAULT, JSON.stringify(envelope));
    return true;
  } catch (error) {
    console.error("Vault save error:", error);
    return false;
  }
}

export async function changeEncryptedVaultPassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ keys: VaultKeys; data: SecretVaultData } | null> {
  try {
    const unlocked = await unlockEncryptedVault(currentPassword);
    if (!unlocked) return null;

    const newKeys = deriveVaultKeys(newPassword);
    const saved = await saveEncryptedVault(newKeys, unlocked.data);
    if (!saved) return null;

    return {
      keys: newKeys,
      data: unlocked.data,
    };
  } catch (error) {
    console.error("Vault password change error:", error);
    return null;
  }
}

// --------------------------------------------------
// Storage utilities
// --------------------------------------------------

export async function clearNotes(): Promise<boolean> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.NOTES);
    return true;
  } catch (error) {
    console.error("Notes clear error:", error);
    return false;
  }
}

export async function clearTasks(): Promise<boolean> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEYS.TASKS);
    return true;
  } catch (error) {
    console.error("Tasks clear error:", error);
    return false;
  }
}
