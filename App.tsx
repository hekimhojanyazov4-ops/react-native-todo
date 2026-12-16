import React, { useEffect, useMemo, useRef, useState } from "react";

import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import {
  CATEGORIES,
  CategoryType,
  NoteItem,
  TabRoute,
  TaskItem,
} from "./src/types/todo";

import {
  loadNotes,
  loadTasks,
  saveNotes,
  saveTasks,
} from "./src/storage/todoStorage";

import { TasksView } from "./src/components/TasksView";

// --------------------------------------------------
// THEME
// --------------------------------------------------

const COLORS = {
  background: "#F6F7F4",
  surface: "#FFFFFF",
  surfaceSecondary: "#EFF2ED",

  primary: "#39765A",
  primaryDark: "#28583F",
  primarySoft: "#EAF2EC",

  title: "#202923",
  text: "#667168",
  muted: "#98A199",

  border: "#E6EAE4",
  danger: "#C66B68",

  white: "#FFFFFF",
};

const FILTER_CATEGORIES = ["Ählisi", ...CATEGORIES] as const;

type CategoryFilter = "Ählisi" | CategoryType;

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const createId = (): string => {
  return `${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
};

const formatDate = (timestamp: number): string => {
  return new Date(timestamp).toLocaleDateString("tk-TM", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// --------------------------------------------------
// MAIN APP
// --------------------------------------------------

export default function App() {
  const [activeTab, setActiveTab] = useState<TabRoute>("notes");

  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);

  const [isLoaded, setIsLoaded] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("Ählisi");

  // Note modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);

  const [titleInput, setTitleInput] = useState("");
  const [contentInput, setContentInput] = useState("");
  const [categoryInput, setCategoryInput] = useState<CategoryType>("Umumy");

  // Separate queues prevent older storage writes
  // from overwriting newer data.
  const notesSaveQueue = useRef<Promise<void>>(Promise.resolve());
  const tasksSaveQueue = useRef<Promise<void>>(Promise.resolve());

  // ------------------------------------------------
  // LOAD DATA
  // ------------------------------------------------

  useEffect(() => {
    let isMounted = true;

    const initializeApp = async () => {
      try {
        const [loadedNotes, loadedTasks] = await Promise.all([
          loadNotes().catch(() => [] as NoteItem[]),
          loadTasks().catch(() => [] as TaskItem[]),
        ]);

        if (!isMounted) return;

        setNotes(loadedNotes);
        setTasks(loadedTasks);
      } finally {
        if (isMounted) {
          setIsLoaded(true);
        }
      }
    };

    void initializeApp();

    return () => {
      isMounted = false;
    };
  }, []);

  // ------------------------------------------------
  // SAVE DATA
  // ------------------------------------------------

  useEffect(() => {
    if (!isLoaded) return;

    const snapshot = notes;

    notesSaveQueue.current = notesSaveQueue.current
      .catch(() => undefined)
      .then(async () => {
        await saveNotes(snapshot);
      })
      .catch((error) => {
        console.warn("Notes could not be saved:", error);
      });
  }, [notes, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;

    const snapshot = tasks;

    tasksSaveQueue.current = tasksSaveQueue.current
      .catch(() => undefined)
      .then(async () => {
        await saveTasks(snapshot);
      })
      .catch((error) => {
        console.warn("Tasks could not be saved:", error);
      });
  }, [tasks, isLoaded]);

  // ------------------------------------------------
  // NOTE MODAL
  // ------------------------------------------------

  const closeNoteModal = () => {
    setModalVisible(false);
    setEditingNote(null);
    setTitleInput("");
    setContentInput("");
    setCategoryInput("Umumy");
  };

  const openNewNoteModal = () => {
    setEditingNote(null);
    setTitleInput("");
    setContentInput("");

    setCategoryInput(
      selectedCategory === "Ählisi" ? "Umumy" : selectedCategory,
    );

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
      closeNoteModal();
      return;
    }

    const now = Date.now();

    if (editingNote) {
      setNotes((previousNotes) =>
        previousNotes.map((note) =>
          note.id === editingNote.id
            ? {
                ...note,
                title: cleanTitle || "Atsyz bellik",
                content: cleanContent,
                category: categoryInput,
                updatedAt: now,
              }
            : note,
        ),
      );
    } else {
      const newNote: NoteItem = {
        id: createId(),
        title: cleanTitle || "Atsyz bellik",
        content: cleanContent,
        category: categoryInput,
        completed: false,
        updatedAt: now,
      };

      setNotes((previousNotes) => [newNote, ...previousNotes]);
    }

    closeNoteModal();
  };

  // ------------------------------------------------
  // NOTE ACTIONS
  // ------------------------------------------------

  const handleToggleNoteComplete = (id: string) => {
    setNotes((previousNotes) =>
      previousNotes.map((note) =>
        note.id === id
          ? {
              ...note,
              completed: !note.completed,
              updatedAt: Date.now(),
            }
          : note,
      ),
    );
  };

  const handleDeleteNote = (id: string) => {
    setNotes((previousNotes) => previousNotes.filter((note) => note.id !== id));
  };

  // ------------------------------------------------
  // FILTER NOTES
  // ------------------------------------------------

  const filteredNotes = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase();

    return notes.filter((note) => {
      const matchesCategory =
        selectedCategory === "Ählisi" || note.category === selectedCategory;

      const matchesSearch =
        !query ||
        note.title.toLocaleLowerCase().includes(query) ||
        note.content.toLocaleLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [notes, searchQuery, selectedCategory]);

  // ------------------------------------------------
  // TASK ACTIONS
  // ------------------------------------------------

  const handleAddTask = (title: string) => {
    const cleanTitle = title.trim();

    if (!cleanTitle) return;

    const newTask: TaskItem = {
      id: createId(),
      title: cleanTitle,
      completed: false,
      createdAt: Date.now(),
    };

    setTasks((previousTasks) => [newTask, ...previousTasks]);
  };

  const handleToggleTask = (id: string) => {
    setTasks((previousTasks) =>
      previousTasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  };

  const handleDeleteTask = (id: string) => {
    setTasks((previousTasks) => previousTasks.filter((task) => task.id !== id));
  };

  // ------------------------------------------------
  // LOADING SCREEN
  // ------------------------------------------------

  if (!isLoaded) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar
          barStyle="dark-content"
          backgroundColor={COLORS.background}
        />

        <View style={styles.loadingLogo}>
          <Ionicons name="leaf-outline" size={30} color={COLORS.primary} />
        </View>

        <ActivityIndicator
          size="small"
          color={COLORS.primary}
          style={styles.loadingIndicator}
        />

        <Text style={styles.loadingText}>Maglumatlar ýüklenýär...</Text>
      </SafeAreaView>
    );
  }

  // ------------------------------------------------
  // NOTE CARD
  // ------------------------------------------------

  const renderNote = ({ item }: { item: NoteItem }) => {
    return (
      <View style={styles.noteCard}>
        <View style={styles.noteTopRow}>
          <View style={styles.noteCategory}>
            <View style={styles.categoryDot} />

            <Text style={styles.noteCategoryText}>{item.category}</Text>
          </View>

          <Text style={styles.noteDate}>{formatDate(item.updatedAt)}</Text>
        </View>

        <Pressable
          style={styles.noteContent}
          onPress={() => openEditModal(item)}
        >
          <Text
            style={[
              styles.noteTitle,
              item.completed && styles.completedNoteTitle,
            ]}
            numberOfLines={2}
          >
            {item.title}
          </Text>

          {!!item.content && (
            <Text style={styles.noteDescription} numberOfLines={3}>
              {item.content}
            </Text>
          )}
        </Pressable>

        <View style={styles.noteFooter}>
          <Pressable
            style={styles.noteAction}
            onPress={() => handleToggleNoteComplete(item.id)}
            hitSlop={8}
          >
            <Ionicons
              name={
                item.completed ? "checkmark-circle" : "checkmark-circle-outline"
              }
              size={19}
              color={item.completed ? COLORS.primary : COLORS.muted}
            />

            <Text style={styles.noteActionText}>
              {item.completed ? "Tamamlandy" : "Tamamla"}
            </Text>
          </Pressable>

          <View style={styles.noteRightActions}>
            <Pressable
              style={styles.iconButton}
              onPress={() => openEditModal(item)}
              hitSlop={8}
              accessibilityLabel="Belligi üýtget"
            >
              <Ionicons name="create-outline" size={19} color={COLORS.text} />
            </Pressable>

            <Pressable
              style={styles.iconButton}
              onPress={() => handleDeleteNote(item.id)}
              hitSlop={8}
              accessibilityLabel="Belligi poz"
            >
              <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  // ------------------------------------------------
  // EMPTY STATE
  // ------------------------------------------------

  const renderEmptyState = () => {
    const hasSearch = searchQuery.trim().length > 0;

    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIcon}>
          <Ionicons
            name={hasSearch ? "search-outline" : "document-text-outline"}
            size={28}
            color={COLORS.primary}
          />
        </View>

        <Text style={styles.emptyTitle}>
          {hasSearch ? "Netije tapylmady" : "Entek bellik ýok"}
        </Text>

        <Text style={styles.emptyDescription}>
          {hasSearch
            ? "Başga söz bilen gözläp görüň."
            : "Pikirleriňizi we möhüm maglumatlaryňyzy ýazmak üçin ilkinji belligiňizi dörediň."}
        </Text>

        {!hasSearch && (
          <Pressable style={styles.emptyButton} onPress={openNewNoteModal}>
            <Ionicons name="add" size={18} color={COLORS.white} />

            <Text style={styles.emptyButtonText}>Täze bellik</Text>
          </Pressable>
        )}
      </View>
    );
  };

  // ------------------------------------------------
  // NOTES SCREEN
  // ------------------------------------------------

  const renderNotesScreen = () => {
    return (
      <>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>ŞAHSY IŞGIŇI GURAMA</Text>

            <Text style={styles.heading}>Bellikler</Text>

            <Text style={styles.headerSubtitle}>
              Pikirleriňi bir ýerde jemle.
            </Text>
          </View>

          <Pressable style={styles.addButton} onPress={openNewNoteModal}>
            <Ionicons name="add" size={21} color={COLORS.white} />

            <Text style={styles.addButtonText}>Täze</Text>
          </Pressable>
        </View>

        {/* Search */}

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={19} color={COLORS.muted} />

          <TextInput
            style={styles.searchInput}
            placeholder="Belliklerden gözle..."
            placeholderTextColor={COLORS.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            autoCorrect={false}
          />

          {!!searchQuery && (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Ionicons name="close-circle" size={19} color={COLORS.muted} />
            </Pressable>
          )}
        </View>

        {/* Categories */}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryScroll}
          contentContainerStyle={styles.categoryList}
        >
          {FILTER_CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;

            return (
              <Pressable
                key={category}
                onPress={() => setSelectedCategory(category)}
                style={[
                  styles.categoryChip,
                  isActive && styles.categoryChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    isActive && styles.categoryChipTextActive,
                  ]}
                >
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* List heading */}

        <View style={styles.listHeader}>
          <Text style={styles.listHeaderTitle}>Ähli bellikler</Text>

          <Text style={styles.listCount}>{filteredNotes.length} sany</Text>
        </View>

        {/* Notes */}

        <FlatList
          data={filteredNotes}
          keyExtractor={(item) => item.id}
          renderItem={renderNote}
          ListEmptyComponent={renderEmptyState}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.listContent,
            filteredNotes.length === 0 && styles.emptyListContent,
          ]}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
        />
      </>
    );
  };

  // ------------------------------------------------
  // MAIN UI
  // ------------------------------------------------

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <View style={styles.screenContent}>
        {activeTab === "notes" ? (
          renderNotesScreen()
        ) : (
          <TasksView
            tasks={tasks}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
          />
        )}
      </View>

      {/* Bottom navigation */}

      <View style={styles.navBar}>
        <Pressable style={styles.navItem} onPress={() => setActiveTab("notes")}>
          <Ionicons
            name={
              activeTab === "notes" ? "document-text" : "document-text-outline"
            }
            size={22}
            color={activeTab === "notes" ? COLORS.primary : COLORS.muted}
          />

          <Text
            style={[
              styles.navLabel,
              activeTab === "notes" && styles.navLabelActive,
            ]}
          >
            Bellikler
          </Text>

          {activeTab === "notes" && <View style={styles.navIndicator} />}
        </Pressable>

        <Pressable style={styles.navItem} onPress={() => setActiveTab("tasks")}>
          <Ionicons
            name={activeTab === "tasks" ? "checkbox" : "checkbox-outline"}
            size={22}
            color={activeTab === "tasks" ? COLORS.primary : COLORS.muted}
          />

          <Text
            style={[
              styles.navLabel,
              activeTab === "tasks" && styles.navLabelActive,
            ]}
          >
            Ýumuşlar
          </Text>

          {activeTab === "tasks" && <View style={styles.navIndicator} />}
        </Pressable>
      </View>

      {/* Note editor modal */}

      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeNoteModal}
      >
        <SafeAreaView style={styles.modalContainer}>
          <KeyboardAvoidingView
            style={styles.modalKeyboard}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            {/* Modal header */}

            <View style={styles.modalHeader}>
              <Pressable onPress={closeNoteModal} hitSlop={10}>
                <Text style={styles.modalCancel}>Ýatyr</Text>
              </Pressable>

              <Text style={styles.modalHeading}>
                {editingNote ? "Belligi üýtget" : "Täze bellik"}
              </Text>

              <Pressable onPress={handleSaveNote} hitSlop={10}>
                <Text style={styles.modalSave}>Ýatda sakla</Text>
              </Pressable>
            </View>

            <ScrollView
              style={styles.modalScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.inputLabel}>KATEGORIÝA</Text>

              <View style={styles.modalCategoryList}>
                {CATEGORIES.map((category) => {
                  const isActive = categoryInput === category;

                  return (
                    <Pressable
                      key={category}
                      onPress={() => setCategoryInput(category)}
                      style={[
                        styles.modalCategory,
                        isActive && styles.modalCategoryActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.modalCategoryText,
                          isActive && styles.modalCategoryTextActive,
                        ]}
                      >
                        {category}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>BAŞLYK</Text>

              <TextInput
                style={styles.titleInput}
                placeholder="Belligiň ady..."
                placeholderTextColor={COLORS.muted}
                value={titleInput}
                onChangeText={setTitleInput}
                maxLength={120}
                returnKeyType="next"
              />

              <View style={styles.inputDivider} />

              <Text style={[styles.inputLabel, styles.contentLabel]}>
                MAZMUNY
              </Text>

              <TextInput
                style={styles.contentInput}
                placeholder="Pikirleriňizi şu ýere ýazyň..."
                placeholderTextColor={COLORS.muted}
                value={contentInput}
                onChangeText={setContentInput}
                multiline
                textAlignVertical="top"
                maxLength={10000}
              />
            </ScrollView>

            <View style={styles.modalBottom}>
              <Text style={styles.modalHint}>
                Üýtgeşmeler ýatda awtomatik saklanar.
              </Text>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  screenContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
  },

  // Loading

  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingLogo: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
  },

  loadingIndicator: {
    marginBottom: 12,
  },

  loadingText: {
    color: COLORS.text,
    fontSize: 14,
  },

  // Header

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 22,
  },

  eyebrow: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
    marginBottom: 7,
  },

  heading: {
    color: COLORS.title,
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.8,
  },

  headerSubtitle: {
    color: COLORS.text,
    fontSize: 13,
    marginTop: 5,
  },

  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 15,
    height: 42,
    borderRadius: 12,
  },

  addButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "700",
  },

  // Search

  searchBox: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    paddingHorizontal: 14,
    gap: 10,
    marginBottom: 17,
  },

  searchInput: {
    flex: 1,
    height: "100%",
    color: COLORS.title,
    fontSize: 14,
  },

  // Categories

  categoryScroll: {
    maxHeight: 39,
    marginBottom: 22,
  },

  categoryList: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingRight: 10,
  },

  categoryChip: {
    paddingHorizontal: 15,
    height: 35,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  categoryChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  categoryChipText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "600",
  },

  categoryChipTextActive: {
    color: COLORS.white,
  },

  // List header

  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },

  listHeaderTitle: {
    color: COLORS.title,
    fontSize: 15,
    fontWeight: "800",
  },

  listCount: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: "600",
  },

  // Note cards

  listContent: {
    paddingBottom: 24,
  },

  noteCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 15,
    marginBottom: 11,
  },

  noteTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 13,
  },

  noteCategory: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  categoryDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
  },

  noteCategoryText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: "700",
  },

  noteDate: {
    color: COLORS.muted,
    fontSize: 11,
  },

  noteContent: {
    paddingBottom: 14,
  },

  noteTitle: {
    color: COLORS.title,
    fontSize: 16,
    fontWeight: "750",
    lineHeight: 22,
    marginBottom: 5,
  },

  completedNoteTitle: {
    color: COLORS.muted,
    textDecorationLine: "line-through",
  },

  noteDescription: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 20,
  },

  noteFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  noteAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  noteActionText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "600",
  },

  noteRightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  iconButton: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },

  // Empty state

  emptyListContent: {
    flexGrow: 1,
  },

  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 25,
    paddingBottom: 60,
  },

  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 17,
  },

  emptyTitle: {
    color: COLORS.title,
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 7,
  },

  emptyDescription: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    maxWidth: 270,
  },

  emptyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 11,
    marginTop: 19,
  },

  emptyButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "700",
  },

  // Bottom navigation

  navBar: {
    height: 65,
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 5 : 7,
  },

  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    position: "relative",
  },

  navLabel: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: "600",
  },

  navLabelActive: {
    color: COLORS.primary,
    fontWeight: "800",
  },

  navIndicator: {
    position: "absolute",
    top: -8,
    width: 25,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },

  // Modal

  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },

  modalKeyboard: {
    flex: 1,
    paddingHorizontal: 20,
  },

  modalHeader: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  modalCancel: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "600",
  },

  modalHeading: {
    color: COLORS.title,
    fontSize: 15,
    fontWeight: "800",
  },

  modalSave: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: "800",
  },

  modalScroll: {
    flex: 1,
  },

  inputLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginTop: 25,
    marginBottom: 12,
  },

  modalCategoryList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  modalCategory: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: COLORS.surfaceSecondary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  modalCategoryActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },

  modalCategoryText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "600",
  },

  modalCategoryTextActive: {
    color: COLORS.primary,
    fontWeight: "800",
  },

  titleInput: {
    color: COLORS.title,
    fontSize: 22,
    fontWeight: "750",
    paddingVertical: 10,
  },

  inputDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },

  contentLabel: {
    marginTop: 22,
  },

  contentInput: {
    color: COLORS.title,
    fontSize: 15,
    lineHeight: 25,
    minHeight: 220,
    paddingTop: 5,
  },

  modalBottom: {
    minHeight: 45,
    justifyContent: "center",
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },

  modalHint: {
    color: COLORS.muted,
    fontSize: 11,
    textAlign: "center",
  },
});
