import React, { useEffect, useState, useMemo } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  CATEGORIES,
  CategoryType,
  NoteItem,
  TabRoute,
  TaskItem,
} from './src/types/todo';
import {
  loadNotes,
  loadTasks,
  saveNotes,
  saveTasks,
} from './src/storage/todoStorage';
import { TodoItem } from './src/components/TodoItem';
import { TasksView } from './src/components/TasksView';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabRoute>('notes');

  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    'Ählisi' | CategoryType
  >('Ählisi');

  const [modalVisible, setModalVisible] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [contentInput, setContentInput] = useState('');
  const [categoryInput, setCategoryInput] = useState<CategoryType>('Umumy');

  useEffect(() => {
    Promise.all([loadNotes(), loadTasks()]).then(([loadedNotes, loadedTasks]) => {
      setNotes(loadedNotes);
      setTasks(loadedTasks);
      setIsLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (isLoaded) {
      saveNotes(notes);
    }
  }, [notes, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      saveTasks(tasks);
    }
  }, [tasks, isLoaded]);

  // --- Bellik (Zametka) funksiýalary ---
  const openNewNoteModal = () => {
    setEditingNote(null);
    setTitleInput('');
    setContentInput('');
    setCategoryInput(selectedCategory === 'Ählisi' ? 'Umumy' : selectedCategory);
    setModalVisible(true);
  };

  const openEditModal = (note: NoteItem) => {
    setEditingNote(note);
    setTitleInput(note.title);
    setContentInput(note.content);
    setCategoryInput(note.category);
    setModalVisible(true);
  };

  const handleSaveNote = () => {
    const cleanTitle = titleInput.trim();
    const cleanContent = contentInput.trim();

    if (!cleanTitle && !cleanContent) {
      setModalVisible(false);
      return;
    }

    if (editingNote) {
      setNotes((prev) =>
        prev.map((item) =>
          item.id === editingNote.id
            ? {
                ...item,
                title: cleanTitle || 'Atsyz bellik',
                content: cleanContent,
                category: categoryInput,
                updatedAt: Date.now(),
              }
            : item
        )
      );
    } else {
      const newNote: NoteItem = {
        id: Date.now().toString(),
        title: cleanTitle || 'Atsyz bellik',
        content: cleanContent,
        category: categoryInput,
        completed: false,
        updatedAt: Date.now(),
      };
      setNotes((prev) => [newNote, ...prev]);
    }

    setModalVisible(false);
  };

  const handleToggleNoteComplete = (id: string) => {
    setNotes((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, completed: !item.completed, updatedAt: Date.now() }
          : item
      )
    );
  };

  const handleDeleteNote = (id: string) => {
    setNotes((prev) => prev.filter((item) => item.id !== id));
  };

  const filteredNotes = useMemo(() => {
    return notes.filter((note) => {
      const matchesCategory =
        selectedCategory === 'Ählisi' || note.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [notes, selectedCategory, searchQuery]);

  // --- Zadaça (Task) funksiýalary ---
  const handleAddTask = (title: string) => {
    const newTask: TaskItem = {
      id: Date.now().toString(),
      title,
      completed: false,
      createdAt: Date.now(),
    };
    setTasks((prev) => [newTask, ...prev]);
  };

  const handleToggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.inner}>
        {activeTab === 'notes' ? (
          <>
            <View style={styles.headerRow}>
              <Text style={styles.heading}>Bellikler</Text>
              <TouchableOpacity style={styles.newBtn} onPress={openNewNoteModal}>
                <Ionicons name="add" size={20} color="#ffffff" />
                <Text style={styles.newBtnText}>Täze bellik</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color="#64748b" />
              <TextInput
                style={styles.searchInput}
                placeholder="Belliklerden gözle..."
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {!!searchQuery && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color="#94a3b8" />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.categoryScroll}
              contentContainerStyle={styles.categoryRow}
            >
              {(['Ählisi', ...CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catChip, active && styles.catChipActive]}
                    onPress={() => setSelectedCategory(cat)}
                  >
                    <Text style={[styles.catText, active && styles.catTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <FlatList
              data={filteredNotes}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TodoItem
                  item={item}
                  onToggleComplete={handleToggleNoteComplete}
                  onEdit={openEditModal}
                  onDelete={handleDeleteNote}
                />
              )}
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  Heniz bellik ýok. «Täze bellik» düwmesine basyp ýazyň.
                </Text>
              }
              contentContainerStyle={styles.listContent}
            />
          </>
        ) : (
          <TasksView
            tasks={tasks}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
          />
        )}
      </View>

      {/* Aşaky Navigation Bar */}
      <View style={styles.navBar}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setActiveTab('notes')}
          activeOpacity={0.7}
        >
          <Ionicons
            name={activeTab === 'notes' ? 'document-text' : 'document-text-outline'}
            size={22}
            color={activeTab === 'notes' ? '#2563eb' : '#64748b'}
          />
          <Text
            style={[
              styles.navLabel,
              activeTab === 'notes' && styles.navLabelActive,
            ]}
          >
            Bellikler
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={() => setActiveTab('tasks')}
          activeOpacity={0.7}
        >
          <Ionicons
            name={activeTab === 'tasks' ? 'checkbox' : 'checkbox-outline'}
            size={22}
            color={activeTab === 'tasks' ? '#2563eb' : '#64748b'}
          />
          <Text
            style={[
              styles.navLabel,
              activeTab === 'tasks' && styles.navLabelActive,
            ]}
          >
            Zadaçalar
          </Text>
        </TouchableOpacity>
      </View>

      {/* Bellik döretmek / üýtgetmek penjiresi */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <KeyboardAvoidingView
            style={styles.modalInner}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <View style={styles.modalTopBar}>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelText}>Ýatyr</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>
                {editingNote ? 'Belligi üýtget' : 'Täze bellik'}
              </Text>
              <TouchableOpacity onPress={handleSaveNote}>
                <Text style={styles.saveText}>Ýatda sakla</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.pickerRow}>
              {CATEGORIES.map((cat) => {
                const active = categoryInput === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catChip, active && styles.catChipActive]}
                    onPress={() => setCategoryInput(cat)}
                  >
                    <Text style={[styles.catText, active && styles.catTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              style={styles.titleInput}
              placeholder="Sarlawha..."
              value={titleInput}
              onChangeText={setTitleInput}
            />

            <TextInput
              style={styles.contentInput}
              placeholder="Belligiňizi şu ýere ýazyň..."
              value={contentInput}
              onChangeText={setContentInput}
              multiline
              textAlignVertical="top"
            />
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  inner: { flex: 1, paddingHorizontal: 16, paddingTop: 16 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  heading: { fontSize: 28, fontWeight: '700', color: '#0f172a' },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#2563eb',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  newBtnText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 15, color: '#0f172a' },
  categoryScroll: { maxHeight: 42, marginBottom: 12 },
  categoryRow: { gap: 8, alignItems: 'center' },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#e2e8f0',
  },
  catChipActive: { backgroundColor: '#0f172a' },
  catText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  catTextActive: { color: '#ffffff' },
  listContent: { paddingBottom: 28 },
  emptyText: {
    textAlign: 'center',
    color: '#64748b',
    marginTop: 40,
    fontSize: 15,
    lineHeight: 22,
  },
  navBar: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingVertical: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
  },
  navLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  navLabelActive: {
    color: '#2563eb',
  },
  modalContainer: { flex: 1, backgroundColor: '#ffffff' },
  modalInner: { flex: 1, padding: 16 },
  modalTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: '#0f172a' },
  cancelText: { fontSize: 15, color: '#64748b' },
  saveText: { fontSize: 15, fontWeight: '700', color: '#2563eb' },
  pickerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 14,
  },
  titleInput: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 10,
  },
  contentInput: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    color: '#1e293b',
  },
});
