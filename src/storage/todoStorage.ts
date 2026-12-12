import AsyncStorage from "@react-native-async-storage/async-storage";
import { NoteItem, TaskItem } from "../types/todo";

const NOTES_STORAGE_KEY = "@notes_zametka_v2";
const TASKS_STORAGE_KEY = "@tasks_todo_v2";

export async function loadNotes(): Promise<NoteItem[]> {
    try {
        const raw = await AsyncStorage.getItem(NOTES_STORAGE_KEY);
        return raw ? (JSON.parse(raw) as NoteItem[]) : [];
    } catch (error) {
        console.error("Bellikleri okamakda ýalňyşlyk:", error);
        return [];
    }
}

export async function saveNotes(notes: NoteItem[]): Promise<void> {
    try {
        await AsyncStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch (error) {
        console.error("Bellikleri ýatda saklamakda ýalňyşlyk:", error);
    }
}

export async function loadTasks(): Promise<TaskItem[]> {
    try {
        const raw = await AsyncStorage.getItem(TASKS_STORAGE_KEY);
        return raw ? (JSON.parse(raw) as TaskItem[]) : [];
    } catch (error) {
        console.error("Zadaçalary okamakda ýalňyşlyk:", error);
        return [];
    }
}

export async function saveTasks(tasks: TaskItem[]): Promise<void> {
    try {
        await AsyncStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
    } catch (error) {
        console.error("Zadaçalary ýatda saklamakda ýalňyşlyk:", error);
    }
}
