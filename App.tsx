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
  AppSettings,
  CATEGORIES,
  CategoryType,
  LanguageCode,
  NoteItem,
  SecretVaultData,
  TabRoute,
  TaskItem,
  ThemeMode,
} from "./src/types/todo";

import {
  changeEncryptedVaultPassword,
  DEFAULT_SETTINGS,
  hasEncryptedVault,
  loadNotes,
  loadSettings,
  loadTasks,
  saveEncryptedVault,
  saveNotes,
  saveSettings,
  saveTasks,
  setupEncryptedVault,
  unlockEncryptedVault,
} from "./src/storage/todoStorage";

import { THEMES } from "./src/theme/themes";
import { TRANSLATIONS } from "./src/i18n/translations";
import { VaultKeys } from "./src/utils/crypto";
import { TasksView } from "./src/components/TasksView";
import { NoteCard } from "./src/components/NoteCard";
import { NoteDraft, NoteEditorModal } from "./src/components/NoteEditorModal";
import { SaveButton, SaveStatus } from "./src/components/SaveButton";
import { SettingsView } from "./src/components/SettingsView";
import { VaultAuthModal, VaultAuthMode } from "./src/components/VaultAuthModal";
import { SecretVaultModal } from "./src/components/SecretVaultModal";

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const TABS: TabRoute[] = ["notes", "tasks", "settings"];
const TAB_INDEX: Record<TabRoute, number> = {
  notes: 0,
  tasks: 1,
  settings: 2,
};

const FILTER_CATEGORIES = ["Ählisi", ...CATEGORIES] as const;
type CategoryFilter = "Ählisi" | CategoryType;

const TAB_TRANSITION_DURATION = 180;
const SWIPE_ACTIVATION_DX = 12;
const SWIPE_DIRECTION_RATIO = 1.35;
const SWIPE_PROGRESS_THRESHOLD = 0.22;
const SWIPE_VELOCITY_THRESHOLD = 0.28;

const PULL_ZONE_MAX_Y = 250;
const PULL_ACTIVATION_DY = 14;
const PULL_TRIGGER_DY = 78;
const PULL_MAX_VISUAL_DY = 112;

const SAVE_DEBOUNCE_MS = 200;
const TOAST_DURATION_MS = 1900;

const EMPTY_VAULT_DATA: SecretVaultData = { notes: [], tasks: [] };

