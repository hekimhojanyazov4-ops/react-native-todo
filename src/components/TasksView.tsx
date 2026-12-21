import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TaskItem } from "../types/todo";
import { AppTheme } from "../theme/themes";
import { Translations } from "../i18n/translations";
import { SaveButton, SaveStatus } from "./SaveButton";

interface Props {
  tasks: TaskItem[];
  theme: AppTheme;
  t: Translations;
  isSecret?: boolean;
  onAddTask: (title: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  saveStatus: SaveStatus;
  onSaveAll: () => void;
}

type TaskFilter = "all" | "active" | "completed";

const keyExtractor = (item: TaskItem) => item.id;

interface TaskRowProps {
  item: TaskItem;
  theme: AppTheme;
  t: Translations;
  isSecret: boolean;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

const TaskRow = React.memo(function TaskRow({
  item,
  theme,
  t,
  isSecret,
  onToggleTask,
  onDeleteTask,
}: TaskRowProps) {
  const rowOpacity = useRef(new Animated.Value(1)).current;
  const rowTranslateX = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(1)).current;
  const isDeletingRef = useRef(false);
  const prevCompletedRef = useRef(item.completed);

  useEffect(() => {
    if (prevCompletedRef.current === item.completed) return;
    prevCompletedRef.current = item.completed;

    checkScale.setValue(0.74);
    Animated.spring(checkScale, {
      toValue: 1,
      stiffness: 420,
      damping: 22,
      mass: 0.7,
      useNativeDriver: true,
    }).start();
  }, [item.completed, checkScale]);

  const handleDeletePress = useCallback(() => {
    if (isDeletingRef.current) return;
    isDeletingRef.current = true;

    Animated.parallel([
      Animated.timing(rowOpacity, {
        toValue: 0,
        duration: 140,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(rowTranslateX, {
        toValue: 28,
        duration: 140,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        onDeleteTask(item.id);
      } else {
        isDeletingRef.current = false;
      }
    });
  }, [item.id, onDeleteTask, rowOpacity, rowTranslateX]);

  const accentColor = isSecret ? theme.vaultPrimary : theme.primary;
  const borderColor = isSecret ? theme.vaultBorder : theme.border;

  return (
    <Animated.View
      style={[
        styles.taskCard,
        {
          backgroundColor: theme.surface,
          borderColor,
          shadowColor: theme.shadowColor,
          opacity: rowOpacity,
          transform: [{ translateX: rowTranslateX }],
        },
      ]}
    >
      <TouchableOpacity
        style={styles.taskLeft}
        onPress={() => onToggleTask(item.id)}
        activeOpacity={0.7}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.completed }}
        accessibilityLabel={`${item.title}`}
      >
        <Animated.View
          style={[
            styles.checkbox,
            {
              borderColor: item.completed ? accentColor : theme.muted,
              backgroundColor: item.completed ? accentColor : "transparent",
              transform: [{ scale: checkScale }],
            },
          ]}
        >
          {item.completed && (
            <Ionicons name="checkmark" size={14} color={theme.white} />
          )}
        </Animated.View>

        <Text
          style={[
            styles.taskTitle,
            { color: item.completed ? theme.muted : theme.title },
            item.completed && styles.completedText,
          ]}
        >
          {item.title}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.deleteButton, { backgroundColor: theme.dangerSoft }]}
        onPress={handleDeletePress}
        hitSlop={8}
        activeOpacity={0.65}
        accessibilityLabel={t.deleteTaskLabel}
      >
        <Ionicons name="trash-outline" size={16} color={theme.danger} />
      </TouchableOpacity>
    </Animated.View>
  );
});

