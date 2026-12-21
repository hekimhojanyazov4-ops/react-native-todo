import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  FlatList,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { NoteItem, SecretVaultData, TaskItem } from "../types/todo";
import { AppTheme } from "../theme/themes";
import { Translations } from "../i18n/translations";
import { NoteCard } from "./NoteCard";
import { NoteDraft, NoteEditorModal } from "./NoteEditorModal";
import { TasksView } from "./TasksView";
import { SaveButton, SaveStatus } from "./SaveButton";

interface Props {
  visible: boolean;
  data: SecretVaultData;
  theme: AppTheme;
  t: Translations;
  saveStatus: SaveStatus;
  onUpdateData: (updater: (prev: SecretVaultData) => SecretVaultData) => void;
  onSaveVault: () => void;
  onLock: () => void;
}

const createId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const noteKeyExtractor = (item: NoteItem) => item.id;

export const SecretVaultModal = React.memo(function SecretVaultModal({
  visible,
  data,
  theme,
  t,
  saveStatus,
  onUpdateData,
  onSaveVault,
  onLock,
}: Props) {
  const [innerTab, setInnerTab] = useState<"notes" | "tasks">("notes");
  const [editorVisible, setEditorVisible] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);

  const tabProgress = useRef(new Animated.Value(0)).current;
  const openOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setInnerTab("notes");
      setEditorVisible(false);
      setEditingNote(null);
      tabProgress.setValue(0);
      openOpacity.setValue(0);
      Animated.timing(openOpacity, {
        toValue: 1,
        duration: 185,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [visible, openOpacity, tabProgress]);

  const switchInnerTab = useCallback(
    (next: "notes" | "tasks") => {
      setInnerTab(next);
      Animated.timing(tabProgress, {
        toValue: next === "tasks" ? 1 : 0,
        duration: 175,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [tabProgress],
  );

  const openNewNote = useCallback(() => {
    setEditingNote(null);
    setEditorVisible(true);
  }, []);

  const openEditNote = useCallback((note: NoteItem) => {
    setEditingNote(note);
    setEditorVisible(true);
  }, []);

  const closeEditor = useCallback(() => {
    setEditorVisible(false);
    setEditingNote(null);
  }, []);

  const handleSaveNote = useCallback(
    ({ title, content, category }: NoteDraft) => {
      const cleanTitle = title.trim();
      const cleanContent = content.trim();

      if (!cleanTitle && !cleanContent) {
        closeEditor();
        return;
      }

      const now = Date.now();

      onUpdateData((prev) => {
        if (editingNote) {
          return {
            ...prev,
            notes: prev.notes.map((n) =>
              n.id === editingNote.id
                ? {
                    ...n,
                    title: cleanTitle || t.untitledNote,
                    content: cleanContent,
                    category,
                    updatedAt: now,
                  }
                : n,
            ),
          };
        }

        const created: NoteItem = {
          id: createId(),
          title: cleanTitle || t.untitledNote,
          content: cleanContent,
          category,
          completed: false,
          updatedAt: now,
        };

        return { ...prev, notes: [created, ...prev.notes] };
      });

      closeEditor();
    },
    [editingNote, onUpdateData, t.untitledNote, closeEditor],
  );

  const handleToggleNote = useCallback(
    (id: string) => {
      onUpdateData((prev) => ({
        ...prev,
        notes: prev.notes.map((n) =>
          n.id === id
            ? { ...n, completed: !n.completed, updatedAt: Date.now() }
            : n,
        ),
      }));
    },
    [onUpdateData],
  );

  const handleDeleteNote = useCallback(
    (id: string) => {
      onUpdateData((prev) => ({
        ...prev,
        notes: prev.notes.filter((n) => n.id !== id),
      }));
    },
    [onUpdateData],
  );

  const handleAddTask = useCallback(
    (title: string) => {
      const cleanTitle = title.trim();
      if (!cleanTitle) return;

      const created: TaskItem = {
        id: createId(),
        title: cleanTitle,
        completed: false,
        createdAt: Date.now(),
      };

      onUpdateData((prev) => ({ ...prev, tasks: [created, ...prev.tasks] }));
    },
    [onUpdateData],
  );

  const handleToggleTask = useCallback(
    (id: string) => {
      onUpdateData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === id ? { ...task, completed: !task.completed } : task,
        ),
      }));
    },
    [onUpdateData],
  );

  const handleDeleteTask = useCallback(
    (id: string) => {
      onUpdateData((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((task) => task.id !== id),
      }));
    },
    [onUpdateData],
  );

  const renderNote = useCallback(
    ({ item }: { item: NoteItem }) => (
      <NoteCard
        item={item}
        theme={theme}
        t={t}
        isSecret
        onEdit={openEditNote}
        onToggleComplete={handleToggleNote}
        onDelete={handleDeleteNote}
      />
    ),
    [theme, t, openEditNote, handleToggleNote, handleDeleteNote],
  );

  const emptyNotes = useMemo(
    () => (
      <View style={styles.emptyWrap}>
        <View style={[styles.emptyIcon, { backgroundColor: theme.vaultSoft }]}>
          <Ionicons
            name="lock-closed-outline"
            size={30}
            color={theme.vaultPrimary}
          />
        </View>
        <Text style={[styles.emptyTitle, { color: theme.title }]}>
          {t.vaultEmptyNotesTitle}
        </Text>
        <Text style={[styles.emptyDesc, { color: theme.text }]}>
          {t.vaultEmptyNotesDesc}
        </Text>
      </View>
    ),
    [theme, t],
  );

  const notesOpacity = tabProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });
  const tasksOpacity = tabProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });
  const notesX = tabProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -32],
    extrapolate: "clamp",
  });
  const tasksX = tabProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [32, 0],
    extrapolate: "clamp",
  });

  const isNotesActive = innerTab === "notes";

  return (
    <Modal
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={onLock}
    >
      <Animated.View
        style={[
          styles.overlay,
          { backgroundColor: theme.background, opacity: openOpacity },
        ]}
      >
        {/* Subtle aurora glow */}
        <View
          pointerEvents="none"
          style={[styles.auroraGlow, { backgroundColor: theme.vaultGlow }]}
        />

        <SafeAreaView style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTextBlock}>
              <View
                style={[
                  styles.vaultBadgePill,
                  {
                    backgroundColor: theme.vaultSoft,
                    borderColor: theme.vaultBorder,
                  },
                ]}
              >
                <Ionicons
                  name="shield-checkmark"
                  size={11}
                  color={theme.vaultPrimary}
                />
                <Text
                  style={[styles.vaultBadgeText, { color: theme.vaultPrimary }]}
                >
                  {t.vaultBadge}
                </Text>
              </View>

              <Text style={[styles.heading, { color: theme.title }]}>
                {t.vaultHeading}
              </Text>
              <Text style={[styles.subtitle, { color: theme.text }]}>
                {t.vaultSubtitle}
              </Text>
            </View>

            <Pressable
              onPress={onLock}
              style={({ pressed }) => [
                styles.lockButton,
                {
                  backgroundColor: theme.vaultSoft,
                  borderColor: theme.vaultBorder,
                },
                pressed && styles.pressedSoft,
              ]}
            >
              <Ionicons
                name="lock-closed"
                size={16}
                color={theme.vaultPrimary}
              />
              <Text
                style={[styles.lockButtonText, { color: theme.vaultPrimary }]}
              >
                {t.vaultLockBtn}
              </Text>
            </Pressable>
          </View>

          {/* Segmented switcher */}
          <View
            style={[
              styles.segmentedRow,
              {
                backgroundColor: theme.surfaceSecondary,
                borderColor: theme.vaultBorder,
              },
            ]}
          >
            <Pressable
              onPress={() => switchInnerTab("notes")}
              style={[
                styles.segmentBtn,
                isNotesActive && { backgroundColor: theme.vaultPrimary },
              ]}
            >
              <Ionicons
                name={isNotesActive ? "document-text" : "document-text-outline"}
                size={16}
                color={isNotesActive ? theme.white : theme.text}
              />
              <Text
                style={[
                  styles.segmentText,
                  { color: isNotesActive ? theme.white : theme.text },
                ]}
              >
                {t.vaultNotesTab} ({data.notes.length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => switchInnerTab("tasks")}
              style={[
                styles.segmentBtn,
                !isNotesActive && { backgroundColor: theme.vaultPrimary },
              ]}
            >
              <Ionicons
                name={!isNotesActive ? "checkbox" : "checkbox-outline"}
                size={16}
                color={!isNotesActive ? theme.white : theme.text}
              />
              <Text
                style={[
                  styles.segmentText,
                  { color: !isNotesActive ? theme.white : theme.text },
                ]}
              >
                {t.vaultTasksTab} ({data.tasks.length})
              </Text>
            </Pressable>
          </View>

          {/* Content viewport */}
          <View style={styles.viewport}>
            <Animated.View
              pointerEvents={isNotesActive ? "auto" : "none"}
              style={[
                styles.layer,
                {
                  opacity: notesOpacity,
                  transform: [{ translateX: notesX }],
                  zIndex: isNotesActive ? 1 : 0,
                },
              ]}
            >
              <FlatList
                data={data.notes}
                keyExtractor={noteKeyExtractor}
                renderItem={renderNote}
                ListEmptyComponent={emptyNotes}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={[
                  styles.listContent,
                  data.notes.length === 0 && styles.emptyListContent,
                ]}
                removeClippedSubviews={Platform.OS === "android"}
              />

              {/* Bottom ergonomic dock for secret notes */}
              <View style={styles.bottomFabDock}>
                <SaveButton
                  status={saveStatus}
                  onPress={onSaveVault}
                  theme={theme}
                  accent="vault"
                  variant="pill"
                  label={t.saveAllBtn}
                  accessibilityLabel={t.saveAllA11y}
                />

                <Pressable
                  onPress={openNewNote}
                  style={({ pressed }) => [
                    styles.primaryFab,
                    {
                      backgroundColor: theme.vaultPrimary,
                      shadowColor: theme.vaultPrimary,
                    },
                    pressed && styles.pressedFab,
                  ]}
                >
                  <Ionicons name="add" size={22} color={theme.white} />
                  <Text style={[styles.primaryFabText, { color: theme.white }]}>
                    {t.newNoteBtn}
                  </Text>
                </Pressable>
              </View>
            </Animated.View>

            <Animated.View
              pointerEvents={!isNotesActive ? "auto" : "none"}
              style={[
                styles.layer,
                {
                  opacity: tasksOpacity,
                  transform: [{ translateX: tasksX }],
                  zIndex: !isNotesActive ? 1 : 0,
                },
              ]}
            >
              <TasksView
                tasks={data.tasks}
                theme={theme}
                t={t}
                isSecret
                onAddTask={handleAddTask}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
                saveStatus={saveStatus}
                onSaveAll={onSaveVault}
              />
            </Animated.View>
          </View>
        </SafeAreaView>

        <NoteEditorModal
          visible={editorVisible}
          editingNote={editingNote}
          defaultCategory="Şahsy"
          theme={theme}
          t={t}
          isSecret
          onSave={handleSaveNote}
          onClose={closeEditor}
        />
      </Animated.View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },

  auroraGlow: {
    position: "absolute",
    top: -110,
    left: -60,
    right: -60,
    height: 260,
    borderRadius: 160,
    opacity: 0.45,
  },

  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "android" ? 28 : 10,
  },

  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 16,
  },

  headerTextBlock: {
    flex: 1,
    paddingRight: 10,
  },

  vaultBadgePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
  },

  vaultBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },

  heading: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.7,
  },

  subtitle: {
    fontSize: 12.5,
    marginTop: 3,
  },

  lockButton: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },

  lockButtonText: {
    fontSize: 13,
    fontWeight: "700",
  },

  segmentedRow: {
    flexDirection: "row",
    borderRadius: 15,
    borderWidth: 1,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },

  segmentBtn: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },

  segmentText: {
    fontSize: 13,
    fontWeight: "700",
  },

  viewport: {
    flex: 1,
    overflow: "hidden",
    position: "relative",
  },

  layer: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },

  listContent: {
    paddingBottom: 92,
  },

  emptyListContent: {
    flexGrow: 1,
  },

  emptyWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    paddingBottom: 80,
  },

  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 16.5,
    fontWeight: "800",
    textAlign: "center",
  },

  emptyDesc: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    marginTop: 7,
    maxWidth: 260,
  },

  bottomFabDock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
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
    shadowOpacity: 0.32,
    shadowRadius: 16,
    elevation: 6,
  },

  primaryFabText: {
    fontSize: 14.5,
    fontWeight: "800",
  },

  pressedSoft: {
    opacity: 0.72,
    transform: [{ scale: 0.94 }],
  },

  pressedFab: {
    opacity: 0.88,
    transform: [{ scale: 0.96 }],
  },
});