const noteKeyExtractor = (item: NoteItem) => item.id;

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
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("Ählisi");

  // Note modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);

  // Save feedback state
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastKind, setToastKind] = useState<"success" | "error">("success");

  // Secret Vault state
  const [vaultConfigured, setVaultConfigured] = useState(false);
  const [vaultAuthVisible, setVaultAuthVisible] = useState(false);
  const [vaultAuthMode, setVaultAuthMode] = useState<VaultAuthMode>("unlock");
  const [vaultOpen, setVaultOpen] = useState(false);
  const [vaultData, setVaultData] = useState<SecretVaultData>(EMPTY_VAULT_DATA);
  const [vaultSaveStatus, setVaultSaveStatus] = useState<SaveStatus>("idle");
  const [isPullReady, setIsPullReady] = useState(false);

  const theme = THEMES[settings.theme];
  const t = TRANSLATIONS[settings.language];

  // Refs for persistence & gestures
  const isMountedRef = useRef(true);
  const notesRef = useRef<NoteItem[]>(notes);
  const tasksRef = useRef<TaskItem[]>(tasks);
  const vaultDataRef = useRef<SecretVaultData>(vaultData);
  const vaultKeysRef = useRef<VaultKeys | null>(null);
  const vaultConfiguredRef = useRef(false);

  const notesSaveQueue = useRef<Promise<void>>(Promise.resolve());
  const tasksSaveQueue = useRef<Promise<void>>(Promise.resolve());
  const vaultSaveQueue = useRef<Promise<void>>(Promise.resolve());
  const lastPersistedNotesRef = useRef<NoteItem[] | null>(null);
  const lastPersistedTasksRef = useRef<TaskItem[] | null>(null);
  const pendingNotesRef = useRef<NoteItem[] | null>(null);
  const pendingTasksRef = useRef<TaskItem[] | null>(null);
  const notesSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tasksSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const vaultSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const vaultSaveTimerUiRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  // Animations
  const { width: screenWidth } = useWindowDimensions();
  const slideDistance = Math.round(
    Math.min(96, Math.max(54, screenWidth * 0.24)),
  );
  const dragSpan = Math.max(200, screenWidth * 0.65);

  const activeTabRef = useRef<TabRoute>(activeTab);
  const dragSpanRef = useRef(dragSpan);
  const dragStartProgressRef = useRef(0);
  const activeTransitionRef = useRef<Animated.CompositeAnimation | null>(null);
  const tabProgress = useRef(new Animated.Value(0)).current;

  const pullY = useRef(new Animated.Value(0)).current;
  const pullReadyRef = useRef(false);
  const activeGestureModeRef = useRef<"none" | "horizontal" | "pull">("none");

  const themeFlashOpacity = useRef(new Animated.Value(1)).current;
  const notesListOpacity = useRef(new Animated.Value(1)).current;
  const notesListTranslateY = useRef(new Animated.Value(0)).current;
  const hasMountedCategoryRef = useRef(false);

  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastTranslateY = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    dragSpanRef.current = dragSpan;
  }, [dragSpan]);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  useEffect(() => {
    vaultDataRef.current = vaultData;
  }, [vaultData]);

  useEffect(() => {
    vaultConfiguredRef.current = vaultConfigured;
  }, [vaultConfigured]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      activeTransitionRef.current?.stop();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (vaultSaveTimerUiRef.current)
        clearTimeout(vaultSaveTimerUiRef.current);
    };
  }, []);

  // Category switch subtle fade-in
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

  // ------------------------------------------------
  // TOAST FEEDBACK
  // ------------------------------------------------

  const showToast = useCallback(
    (message: string, kind: "success" | "error" = "success") => {
      if (!isMountedRef.current) return;
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);

      setToastMessage(message);
      setToastKind(kind);

      toastOpacity.stopAnimation();
      toastTranslateY.stopAnimation();
      toastOpacity.setValue(0);
      toastTranslateY.setValue(14);

      Animated.parallel([
        Animated.timing(toastOpacity, {
          toValue: 1,
          duration: 155,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(toastTranslateY, {
          toValue: 0,
          duration: 155,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();

      toastTimerRef.current = setTimeout(() => {
        Animated.parallel([
          Animated.timing(toastOpacity, {
            toValue: 0,
            duration: 160,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(toastTranslateY, {
            toValue: 12,
            duration: 160,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start(({ finished }) => {
          if (finished && isMountedRef.current) {
            setToastMessage(null);
            setSaveStatus((prev) =>
              prev === "saved" || prev === "error" ? "idle" : prev,
            );
          }
        });
      }, TOAST_DURATION_MS);
    },
    [toastOpacity, toastTranslateY],
  );

  // ------------------------------------------------
  // SECRET VAULT AUTH TRIGGERS
  // ------------------------------------------------

  const openVaultAuth = useCallback((forcedMode?: VaultAuthMode) => {
    Keyboard.dismiss();
    const nextMode: VaultAuthMode =
      forcedMode ?? (vaultConfiguredRef.current ? "unlock" : "setup");
    setVaultAuthMode(nextMode);
    setVaultAuthVisible(true);
  }, []);

  const handleOpenVaultFromSettings = useCallback(() => {
    openVaultAuth();
  }, [openVaultAuth]);

  const handleChangeVaultPassFromSettings = useCallback(() => {
    openVaultAuth("change");
  }, [openVaultAuth]);

  // ------------------------------------------------
  // 3-TAB TRANSITIONS & COMBINED GESTURES
  // (Horizontal swipe = tabs, Pull-down from top = Secret Vault)
  // ------------------------------------------------

  const animateToTab = useCallback(
    (targetTab: TabRoute, velocity?: number) => {
      const toValue = TAB_INDEX[targetTab];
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
              stiffness: 350,
              damping: 33,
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

  const resetPullIndicator = useCallback(() => {
    pullReadyRef.current = false;
    setIsPullReady(false);
    Animated.spring(pullY, {
      toValue: 0,
      stiffness: 360,
      damping: 30,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }, [pullY]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (event, gestureState) => {
        const { dx, dy } = gestureState;
        const absDx = Math.abs(dx);
        const absDy = Math.abs(dy);

        // 1. Pull down from top area to enter Secret Vault
        const startedNearTop = event.nativeEvent.pageY - dy < PULL_ZONE_MAX_Y;
        if (
          startedNearTop &&
          dy > PULL_ACTIVATION_DY &&
          absDy > absDx * 1.4
        ) {
          activeGestureModeRef.current = "pull";
          return true;
        }

        // 2. Horizontal swipe between 3 tabs
        if (absDx > SWIPE_ACTIVATION_DX && absDx > absDy * SWIPE_DIRECTION_RATIO) {
          const currentIdx = TAB_INDEX[activeTabRef.current];
          const canSwipeLeft = currentIdx < TABS.length - 1 && dx < 0;
          const canSwipeRight = currentIdx > 0 && dx > 0;

          if (canSwipeLeft || canSwipeRight) {
            activeGestureModeRef.current = "horizontal";
            return true;
          }
        }

        return false;
      },

      onPanResponderTerminationRequest: () => true,

      onPanResponderGrant: () => {
        if (activeGestureModeRef.current === "pull") {
          pullY.stopAnimation();
          return;
        }

        dragStartProgressRef.current = TAB_INDEX[activeTabRef.current];
        activeTransitionRef.current?.stop();
        activeTransitionRef.current = null;
        tabProgress.stopAnimation((value) => {
          dragStartProgressRef.current = value;
        });
      },

      onPanResponderMove: (_event, gestureState) => {
        if (activeGestureModeRef.current === "pull") {
          const damped = Math.max(
            0,
            Math.min(PULL_MAX_VISUAL_DY, gestureState.dy * 0.72),
          );
          pullY.setValue(damped);

          const ready = gestureState.dy >= PULL_TRIGGER_DY;
          if (ready !== pullReadyRef.current) {
            pullReadyRef.current = ready;
            setIsPullReady(ready);
          }
          return;
        }

        const nextProgress = Math.max(
          0,
          Math.min(
            TABS.length - 1,
            dragStartProgressRef.current -
              gestureState.dx / dragSpanRef.current,
          ),
        );
        tabProgress.setValue(nextProgress);
      },

      onPanResponderRelease: (_event, gestureState) => {
        const mode = activeGestureModeRef.current;
        activeGestureModeRef.current = "none";

        if (mode === "pull") {
          const shouldOpenVault = gestureState.dy >= PULL_TRIGGER_DY;
          resetPullIndicator();
          if (shouldOpenVault) {
            openVaultAuth();
          }
          return;
        }

        const { dx, vx } = gestureState;
        const currentIdx = TAB_INDEX[activeTabRef.current];
        const span = dragSpanRef.current;
        const progress = Math.max(
          0,
          Math.min(TABS.length - 1, dragStartProgressRef.current - dx / span),
        );
        const delta = progress - currentIdx;
        const springVelocity = -vx / span;

        let targetIdx = currentIdx;
        if (
          (delta > SWIPE_PROGRESS_THRESHOLD || vx < -SWIPE_VELOCITY_THRESHOLD) &&
          currentIdx < TABS.length - 1
        ) {
          targetIdx = currentIdx + 1;
        } else if (
          (delta < -SWIPE_PROGRESS_THRESHOLD || vx > SWIPE_VELOCITY_THRESHOLD) &&
          currentIdx > 0
        ) {
          targetIdx = currentIdx - 1;
        }

        animateToTab(TABS[targetIdx], springVelocity);
      },

      onPanResponderTerminate: () => {
        const mode = activeGestureModeRef.current;
        activeGestureModeRef.current = "none";

        if (mode === "pull") {
          resetPullIndicator();
          return;
        }

        animateToTab(activeTabRef.current, 0);
      },
    }),
  ).current;

  const interpolations = useMemo(() => {
    const indicatorWidth = 28;
    const x0 = screenWidth / 6 - indicatorWidth / 2;
    const x1 = screenWidth / 2 - indicatorWidth / 2;
    const x2 = (screenWidth * 5) / 6 - indicatorWidth / 2;

    return {
      notesOpacity: tabProgress.interpolate({
        inputRange: [0, 0.8, 1, 2],
        outputRange: [1, 0.12, 0, 0],
        extrapolate: "clamp",
      }),
      tasksOpacity: tabProgress.interpolate({
        inputRange: [0, 0.2, 1, 1.8, 2],
        outputRange: [0, 0.12, 1, 0.12, 0],
        extrapolate: "clamp",
      }),
      settingsOpacity: tabProgress.interpolate({
        inputRange: [0, 1, 1.2, 2],
        outputRange: [0, 0, 0.12, 1],
        extrapolate: "clamp",
      }),
      notesX: tabProgress.interpolate({
        inputRange: [0, 1, 2],
        outputRange: [0, -slideDistance, -slideDistance],
        extrapolate: "clamp",
      }),
      tasksX: tabProgress.interpolate({
        inputRange: [0, 1, 2],
        outputRange: [slideDistance, 0, -slideDistance],
        extrapolate: "clamp",
      }),
      settingsX: tabProgress.interpolate({
        inputRange: [0, 1, 2],
        outputRange: [slideDistance, slideDistance, 0],
        extrapolate: "clamp",
      }),
      navIndicatorX: tabProgress.interpolate({
        inputRange: [0, 1, 2],
        outputRange: [x0, x1, x2],
        extrapolate: "clamp",
      }),
      pullOpacity: pullY.interpolate({
        inputRange: [0, 14, PULL_TRIGGER_DY],
        outputRange: [0, 0.6, 1],
        extrapolate: "clamp",
      }),
      pullScale: pullY.interpolate({
        inputRange: [0, PULL_TRIGGER_DY, PULL_MAX_VISUAL_DY],
        outputRange: [0.82, 1.0, 1.06],
        extrapolate: "clamp",
      }),
      pullTranslateY: pullY.interpolate({
        inputRange: [0, PULL_MAX_VISUAL_DY],
        outputRange: [-54, 18],
        extrapolate: "clamp",
      }),
    };
  }, [tabProgress, pullY, screenWidth, slideDistance]);

  // ------------------------------------------------
  // LOAD DATA
  // ------------------------------------------------

  useEffect(() => {
    let isMounted = true;

    const initializeApp = async () => {
      try {
        const [loadedNotes, loadedTasks, loadedSettings, configured] =
          await Promise.all([
            loadNotes().catch(() => [] as NoteItem[]),
            loadTasks().catch(() => [] as TaskItem[]),
            loadSettings().catch(() => DEFAULT_SETTINGS),
            hasEncryptedVault().catch(() => false),
          ]);

        if (!isMounted) return;

        lastPersistedNotesRef.current = loadedNotes;
        lastPersistedTasksRef.current = loadedTasks;
        setNotes(loadedNotes);
        setTasks(loadedTasks);
        setSettings(loadedSettings);
        setVaultConfigured(configured);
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
  // SAVE DATA (DEBOUNCED + MANUAL + BACKGROUND FLUSH)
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

  const lockVault = useCallback(() => {
    if (vaultSaveTimerRef.current) {
      clearTimeout(vaultSaveTimerRef.current);
      vaultSaveTimerRef.current = null;
    }

    const keys = vaultKeysRef.current;
    const data = vaultDataRef.current;
    if (keys) {
      vaultSaveQueue.current = vaultSaveQueue.current
        .catch(() => undefined)
        .then(async () => {
          await saveEncryptedVault(keys, data);
        });
    }

    setVaultOpen(false);
    setVaultData(EMPTY_VAULT_DATA);
    setVaultSaveStatus("idle");
    vaultKeysRef.current = null;
  }, []);

  useEffect(() => {
    if (!isLoaded || notes === lastPersistedNotesRef.current) return;

    lastPersistedNotesRef.current = notes;
    pendingNotesRef.current = notes;

    if (notesSaveTimerRef.current) clearTimeout(notesSaveTimerRef.current);
    notesSaveTimerRef.current = setTimeout(flushNotesSave, SAVE_DEBOUNCE_MS);
  }, [notes, isLoaded, flushNotesSave]);

  useEffect(() => {
    if (!isLoaded || tasks === lastPersistedTasksRef.current) return;

    lastPersistedTasksRef.current = tasks;
    pendingTasksRef.current = tasks;

    if (tasksSaveTimerRef.current) clearTimeout(tasksSaveTimerRef.current);
    tasksSaveTimerRef.current = setTimeout(flushTasksSave, SAVE_DEBOUNCE_MS);
  }, [tasks, isLoaded, flushTasksSave]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "background" || nextState === "inactive") {
        flushNotesSave();
        flushTasksSave();
        if (vaultKeysRef.current) {
          lockVault();
        }
      }
    });

    return () => {
      subscription.remove();
      flushNotesSave();
      flushTasksSave();
    };
  }, [flushNotesSave, flushTasksSave, lockVault]);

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
        .then(async () => resolve(await saveNotes(notesSnapshot)))
        .catch(() => resolve(false));
    });

    const tasksWrite = new Promise<boolean>((resolve) => {
      tasksSaveQueue.current = tasksSaveQueue.current
        .catch(() => undefined)
        .then(async () => resolve(await saveTasks(tasksSnapshot)))
        .catch(() => resolve(false));
    });

    const [notesOk, tasksOk] = await Promise.all([notesWrite, tasksWrite]);
    const ok = notesOk && tasksOk;

    setSaveStatus(ok ? "saved" : "error");
    showToast(ok ? t.savedToast : t.saveErrorToast, ok ? "success" : "error");
  }, [showToast, t.savedToast, t.saveErrorToast]);

  // ------------------------------------------------
  // SETTINGS HANDLERS
  // ------------------------------------------------

  const handleChangeTheme = useCallback(
    (mode: ThemeMode) => {
      if (mode === settings.theme) return;

      themeFlashOpacity.setValue(0.84);
      Animated.timing(themeFlashOpacity, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();

      const next: AppSettings = { ...settings, theme: mode };
      setSettings(next);
      void saveSettings(next);
    },
    [settings, themeFlashOpacity],
  );

  const handleChangeLanguage = useCallback(
    (code: LanguageCode) => {
      if (code === settings.language) return;
      const next: AppSettings = { ...settings, language: code };
      setSettings(next);
      void saveSettings(next);
    },
    [settings],
  );

  // ------------------------------------------------
  // SECRET VAULT HANDLERS
  // ------------------------------------------------

  const handleVaultSetup = useCallback(async (password: string) => {
    const result = await setupEncryptedVault(password);
    if (!result) return false;

    vaultKeysRef.current = result.keys;
    setVaultConfigured(true);
    setVaultData(result.data);
    setVaultAuthVisible(false);
    setVaultOpen(true);
    return true;
  }, []);

  const handleVaultUnlock = useCallback(async (password: string) => {
    const result = await unlockEncryptedVault(password);
    if (!result) return false;

    vaultKeysRef.current = result.keys;
    setVaultData(result.data);
    setVaultAuthVisible(false);
    setVaultOpen(true);
    return true;
  }, []);

  const handleVaultPasswordChange = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const result = await changeEncryptedVaultPassword(
        currentPassword,
        newPassword,
      );
      if (!result) return false;

      if (vaultKeysRef.current) {
        vaultKeysRef.current = result.keys;
        setVaultData(result.data);
      }

      setVaultAuthVisible(false);
      showToast(t.vaultPassUpdated, "success");
      return true;
    },
    [showToast, t.vaultPassUpdated],
  );

  const persistVaultNow = useCallback(
    async (showFeedback: boolean) => {
      if (vaultSaveTimerRef.current) {
        clearTimeout(vaultSaveTimerRef.current);
        vaultSaveTimerRef.current = null;
      }

      const keys = vaultKeysRef.current;
      const snapshot = vaultDataRef.current;
      if (!keys) return;

      if (showFeedback) setVaultSaveStatus("saving");

      const ok = await new Promise<boolean>((resolve) => {
        vaultSaveQueue.current = vaultSaveQueue.current
          .catch(() => undefined)
          .then(async () => resolve(await saveEncryptedVault(keys, snapshot)))
          .catch(() => resolve(false));
      });

      if (!showFeedback || !isMountedRef.current) return;

      setVaultSaveStatus(ok ? "saved" : "error");
      showToast(
        ok ? t.vaultSavedToast : t.saveErrorToast,
        ok ? "success" : "error",
      );

      if (vaultSaveTimerUiRef.current)
        clearTimeout(vaultSaveTimerUiRef.current);
      vaultSaveTimerUiRef.current = setTimeout(() => {
        if (isMountedRef.current) setVaultSaveStatus("idle");
      }, TOAST_DURATION_MS);
    },
    [showToast, t.vaultSavedToast, t.saveErrorToast],
  );

  const handleUpdateVaultData = useCallback(
    (updater: (prev: SecretVaultData) => SecretVaultData) => {
      setVaultData((prev) => {
        const next = updater(prev);
        vaultDataRef.current = next;

        if (vaultSaveTimerRef.current) clearTimeout(vaultSaveTimerRef.current);
        vaultSaveTimerRef.current = setTimeout(() => {
          void persistVaultNow(false);
        }, SAVE_DEBOUNCE_MS);

        return next;
      });
    },
    [persistVaultNow],
  );

  const handleSaveVaultManual = useCallback(() => {
    void persistVaultNow(true);
  }, [persistVaultNow]);

  // ------------------------------------------------
  // NOTE MODAL & CRUD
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
        setNotes((prev) =>
          prev.map((note) =>
            note.id === targetId
              ? {
                  ...note,
                  title: cleanTitle || t.untitledNote,
                  content: cleanContent,
                  category,
                  updatedAt: now,
                }
              : note,
          ),
        );
      } else {
        const created: NoteItem = {
          id: createId(),
          title: cleanTitle || t.untitledNote,
          content: cleanContent,
          category,
          completed: false,
          updatedAt: now,
        };
        setNotes((prev) => [created, ...prev]);
      }

      closeNoteModal();
    },
    [editingNote, closeNoteModal, t.untitledNote],
  );

  const handleToggleNoteComplete = useCallback((id: string) => {
    setNotes((prev) =>
      prev.map((note) =>
        note.id === id
          ? { ...note, completed: !note.completed, updatedAt: Date.now() }
          : note,
      ),
    );
  }, []);

  const handleDeleteNote = useCallback((id: string) => {
    setNotes((prev) => prev.filter((note) => note.id !== id));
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
      if (!query) return true;
      return (
        note.title.toLocaleLowerCase().includes(query) ||
        note.content.toLocaleLowerCase().includes(query)
      );
    });
  }, [notes, trimmedSearchQuery, selectedCategory]);

  // ------------------------------------------------
  // TASK HANDLERS
  // ------------------------------------------------

  const handleAddTask = useCallback((title: string) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;

    const created: TaskItem = {
      id: createId(),
      title: cleanTitle,
      completed: false,
      createdAt: Date.now(),
    };
    setTasks((prev) => [created, ...prev]);
  }, []);

  const handleToggleTask = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  }, []);

  const handleDeleteTask = useCallback((id: string) => {
    setTasks((prev) => prev.filter((task) => task.id !== id));
  }, []);

  // ------------------------------------------------
  // LIST RENDERERS
  // ------------------------------------------------

  const renderNote = useCallback(
    ({ item }: { item: NoteItem }) => (
      <NoteCard
        item={item}
        theme={theme}
        t={t}
        onEdit={openEditModal}
        onToggleComplete={handleToggleNoteComplete}
        onDelete={handleDeleteNote}
      />
    ),
    [theme, t, openEditModal, handleToggleNoteComplete, handleDeleteNote],
  );

  const hasSearch = trimmedSearchQuery.length > 0;

  const emptyNotesState = useMemo(
    () => (
      <View style={styles.emptyContainer}>
        <View
          style={[styles.emptyIcon, { backgroundColor: theme.primarySoft }]}
        >
          <Ionicons
            name={hasSearch ? "search-outline" : "sparkles-outline"}
            size={30}
            color={theme.primary}
          />
        </View>

        <Text style={[styles.emptyTitle, { color: theme.title }]}>
          {hasSearch ? t.emptySearchTitle : t.emptyNotesTitle}
        </Text>

        <Text style={[styles.emptyDescription, { color: theme.text }]}>
          {hasSearch ? t.emptySearchDesc : t.emptyNotesDesc}
        </Text>
      </View>
    ),
    [hasSearch, theme, t],
  );

  const handleSelectNotesTab = useCallback(
    () => animateToTab("notes"),
    [animateToTab],
  );
  const handleSelectTasksTab = useCallback(
    () => animateToTab("tasks"),
    [animateToTab],
  );
  const handleSelectSettingsTab = useCallback(
    () => animateToTab("settings"),
    [animateToTab],
  );

  const notesScreenContent = useMemo(
    () => (
      <>
        <View style={styles.header}>
          <View style={styles.headerTextBlock}>
            <Text style={[styles.eyebrow, { color: theme.primary }]}>
              {t.notesEyebrow}
            </Text>
            <Text style={[styles.heading, { color: theme.title }]}>
              {t.notesHeading}
            </Text>
            <Text style={[styles.headerSubtitle, { color: theme.text }]}>
              {t.notesSubtitle}
            </Text>
          </View>

          <View
            style={[styles.headerBadge, { backgroundColor: theme.primarySoft }]}
          >
            <Ionicons name="sparkles" size={20} color={theme.primary} />
          </View>
        </View>

        {/* Search */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={theme.muted} />
          <TextInput
            style={[styles.searchInput, { color: theme.title }]}
            placeholder={t.searchPlaceholder}
            placeholderTextColor={theme.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            autoCorrect={false}
          />
          {!!searchQuery && (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={theme.muted} />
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
            const label =
              category === "Ählisi"
                ? t.allCategories
                : t.categoryLabels[category];

            return (
              <Pressable
                key={category}
                onPress={() => setSelectedCategory(category)}
                style={({ pressed }) => [
                  styles.categoryChip,
                  {
                    backgroundColor: isActive ? theme.primary : theme.surface,
                    borderColor: isActive ? theme.primary : theme.border,
                  },
                  pressed && styles.pressedChip,
                ]}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    { color: isActive ? theme.white : theme.text },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* List heading */}
        <View style={styles.listHeader}>
          <Text style={[styles.listHeaderTitle, { color: theme.title }]}>
            {t.allNotesTitle}
          </Text>
          <View
            style={[styles.countBadge, { backgroundColor: theme.primarySoft }]}
          >
            <Text style={[styles.listCount, { color: theme.primary }]}>
              {filteredNotes.length} {t.countSuffix}
            </Text>
          </View>
        </View>

        {/* Notes list */}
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

        {/* Bottom Ergonomic Action Dock (Save + Prominent New Note FAB) */}
        <View style={styles.bottomActionDock}>
          <SaveButton
            status={saveStatus}
            onPress={handleSaveAll}
            theme={theme}
            variant="pill"
            label={t.saveAllBtn}
            accessibilityLabel={t.saveAllA11y}
          />

          <Pressable
            style={({ pressed }) => [
              styles.primaryFab,
              {
                backgroundColor: theme.primary,
                shadowColor: theme.primary,
              },
              pressed && styles.pressedScale,
            ]}
            onPress={openNewNoteModal}
          >
            <Ionicons name="add" size={22} color={theme.white} />
            <Text style={[styles.primaryFabText, { color: theme.white }]}>
              {t.newNoteBtn}
            </Text>
          </Pressable>
        </View>
      </>
    ),
    [
      theme,
      t,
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
      <SafeAreaView
        style={[
          styles.loadingContainer,
          { backgroundColor: theme.background },
        ]}
      >
        <StatusBar barStyle={theme.statusBarStyle} />
        <View
          style={[styles.loadingLogo, { backgroundColor: theme.primarySoft }]}
        >
          <Ionicons name="sparkles" size={30} color={theme.primary} />
        </View>
        <ActivityIndicator
          size="small"
          color={theme.primary}
          style={styles.loadingIndicator}
        />
        <Text style={[styles.loadingText, { color: theme.text }]}>
          {t.loading}
        </Text>
      </SafeAreaView>
    );
  }

  // ------------------------------------------------
  // MAIN UI
  // ------------------------------------------------

  const isNotesActive = activeTab === "notes";
  const isTasksActive = activeTab === "tasks";
  const isSettingsActive = activeTab === "settings";

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <StatusBar barStyle={theme.statusBarStyle} />

      {/* Subtle ambient background glow orbs */}
      <View
        pointerEvents="none"
        style={[styles.bgGlowTop, { backgroundColor: theme.primaryGlow }]}
      />
      <View
        pointerEvents="none"
        style={[styles.bgGlowSide, { backgroundColor: theme.accentSoft }]}
      />

      {/* Animated pull-down Secret Vault reveal pill */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.pullVaultPill,
          {
            backgroundColor: isPullReady ? theme.vaultPrimary : theme.glass,
            borderColor: theme.vaultBorder,
            shadowColor: theme.vaultPrimary,
            opacity: interpolations.pullOpacity,
            transform: [
              { translateY: interpolations.pullTranslateY },
              { scale: interpolations.pullScale },
            ],
          },
        ]}
      >
        <Ionicons
          name={isPullReady ? "lock-open" : "lock-closed"}
          size={16}
          color={isPullReady ? theme.white : theme.vaultPrimary}
        />
        <Text
          style={[
            styles.pullVaultText,
            { color: isPullReady ? theme.white : theme.title },
          ]}
        >
          {isPullReady ? t.releaseVaultHint : t.pullVaultHint}
        </Text>
      </Animated.View>

      {/* Main content area with combined swipe + pull-down gestures */}
      <Animated.View
        style={[styles.flex, { opacity: themeFlashOpacity }]}
        {...panResponder.panHandlers}
      >
        {/* Subtle top grabber bar hinting pull-down Secret Vault */}
        <View style={styles.topGrabberRow}>
          <View
            style={[
              styles.topGrabber,
              { backgroundColor: theme.border },
            ]}
          />
        </View>

        <View style={styles.screenViewport}>
          {/* Notes layer */}
          <Animated.View
            pointerEvents={isNotesActive ? "auto" : "none"}
            accessibilityElementsHidden={!isNotesActive}
            importantForAccessibility={
              isNotesActive ? "auto" : "no-hide-descendants"
            }
            style={[
              styles.pageLayer,
              {
                opacity: interpolations.notesOpacity,
                transform: [{ translateX: interpolations.notesX }],
                zIndex: isNotesActive ? 1 : 0,
              },
            ]}
          >
            {notesScreenContent}
          </Animated.View>

          {/* Tasks layer */}
          <Animated.View
            pointerEvents={isTasksActive ? "auto" : "none"}
            accessibilityElementsHidden={!isTasksActive}
            importantForAccessibility={
              isTasksActive ? "auto" : "no-hide-descendants"
            }
            style={[
              styles.pageLayer,
              {
                opacity: interpolations.tasksOpacity,
                transform: [{ translateX: interpolations.tasksX }],
                zIndex: isTasksActive ? 1 : 0,
              },
            ]}
          >
            <TasksView
              tasks={tasks}
              theme={theme}
              t={t}
              onAddTask={handleAddTask}
              onToggleTask={handleToggleTask}
              onDeleteTask={handleDeleteTask}
              saveStatus={saveStatus}
              onSaveAll={handleSaveAll}
            />
          </Animated.View>

          {/* Settings layer */}
          <Animated.View
            pointerEvents={isSettingsActive ? "auto" : "none"}
            accessibilityElementsHidden={!isSettingsActive}
            importantForAccessibility={
              isSettingsActive ? "auto" : "no-hide-descendants"
            }
            style={[
              styles.pageLayer,
              {
                opacity: interpolations.settingsOpacity,
                transform: [{ translateX: interpolations.settingsX }],
                zIndex: isSettingsActive ? 1 : 0,
              },
            ]}
          >
            <SettingsView
              theme={theme}
              t={t}
              themeMode={settings.theme}
              language={settings.language}
              notesCount={notes.length}
              tasksCount={tasks.length}
              vaultConfigured={vaultConfigured}
              saveStatus={saveStatus}
              onChangeTheme={handleChangeTheme}
              onChangeLanguage={handleChangeLanguage}
              onOpenVault={handleOpenVaultFromSettings}
              onChangeVaultPassword={handleChangeVaultPassFromSettings}
              onSaveAll={handleSaveAll}
            />
          </Animated.View>

          {/* Floating Toast */}
          {!!toastMessage && (
            <Animated.View
              pointerEvents="none"
              accessibilityLiveRegion="polite"
              style={[
                styles.toast,
                {
                  backgroundColor:
                    toastKind === "error" ? theme.dangerSoft : theme.glass,
                  borderColor:
                    toastKind === "error" ? theme.danger : theme.primary,
                  shadowColor: theme.shadowColor,
                  opacity: toastOpacity,
                  transform: [{ translateY: toastTranslateY }],
                },
              ]}
            >
              <Ionicons
                name={
                  toastKind === "error"
                    ? "alert-circle"
                    : "checkmark-circle"
                }
                size={18}
                color={toastKind === "error" ? theme.danger : theme.success}
              />
              <Text
                style={[
                  styles.toastText,
                  {
                    color:
                      toastKind === "error" ? theme.danger : theme.title,
                  },
                ]}
              >
                {toastMessage}
              </Text>
            </Animated.View>
          )}
        </View>
      </Animated.View>

      {/* Bottom 3-Tab Navigation Bar */}
      <View
        style={[
          styles.navBar,
          {
            backgroundColor: theme.navBar,
            borderTopColor: theme.border,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.navIndicator,
            {
              backgroundColor: theme.primary,
              transform: [{ translateX: interpolations.navIndicatorX }],
            },
          ]}
        />

        <Pressable
          style={({ pressed }) => [styles.navItem, pressed && styles.pressedNav]}
          onPress={handleSelectNotesTab}
        >
          <Ionicons
            name={isNotesActive ? "document-text" : "document-text-outline"}
            size={21}
            color={isNotesActive ? theme.primary : theme.muted}
          />
          <Text
            style={[
              styles.navLabel,
              {
                color: isNotesActive ? theme.primary : theme.muted,
                fontWeight: isNotesActive ? "800" : "600",
              },
            ]}
          >
            {t.tabNotes}
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.navItem, pressed && styles.pressedNav]}
          onPress={handleSelectTasksTab}
        >
          <Ionicons
            name={isTasksActive ? "checkbox" : "checkbox-outline"}
            size={21}
            color={isTasksActive ? theme.primary : theme.muted}
          />
          <Text
            style={[
              styles.navLabel,
              {
                color: isTasksActive ? theme.primary : theme.muted,
                fontWeight: isTasksActive ? "800" : "600",
              },
            ]}
          >
            {t.tabTasks}
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.navItem, pressed && styles.pressedNav]}
          onPress={handleSelectSettingsTab}
        >
          <Ionicons
            name={isSettingsActive ? "settings" : "settings-outline"}
            size={21}
            color={isSettingsActive ? theme.primary : theme.muted}
          />
          <Text
            style={[
              styles.navLabel,
              {
                color: isSettingsActive ? theme.primary : theme.muted,
                fontWeight: isSettingsActive ? "800" : "600",
              },
            ]}
          >
            {t.tabSettings}
          </Text>
        </Pressable>
      </View>

      {/* Note editor modal */}
      <NoteEditorModal
        visible={modalVisible}
        editingNote={editingNote}
        defaultCategory={defaultNoteCategory}
        theme={theme}
        t={t}
        onSave={handleSaveNote}
        onClose={closeNoteModal}
      />

      {/* Blurred Transparent Secret Vault Auth Overlay */}
      <VaultAuthModal
        visible={vaultAuthVisible}
        mode={vaultAuthMode}
        theme={theme}
        t={t}
        onSetup={handleVaultSetup}
        onUnlock={handleVaultUnlock}
        onChangePassword={handleVaultPasswordChange}
        onClose={() => setVaultAuthVisible(false)}
      />

      {/* Encrypted Secret Vault Workspace */}
      <SecretVaultModal
        visible={vaultOpen}
        data={vaultData}
        theme={theme}
        t={t}
        saveStatus={vaultSaveStatus}
        onUpdateData={handleUpdateVaultData}
        onSaveVault={handleSaveVaultManual}
        onLock={lockVault}
      />
    </SafeAreaView>
  );
}

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },

  container: {
    flex: 1,
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight ?? 0 : 0,
  },

  bgGlowTop: {
    position: "absolute",
    top: -120,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
    opacity: 0.32,
  },

  bgGlowSide: {
    position: "absolute",
    top: 240,
    left: -100,
    width: 220,
    height: 220,
    borderRadius: 110,
    opacity: 0.5,
  },

  topGrabberRow: {
    alignItems: "center",
    paddingTop: 6,
    paddingBottom: 2,
  },

  topGrabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },

  pullVaultPill: {
    position: "absolute",
    top: Platform.OS === "android" ? (StatusBar.currentHeight ?? 12) + 8 : 48,
    alignSelf: "center",
    zIndex: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },

  pullVaultText: {
    fontSize: 12.5,
    fontWeight: "700",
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
    paddingTop: 8,
  },

  // Loading
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  loadingLogo: {
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },

  loadingIndicator: {
    marginBottom: 12,
  },

  loadingText: {
    fontSize: 14,
    fontWeight: "600",
  },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },

  headerTextBlock: {
    flex: 1,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.6,
    marginBottom: 5,
  },

  heading: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.8,
  },

  headerSubtitle: {
    fontSize: 13,
    marginTop: 4,
  },

  headerBadge: {
    width: 46,
    height: 46,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },

  // Search
  searchBox: {
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 14,
    gap: 10,
    marginBottom: 13,
  },

  searchInput: {
    flex: 1,
    height: "100%",
    fontSize: 14,
  },

  // Categories
  categoryScroll: {
    maxHeight: 39,
    marginBottom: 14,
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
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },

  categoryChipText: {
    fontSize: 12.5,
    fontWeight: "700",
  },

  // List header
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  listHeaderTitle: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.2,
  },

  countBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },

  listCount: {
    fontSize: 11.5,
    fontWeight: "700",
  },

  notesListWrapper: {
    flex: 1,
  },

  listContent: {
    paddingBottom: 92,
  },

  emptyListContent: {
    flexGrow: 1,
  },

  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 25,
    paddingBottom: 80,
  },

  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 6,
  },

  emptyDescription: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    maxWidth: 270,
  },

  // Bottom Ergonomic Action Dock
  bottomActionDock: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  primaryFab: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.30,
    shadowRadius: 16,
    elevation: 6,
  },

  primaryFabText: {
    fontSize: 14.5,
    fontWeight: "800",
    letterSpacing: -0.1,
  },

  // Floating toast
  toast: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 72,
    zIndex: 25,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
  },

  toastText: {
    fontSize: 13,
    fontWeight: "700",
  },

  // Bottom 3-tab Navigation Bar
  navBar: {
    height: 68,
    flexDirection: "row",
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 6 : 8,
    position: "relative",
  },

  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },

  navLabel: {
    fontSize: 11,
  },

  navIndicator: {
    position: "absolute",
    top: -1,
    left: 0,
    width: 28,
    height: 3,
    borderRadius: 2,
  },

  pressedScale: {
    opacity: 0.88,
    transform: [{ scale: 0.96 }],
  },

  pressedChip: {
    opacity: 0.8,
    transform: [{ scale: 0.95 }],
  },

  pressedNav: {
    opacity: 0.68,
    transform: [{ scale: 0.94 }],
  },
});