export const TasksView: React.FC<Props> = React.memo(function TasksView({
  tasks,
  theme,
  t,
  isSecret = false,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  saveStatus,
  onSaveAll,
}) {
  const [input, setInput] = useState("");
  const [filter, setFilter] = useState<TaskFilter>("all");

  const listOpacity = useRef(new Animated.Value(1)).current;
  const listTranslateY = useRef(new Animated.Value(0)).current;
  const hasMountedFilterRef = useRef(false);

  const accentColor = isSecret ? theme.vaultPrimary : theme.primary;
  const accentSoft = isSecret ? theme.vaultSoft : theme.primarySoft;

  useEffect(() => {
    if (!hasMountedFilterRef.current) {
      hasMountedFilterRef.current = true;
      return;
    }

    listOpacity.stopAnimation();
    listTranslateY.stopAnimation();

    listOpacity.setValue(0.35);
    listTranslateY.setValue(5);

    const anim = Animated.parallel([
      Animated.timing(listOpacity, {
        toValue: 1,
        duration: 145,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(listTranslateY, {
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
  }, [filter, listOpacity, listTranslateY]);

  const stats = useMemo(() => {
    const completed = tasks.filter((task) => task.completed).length;

    return {
      total: tasks.length,
      completed,
      active: tasks.length - completed,
    };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    switch (filter) {
      case "active":
        return tasks.filter((task) => !task.completed);
      case "completed":
        return tasks.filter((task) => task.completed);
      default:
        return tasks;
    }
  }, [tasks, filter]);

  const filters = useMemo(
    () => [
      { key: "all" as const, label: t.filterAll, count: stats.total },
      { key: "active" as const, label: t.filterActive, count: stats.active },
      {
        key: "completed" as const,
        label: t.filterCompleted,
        count: stats.completed,
      },
    ],
    [t, stats],
  );

  const handleSubmit = useCallback(() => {
    const trimmed = input.trim();
    if (!trimmed) return;

    onAddTask(trimmed);
    setInput("");
    Keyboard.dismiss();
  }, [input, onAddTask]);

  const emptyState = useMemo(() => {
    const config =
      filter === "active"
        ? {
            icon: "checkmark-done-outline" as const,
            title: t.emptyTasksActiveTitle,
            desc: t.emptyTasksActiveDesc,
          }
        : filter === "completed"
          ? {
              icon: "hourglass-outline" as const,
              title: t.emptyTasksDoneTitle,
              desc: t.emptyTasksDoneDesc,
            }
          : {
              icon: isSecret
                ? ("lock-closed-outline" as const)
                : ("checkbox-outline" as const),
              title: isSecret ? t.vaultEmptyTasksTitle : t.emptyTasksAllTitle,
              desc: isSecret ? t.vaultEmptyTasksDesc : t.emptyTasksAllDesc,
            };

    return (
      <View style={styles.emptyContainer}>
        <View style={[styles.emptyIcon, { backgroundColor: accentSoft }]}>
          <Ionicons name={config.icon} size={30} color={accentColor} />
        </View>
        <Text style={[styles.emptyTitle, { color: theme.title }]}>
          {config.title}
        </Text>
        <Text style={[styles.emptyDescription, { color: theme.text }]}>
          {config.desc}
        </Text>
      </View>
    );
  }, [filter, t, isSecret, accentSoft, accentColor, theme]);

  const renderTask = useCallback(
    ({ item }: { item: TaskItem }) => (
      <TaskRow
        item={item}
        theme={theme}
        t={t}
        isSecret={isSecret}
        onToggleTask={onToggleTask}
        onDeleteTask={onDeleteTask}
      />
    ),
    [theme, t, isSecret, onToggleTask, onDeleteTask],
  );

  return (
    <View style={styles.container}>
      {/* Compact editorial header (actions live in bottom thumb zone) */}
      {!isSecret && (
        <View style={styles.header}>
          <View style={styles.headerTextBlock}>
            <Text style={[styles.eyebrow, { color: accentColor }]}>
              {t.tasksEyebrow}
            </Text>
            <Text style={[styles.heading, { color: theme.title }]}>
              {t.tasksHeading}
            </Text>
            <Text style={[styles.subtitle, { color: theme.text }]}>
              {t.tasksSubtitle}
            </Text>
          </View>

          <View style={[styles.headerBadge, { backgroundColor: accentSoft }]}>
            <Ionicons
              name="checkmark-done-outline"
              size={22}
              color={accentColor}
            />
          </View>
        </View>
      )}

      {/* Exotic Stats Pill Row */}
      <View
        style={[
          styles.statsCard,
          {
            backgroundColor: theme.surface,
            borderColor: isSecret ? theme.vaultBorder : theme.border,
          },
        ]}
      >
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.title }]}>
            {stats.total}
          </Text>
          <Text style={[styles.statLabel, { color: theme.text }]}>
            {t.statTotal}
          </Text>
        </View>

        <View style={[styles.statDivider, { backgroundColor: theme.border }]} />

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: accentColor }]}>
            {stats.active}
          </Text>
          <Text style={[styles.statLabel, { color: theme.text }]}>
            {t.statPending}
          </Text>
        </View>

        <View style={[styles.statDivider, { backgroundColor: theme.border }]} />

        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: theme.success }]}>
            {stats.completed}
          </Text>
          <Text style={[styles.statLabel, { color: theme.text }]}>
            {t.statDone}
          </Text>
        </View>
      </View>

      {/* Filter pills */}
      <View
        style={[
          styles.filterRow,
          {
            backgroundColor: theme.surfaceSecondary,
            borderColor: theme.border,
          },
        ]}
      >
        {filters.map((tab) => {
          const isActive = filter === tab.key;

          return (
            <Pressable
              key={tab.key}
              style={({ pressed }) => [
                styles.filterBtn,
                isActive && {
                  backgroundColor: accentColor,
                  shadowColor: accentColor,
                },
                isActive && styles.filterBtnActiveShadow,
                pressed && styles.filterPressed,
              ]}
              onPress={() => setFilter(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: isActive ? theme.white : theme.text },
                ]}
              >
                {tab.label}
              </Text>

              <View
                style={[
                  styles.filterCount,
                  {
                    backgroundColor: isActive
                      ? "rgba(255,255,255,0.22)"
                      : theme.surface,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterCountText,
                    { color: isActive ? theme.white : theme.text },
                  ]}
                >
                  {tab.count}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Tasks List */}
      <Animated.View
        style={[
          styles.listWrapper,
          {
            opacity: listOpacity,
            transform: [{ translateY: listTranslateY }],
          },
        ]}
      >
        <FlatList
          data={filteredTasks}
          keyExtractor={keyExtractor}
          renderItem={renderTask}
          ListEmptyComponent={emptyState}
          contentContainerStyle={[
            styles.listContent,
            filteredTasks.length === 0 && styles.emptyListContent,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews={Platform.OS === "android"}
        />
      </Animated.View>

      {/* Ergonomic Bottom Thumb-Zone Dock: Add Task + Save All */}
      <View
        style={[
          styles.bottomDock,
          {
            backgroundColor: theme.dockBg,
            borderColor: isSecret ? theme.vaultBorder : theme.glassBorder,
            shadowColor: theme.shadowColor,
          },
        ]}
      >
        <SaveButton
          status={saveStatus}
          onPress={onSaveAll}
          theme={theme}
          accent={isSecret ? "vault" : "primary"}
          accessibilityLabel={t.saveAllA11y}
        />

        <View
          style={[
            styles.inputCard,
            {
              backgroundColor: theme.surfaceSecondary,
              borderColor: theme.border,
            },
          ]}
        >
          <TextInput
            style={[styles.input, { color: theme.title }]}
            placeholder={t.taskInputPlaceholder}
            placeholderTextColor={theme.muted}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={handleSubmit}
            returnKeyType="done"
            maxLength={200}
            accessibilityLabel={t.addTaskLabel}
          />

          <TouchableOpacity
            style={[
              styles.addButton,
              {
                backgroundColor: input.trim() ? accentColor : theme.muted,
                opacity: input.trim() ? 1 : 0.45,
              },
            ]}
            onPress={handleSubmit}
            disabled={!input.trim()}
            activeOpacity={0.75}
            accessibilityLabel={t.addTaskLabel}
          >
            <Ionicons name="arrow-up" size={20} color={theme.white} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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

  subtitle: {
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

  statsCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 18,
    paddingVertical: 14,
    marginBottom: 14,
  },

  statItem: {
    flex: 1,
    alignItems: "center",
  },

  statValue: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
  },

  statLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: 3,
  },

  statDivider: {
    width: 1,
    height: 28,
  },

  filterRow: {
    flexDirection: "row",
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },

  filterBtn: {
    flex: 1,
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderRadius: 10,
    paddingHorizontal: 6,
  },

  filterBtnActiveShadow: {
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 2,
  },

  filterPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.96 }],
  },

  filterText: {
    fontSize: 12,
    fontWeight: "700",
  },

  filterCount: {
    minWidth: 18,
    height: 18,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },

  filterCountText: {
    fontSize: 10,
    fontWeight: "800",
  },

  listWrapper: {
    flex: 1,
  },

  listContent: {
    paddingBottom: 92,
  },

  emptyListContent: {
    flexGrow: 1,
  },

  taskCard: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },

  taskLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingRight: 10,
  },

  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 8,
    borderWidth: 1.8,
    alignItems: "center",
    justifyContent: "center",
  },

  taskTitle: {
    flex: 1,
    fontSize: 14.5,
    lineHeight: 20,
    fontWeight: "600",
  },

  completedText: {
    textDecorationLine: "line-through",
  },

  deleteButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 25,
    paddingVertical: 40,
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
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },

  emptyDescription: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 7,
    maxWidth: 260,
  },

  // Bottom thumb-zone dock
  bottomDock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 8,
    borderRadius: 20,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 8,
  },

  inputCard: {
    flex: 1,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
    paddingLeft: 13,
    paddingRight: 5,
    gap: 8,
  },

  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    paddingVertical: 6,
  },

  addButton: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
});
