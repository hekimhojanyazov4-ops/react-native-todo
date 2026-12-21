import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  ActivityIndicator,
  Animated,
  AppState,
  Easing,
  FlatList,
  Keyboard,
  PanResponder,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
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
import { NoteCard } from "./src/components/NoteCard";
import { NoteDraft, NoteEditorModal } from "./src/components/NoteEditorModal";
import { SaveButton, SaveStatus } from "./src/components/SaveButton";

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

const TAB_TRANSITION_DURATION = 175;
const SWIPE_ACTIVATION_DX = 10;
const SWIPE_DIRECTION_RATIO = 1.35;
const SWIPE_PROGRESS_THRESHOLD = 0.18;
const SWIPE_VELOCITY_THRESHOLD = 0.25;
const SAVE_DEBOUNCE_MS = 200;
const SAVE_TOAST_DURATION_MS = 1800;

type CategoryFilter = "Ählisi" | CategoryType;

const noteKeyExtractor = (item: NoteItem) => item.id;

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const createId = (): string => {
  return `${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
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
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  // Separate queues prevent older storage writes
  // from overwriting newer data.
  const isMountedRef = useRef(true);
  const notesRef = useRef<NoteItem[]>(notes);
  const tasksRef = useRef<TaskItem[]>(tasks);
  const notesSaveQueue = useRef<Promise<void>>(Promise.resolve());
  const tasksSaveQueue = useRef<Promise<void>>(Promise.resolve());
  const lastPersistedNotesRef = useRef<NoteItem[] | null>(null);
  const lastPersistedTasksRef = useRef<TaskItem[] | null>(null);
  const pendingNotesRef = useRef<NoteItem[] | null>(null);
  const pendingTasksRef = useRef<TaskItem[] | null>(null);
  const notesSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tasksSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastTranslateY = useRef(new Animated.Value(12)).current;

  // Page transition & swipe gesture state (both screens stay mounted)
  const { width: screenWidth } = useWindowDimensions();
  const slideDistance = Math.round(Math.min(110, Math.max(64, screenWidth * 0.28)));
  const dragSpan = Math.max(200, screenWidth * 0.65);

  const activeTabRef = useRef<TabRoute>(activeTab);
  const dragSpanRef = useRef(dragSpan);
  const dragStartProgressRef = useRef(0);
  const activeTransitionRef = useRef<Animated.CompositeAnimation | null>(null);
  const tabProgress = useRef(new Animated.Value(0)).current;
  const notesListOpacity = useRef(new Animated.Value(1)).current;
  const notesListTranslateY = useRef(new Animated.Value(0)).current;
  const hasMountedCategoryRef = useRef(false);

  useEffect(() => {
    dragSpanRef.current = dragSpan;
  }, [dragSpan]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    if (!hasMountedCategoryRef.current) {
      hasMountedCategoryRef.current = true;
      return;
    }

    notesListOpacity.stopAnimation();
    notesListTranslateY.stopAnimation();

    notesListOpacity.setValue(0.35);
    notesListTranslateY.setValue(5);

    const anim = Animated.parallel([
      Animated.timing(notesListOpacity, {
        toValue: 1,
        duration: 145,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(notesListTranslateY, {
        toValue: 0,
        duration: 145,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    anim.start();

    return () => {
      anim.stop();
    };
  }, [selectedCategory, notesListOpacity, notesListTranslateY]);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      activeTransitionRef.current?.stop();
      if (saveFeedbackTimerRef.current) {
        clearTimeout(saveFeedbackTimerRef.current);
      }
    };
  }, []);

  const navIndicatorNotesX = screenWidth / 4 - 14;
  const navIndicatorTasksX = (screenWidth * 3) / 4 - 14;

  const {
    notesOpacity,
    tasksOpacity,
    notesTranslateX,
    tasksTranslateX,
    navIndicatorTranslateX,
  } = useMemo(
    () => ({
      notesOpacity: tabProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [1, 0],
        extrapolate: "clamp",
      }),
      tasksOpacity: tabProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, 1],
        extrapolate: "clamp",
      }),
      notesTranslateX: tabProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -slideDistance],
        extrapolate: "clamp",
      }),
      tasksTranslateX: tabProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [slideDistance, 0],
        extrapolate: "clamp",
      }),
      navIndicatorTranslateX: tabProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [navIndicatorNotesX, navIndicatorTasksX],
        extrapolate: "clamp",
      }),
    }),
    [tabProgress, slideDistance, navIndicatorNotesX, navIndicatorTasksX],
  );

  // ------------------------------------------------
  // TAB TRANSITION & SWIPE GESTURE
  // ------------------------------------------------

  const animateToTab = useCallback(
    (targetTab: TabRoute, velocity?: number) => {
      const toValue = targetTab === "tasks" ? 1 : 0;
      const didChange = activeTabRef.current !== targetTab;

      activeTransitionRef.current?.stop();

      if (didChange) {
        Keyboard.dismiss();
        activeTabRef.current = targetTab;
        setActiveTab(targetTab);
      }

      const animation =
        velocity !== undefined
          ? Animated.spring(tabProgress, {
              toValue,
              velocity,
              stiffness: 360,
              damping: 34,
              mass: 0.9,
              overshootClamping: true,
              useNativeDriver: true,
            })
          : Animated.timing(tabProgress, {
              toValue,
              duration: TAB_TRANSITION_DURATION,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            });

      activeTransitionRef.current = animation;
      animation.start(() => {
        if (activeTransitionRef.current === animation) {
          activeTransitionRef.current = null;
        }
      });
    },
    [tabProgress],
  );

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gestureState) => {
        const { dx, dy } = gestureState;
        const isHorizontal = Math.abs(dx) > Math.abs(dy) * SWIPE_DIRECTION_RATIO;

        if (!isHorizontal) return false;

        if (activeTabRef.current === "notes") {
          return dx < -SWIPE_ACTIVATION_DX;
        }

        return dx > SWIPE_ACTIVATION_DX;
      },

      onPanResponderTerminationRequest: () => true,

      onPanResponderGrant: () => {
        dragStartProgressRef.current = activeTabRef.current === "tasks" ? 1 : 0;
        activeTransitionRef.current?.stop();
        activeTransitionRef.current = null;
        tabProgress.stopAnimation((value) => {
          dragStartProgressRef.current = value;
        });
      },

      onPanResponderMove: (_event, gestureState) => {
        const nextProgress = Math.max(
          0,
          Math.min(1, dragStartProgressRef.current - gestureState.dx / dragSpanRef.current),
        );
        tabProgress.setValue(nextProgress);
      },

      onPanResponderRelease: (_event, gestureState) => {
        const { dx, vx } = gestureState;
        const currentTab = activeTabRef.current;
        const span = dragSpanRef.current;
        const progress = Math.max(
          0,
          Math.min(1, dragStartProgressRef.current - dx / span),
        );
        const springVelocity = -vx / span;

        if (currentTab === "notes") {
          const shouldGoToTasks =
            progress > SWIPE_PROGRESS_THRESHOLD ||
            vx < -SWIPE_VELOCITY_THRESHOLD;
          animateToTab(shouldGoToTasks ? "tasks" : "notes", springVelocity);
          return;
        }

        const shouldGoToNotes =
          progress < 1 - SWIPE_PROGRESS_THRESHOLD ||
          vx > SWIPE_VELOCITY_THRESHOLD;
        animateToTab(shouldGoToNotes ? "notes" : "tasks", springVelocity);
      },

      onPanResponderTerminate: () => {
        animateToTab(activeTabRef.current, 0);
      },
    }),
  ).current;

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

        lastPersistedNotesRef.current = loadedNotes;
        lastPersistedTasksRef.current = loadedTasks;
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
  // SAVE DATA (DEBOUNCED + FLUSH ON BACKGROUND)
  // ------------------------------------------------

  const flushNotesSave = useCallback(() => {
    if (notesSaveTimerRef.current) {
      clearTimeout(notesSaveTimerRef.current);
      notesSaveTimerRef.current = null;
    }

    const snapshot = pendingNotesRef.current;
    if (!snapshot) return;
    pendingNotesRef.current = null;

    notesSaveQueue.current = notesSaveQueue.current
      .catch(() => undefined)
      .then(async () => {
        const saved = await saveNotes(snapshot);
        if (!saved) {
          console.warn("Notes could not be saved.");
        }
      })
      .catch((error) => {
        console.warn("Notes could not be saved:", error);
      });
  }, []);

  const flushTasksSave = useCallback(() => {
    if (tasksSaveTimerRef.current) {
      clearTimeout(tasksSaveTimerRef.current);
      tasksSaveTimerRef.current = null;
    }

    const snapshot = pendingTasksRef.current;
    if (!snapshot) return;
    pendingTasksRef.current = null;

    tasksSaveQueue.current = tasksSaveQueue.current
      .catch(() => undefined)
      .then(async () => {
        const saved = await saveTasks(snapshot);
        if (!saved) {
          console.warn("Tasks could not be saved.");
        }
      })
      .catch((error) => {
        console.warn("Tasks could not be saved:", error);
      });
  }, []);

  useEffect(() => {
    if (!isLoaded || notes === lastPersistedNotesRef.current) return;

    lastPersistedNotesRef.current = notes;
    pendingNotesRef.current = notes;

    if (notesSaveTimerRef.current) {
      clearTimeout(notesSaveTimerRef.current);
    }

    notesSaveTimerRef.current = setTimeout(flushNotesSave, SAVE_DEBOUNCE_MS);
  }, [notes, isLoaded, flushNotesSave]);

  useEffect(() => {
    if (!isLoaded || tasks === lastPersistedTasksRef.current) return;

    lastPersistedTasksRef.current = tasks;
    pendingTasksRef.current = tasks;

    if (tasksSaveTimerRef.current) {
      clearTimeout(tasksSaveTimerRef.current);
    }

    tasksSaveTimerRef.current = setTimeout(flushTasksSave, SAVE_DEBOUNCE_MS);
  }, [tasks, isLoaded, flushTasksSave]);

  const showSaveToast = useCallback(
    (nextStatus: "saved" | "error") => {
      if (!isMountedRef.current) return;

      if (saveFeedbackTimerRef.current) {
        clearTimeout(saveFeedbackTimerRef.current);
      }

      setSaveStatus(nextStatus);
      toastOpacity.stopAnimation();
      toastTranslateY.stopAnimation();
      toastOpacity.setValue(0);
      toastTranslateY.setValue(12);

      Animated.parallel([
        Animated.timing(toastOpacity, {
          toValue: 1,
          duration: 160,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(toastTranslateY, {
          toValue: 0,
          duration: 160,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();

      saveFeedbackTimerRef.current = setTimeout(() => {
        Animated.parallel([
          Animated.timing(toastOpacity, {
            toValue: 0,
            duration: 160,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(toastTranslateY, {
            toValue: 10,
            duration: 160,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start(({ finished }) => {
          if (finished && isMountedRef.current) {
            setSaveStatus("idle");
          }
        });
      }, SAVE_TOAST_DURATION_MS);
    },
    [toastOpacity, toastTranslateY],
  );

  const handleSaveAll = useCallback(async () => {
    if (notesSaveTimerRef.current) {
      clearTimeout(notesSaveTimerRef.current);
      notesSaveTimerRef.current = null;
    }

    if (tasksSaveTimerRef.current) {
      clearTimeout(tasksSaveTimerRef.current);
      tasksSaveTimerRef.current = null;
    }

    pendingNotesRef.current = null;
    pendingTasksRef.current = null;

    const notesSnapshot = notesRef.current;
    const tasksSnapshot = tasksRef.current;
    lastPersistedNotesRef.current = notesSnapshot;
    lastPersistedTasksRef.current = tasksSnapshot;

    setSaveStatus("saving");

    const notesWrite = new Promise<boolean>((resolve) => {
      notesSaveQueue.current = notesSaveQueue.current
        .catch(() => undefined)
        .then(async () => {
          const saved = await saveNotes(notesSnapshot);
          if (!saved) {
            console.warn("Notes could not be saved.");
          }
          resolve(saved);
        })
        .catch((error) => {
          console.warn("Notes could not be saved:", error);
          resolve(false);
        });
    });

    const tasksWrite = new Promise<boolean>((resolve) => {
      tasksSaveQueue.current = tasksSaveQueue.current
        .catch(() => undefined)
        .then(async () => {
          const saved = await saveTasks(tasksSnapshot);
          if (!saved) {
            console.warn("Tasks could not be saved.");
          }
          resolve(saved);
        })
        .catch((error) => {
          console.warn("Tasks could not be saved:", error);
          resolve(false);
        });
    });

    const [notesSaved, tasksSaved] = await Promise.all([
      notesWrite,
      tasksWrite,
    ]);

    showSaveToast(notesSaved && tasksSaved ? "saved" : "error");
  }, [showSaveToast]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "background" || nextState === "inactive") {
        flushNotesSave();
        flushTasksSave();
      }
    });

    return () => {
      subscription.remove();
      flushNotesSave();
      flushTasksSave();
    };
  }, [flushNotesSave, flushTasksSave]);

  // ------------------------------------------------
  // NOTE MODAL
  // ------------------------------------------------

  const closeNoteModal = useCallback(() => {
    setModalVisible(false);
    setEditingNote(null);
  }, []);

  const openNewNoteModal = useCallback(() => {
    setEditingNote(null);
    setModalVisible(true);
  }, []);

  const openEditModal = useCallback((note: NoteItem) => {
    setEditingNote(note);
    setModalVisible(true);
  }, []);

  const defaultNoteCategory: CategoryType =
    selectedCategory === "Ählisi" ? "Umumy" : selectedCategory;

  const handleSaveNote = useCallback(
    ({ title, content, category }: NoteDraft) => {
      const cleanTitle = title.trim();
      const cleanContent = content.trim();

      if (!cleanTitle && !cleanContent) {
        closeNoteModal();
        return;
      }

      const now = Date.now();

      if (editingNote) {
        const targetId = editingNote.id;

        setNotes((previousNotes) =>
          previousNotes.map((note) =>
            note.id === targetId
              ? {
                  ...note,
                  title: cleanTitle || "Atsyz bellik",
                  content: cleanContent,
                  category,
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
          category,
          completed: false,
          updatedAt: now,
        };

        setNotes((previousNotes) => [newNote, ...previousNotes]);
      }

      closeNoteModal();
    },
    [editingNote, closeNoteModal],
  );

  // ------------------------------------------------
  // NOTE ACTIONS
  // ------------------------------------------------

  const handleToggleNoteComplete = useCallback((id: string) => {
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
  }, []);

  const handleDeleteNote = useCallback((id: string) => {
    setNotes((previousNotes) => previousNotes.filter((note) => note.id !== id));
  }, []);

  // ------------------------------------------------
  // FILTER NOTES
  // ------------------------------------------------

  const trimmedSearchQuery = searchQuery.trim();

  const filteredNotes = useMemo(() => {
    const query = trimmedSearchQuery.toLocaleLowerCase();

    if (selectedCategory === "Ählisi" && !query) {
      return notes;
    }

    return notes.filter((note) => {
      if (selectedCategory !== "Ählisi" && note.category !== selectedCategory) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        note.title.toLocaleLowerCase().includes(query) ||
        note.content.toLocaleLowerCase().includes(query)
      );
    });
  }, [notes, trimmedSearchQuery, selectedCategory]);

  // ------------------------------------------------
  // TASK ACTIONS
  // ------------------------------------------------

  const handleAddTask = useCallback((title: string) => {
    const cleanTitle = title.trim();

    if (!cleanTitle) return;

    const newTask: TaskItem = {
      id: createId(),
      title: cleanTitle,
      completed: false,
      createdAt: Date.now(),
    };

    setTasks((previousTasks) => [newTask, ...previousTasks]);
  }, []);

  const handleToggleTask = useCallback((id: string) => {
    setTasks((previousTasks) =>
      previousTasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  }, []);

  const handleDeleteTask = useCallback((id: string) => {
    setTasks((previousTasks) => previousTasks.filter((task) => task.id !== id));
  }, []);

  const renderNote = useCallback(
    ({ item }: { item: NoteItem }) => (
      <NoteCard
        item={item}
        onEdit={openEditModal}
        onToggleComplete={handleToggleNoteComplete}
        onDelete={handleDeleteNote}
      />
    ),
    [openEditModal, handleToggleNoteComplete, handleDeleteNote],
  );

  const hasSearch = trimmedSearchQuery.length > 0;

  const emptyNotesState = useMemo(
    () => (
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
          <Pressable
            style={({ pressed }) => [
              styles.emptyButton,
              pressed && styles.pressedScale,
            ]}
            onPress={openNewNoteModal}
          >
            <Ionicons name="add" size={18} color={COLORS.white} />

            <Text style={styles.emptyButtonText}>Täze bellik</Text>
          </Pressable>
        )}
      </View>
    ),
    [hasSearch, openNewNoteModal],
  );

  const handleSelectNotesTab = useCallback(
    () => animateToTab("notes"),
    [animateToTab],
  );
  const handleSelectTasksTab = useCallback(
    () => animateToTab("tasks"),
    [animateToTab],
  );

  // ------------------------------------------------
  // NOTES SCREEN (MEMOIZED SO TAB SWITCHES SKIP RE-RENDER)
  // ------------------------------------------------

  const notesScreenContent = useMemo(
    () => (
      <>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>ŞAHSY IŞGIŇI GURAMA</Text>

            <Text style={styles.heading}>Bellikler</Text>

            <Text style={styles.headerSubtitle}>
              Pikirleriňi bir ýerde jemle.
            </Text>
          </View>

          <View style={styles.headerActions}>
            <SaveButton status={saveStatus} onPress={handleSaveAll} />

            <Pressable
              style={({ pressed }) => [
                styles.addButton,
                pressed && styles.pressedScale,
              ]}
              onPress={openNewNoteModal}
            >
              <Ionicons name="add" size={21} color={COLORS.white} />

              <Text style={styles.addButtonText}>Täze</Text>
            </Pressable>
          </View>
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
                style={({ pressed }) => [
                  styles.categoryChip,
                  isActive && styles.categoryChipActive,
                  pressed && styles.pressedChip,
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

        <Animated.View
          style={[
            styles.notesListWrapper,
            {
              opacity: notesListOpacity,
              transform: [{ translateY: notesListTranslateY }],
            },
          ]}
        >
          <FlatList
            data={filteredNotes}
            keyExtractor={noteKeyExtractor}
            renderItem={renderNote}
            ListEmptyComponent={emptyNotesState}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.listContent,
              filteredNotes.length === 0 && styles.emptyListContent,
            ]}
            initialNumToRender={8}
            maxToRenderPerBatch={8}
            windowSize={7}
            removeClippedSubviews={Platform.OS === "android"}
          />
        </Animated.View>
      </>
    ),
    [
      filteredNotes,
      searchQuery,
      selectedCategory,
      renderNote,
      emptyNotesState,
      openNewNoteModal,
      notesListOpacity,
      notesListTranslateY,
      saveStatus,
      handleSaveAll,
    ],
  );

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
  // MAIN UI
  // ------------------------------------------------

  const isNotesActive = activeTab === "notes";

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <View style={styles.screenViewport} {...panResponder.panHandlers}>
        <Animated.View
          pointerEvents={isNotesActive ? "auto" : "none"}
          accessibilityElementsHidden={!isNotesActive}
          importantForAccessibility={
            isNotesActive ? "auto" : "no-hide-descendants"
          }
          style={[
            styles.pageLayer,
            isNotesActive ? styles.activeLayer : styles.inactiveLayer,
            {
              opacity: notesOpacity,
              transform: [{ translateX: notesTranslateX }],
            },
          ]}
        >
          {notesScreenContent}
        </Animated.View>

        <Animated.View
          pointerEvents={!isNotesActive ? "auto" : "none"}
          accessibilityElementsHidden={isNotesActive}
          importantForAccessibility={
            !isNotesActive ? "auto" : "no-hide-descendants"
          }
          style={[
            styles.pageLayer,
            !isNotesActive ? styles.activeLayer : styles.inactiveLayer,
            {
              opacity: tasksOpacity,
              transform: [{ translateX: tasksTranslateX }],
            },
          ]}
        >
          <TasksView
            tasks={tasks}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onDeleteTask={handleDeleteTask}
            saveStatus={saveStatus}
            onSaveAll={handleSaveAll}
          />
        </Animated.View>

        {(saveStatus === "saved" || saveStatus === "error") && (
          <Animated.View
            pointerEvents="none"
            accessibilityLiveRegion="polite"
            style={[
              styles.saveToast,
              saveStatus === "error" && styles.saveToastError,
              {
                opacity: toastOpacity,
                transform: [{ translateY: toastTranslateY }],
              },
            ]}
          >
            <Ionicons
              name={
                saveStatus === "error"
                  ? "alert-circle-outline"
                  : "checkmark-circle-outline"
              }
              size={17}
              color={saveStatus === "error" ? COLORS.danger : COLORS.primary}
            />

            <Text
              style={[
                styles.saveToastText,
                saveStatus === "error" && styles.saveToastTextError,
              ]}
            >
              {saveStatus === "error"
                ? "Ýatda saklamakda ýalňyşlyk"
                : "Bellikler we ýumuşlar saklandy"}
            </Text>
          </Animated.View>
        )}
      </View>

      {/* Bottom navigation */}

      <View style={styles.navBar}>
        <Animated.View
          style={[
            styles.navIndicator,
            { transform: [{ translateX: navIndicatorTranslateX }] },
          ]}
        />

        <Pressable
          style={({ pressed }) => [
            styles.navItem,
            pressed && styles.pressedNav,
          ]}
          onPress={handleSelectNotesTab}
        >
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
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.navItem,
            pressed && styles.pressedNav,
          ]}
          onPress={handleSelectTasksTab}
        >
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
        </Pressable>
      </View>

      {/* Note editor modal */}

      <NoteEditorModal
        visible={modalVisible}
        editingNote={editingNote}
        defaultCategory={defaultNoteCategory}
        onSave={handleSaveNote}
        onClose={closeNoteModal}
      />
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

  screenViewport: {
    flex: 1,
    overflow: "hidden",
    position: "relative",
  },

  pageLayer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    paddingHorizontal: 20,
    paddingTop: 14,
  },

  activeLayer: {
    zIndex: 1,
  },

  inactiveLayer: {
    zIndex: 0,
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

  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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

  notesListWrapper: {
    flex: 1,
  },

  listContent: {
    paddingBottom: 24,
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
    position: "relative",
  },

  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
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
    top: -1,
    left: 0,
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },

  pressedScale: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },

  pressedChip: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },

  pressedNav: {
    opacity: 0.65,
    transform: [{ scale: 0.94 }],
  },

  saveToast: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 14,
    zIndex: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },

  saveToastError: {
    backgroundColor: "#F9EEEE",
    borderColor: COLORS.danger,
  },

  saveToastText: {
    color: COLORS.primaryDark,
    fontSize: 13,
    fontWeight: "700",
  },

  saveToastTextError: {
    color: COLORS.danger,
  },
});
