
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NoteItem, TaskItem } from "../types/todo";

// --------------------------------------------------
// Storage configuration
// --------------------------------------------------

const STORAGE_KEYS = {
    NOTES: "@notes_zametka_v2",
    TASKS: "@tasks_todo_v2",
} as const;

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

        if (!parsed.every(validator)) {
            console.warn(`Invalid stored data detected: ${key}`);
            return [];
        }

        return parsed;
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

function isNoteItem(data: unknown): data is NoteItem {
    if (!data || typeof data !== "object") {
        return false;
    }

    const item = data as Record<string, unknown>;

    return (
        typeof item.id === "string" &&
        typeof item.title === "string" &&
        typeof item.content === "string" &&
        typeof item.category === "string" &&
        typeof item.completed === "boolean" &&
        typeof item.updatedAt === "string"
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
        typeof item.completed === "boolean"
    );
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
