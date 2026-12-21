
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Platform,
  StyleSheet,
  Keyboard,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { TaskItem } from "../types/todo";

interface Props {
  tasks: TaskItem[];
  onAddTask: (title: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

type TaskFilter = "all" | "active" | "completed";

const COLORS = {
  background: "#F6F7F4",
  surface: "#FFFFFF",
  border: "#E9EDE8",
  title: "#202923",
  text: "#737D75",
  muted: "#A0AAA2",
  primary: "#39765A",
  primarySoft: "#EAF2EC",
  danger: "#C66B68",
  dangerSoft: "#F9EEEE",
  tabBackground: "#ECEFEB",
};

const FILTERS: {
  key: TaskFilter;
  label: string;
}[] = [
  { key: "all", label: "Ählisi" },
  { key: "active", label: "Açyk" },
  { key: "completed", label: "Tamamlanan" },
];

const EMPTY_STATES = {
  all: {
    icon: "clipboard-outline" as const,
    title: "Entäk ýumuş ýok",
    description: "Täze ýumuş goşup, günüňi meýilleşdir.",
  },
  active: {
    icon: "checkmark-done-outline" as const,
    title: "Ähli işler tamam!",
    description: "Häzirlikçe ýerine ýetirilmeli ýumuş ýok.",
  },
  completed: {
    icon: "hourglass-outline" as const,
    title: "Entäk tamamlanan ýok",
    description: "Ýumuşlaryňy ýerine ýetireniňde olar şu ýerde peýda bolar.",
  },
};

const keyExtractor = (item: TaskItem) => item.id;

interface TaskRowProps {
  item: TaskItem;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

const TaskRow = React.memo(function TaskRow({
  item,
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

    checkScale.setValue(0.76);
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

  return (
    <Animated.View
      style={[
        styles.taskCard,
        {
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
        accessibilityLabel={`${item.title}, ýagdaýyny üýtget`}
      >
        <Animated.View
          style={[
            styles.checkbox,
            item.completed && styles.checkboxCompleted,
            { transform: [{ scale: checkScale }] },
          ]}
        >
          {item.completed && (
            <Ionicons name="checkmark" size={15} color="#FFFFFF" />
          )}
        </Animated.View>

        <Text
          style={[styles.taskTitle, item.completed && styles.completedText]}
        >
          {item.title}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.deleteButton}
        onPress={handleDeletePress}
        hitSlop={8}
        activeOpacity={0.65}
        accessibilityLabel="Ýumuşy poz"
      >
        <Ionicons name="trash-outline" size={17} color={COLORS.danger} />
      </TouchableOpacity>
    </Animated.View>
  );
});

export const TasksView: React.FC<Props> = React.memo(function TasksView({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}) {
  const [input, setInput] = useState("");
  const [filter, setFilter] = useState<TaskFilter>("all");

  const listOpacity = useRef(new Animated.Value(1)).current;
  const listTranslateY = useRef(new Animated.Value(0)).current;
  const hasMountedFilterRef = useRef(false);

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

  const handleSubmit = useCallback(() => {
    const trimmed = input.trim();

    if (!trimmed) return;

    onAddTask(trimmed);
    setInput("");
    Keyboard.dismiss();
  }, [input, onAddTask]);

  const getCount = (key: TaskFilter) => {
    switch (key) {
      case "active":
        return stats.active;
      case "completed":
        return stats.completed;
      default:
        return stats.total;
    }
  };

  const emptyState = useMemo(() => {
    const state = EMPTY_STATES[filter];

    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIcon}>
          <Ionicons name={state.icon} size={29} color={COLORS.primary} />
        </View>

        <Text style={styles.emptyTitle}>{state.title}</Text>
        <Text style={styles.emptyDescription}>{state.description}</Text>
      </View>
    );
  }, [filter]);

  const renderTask = useCallback(
    ({ item }: { item: TaskItem }) => (
      <TaskRow
        item={item}
        onToggleTask={onToggleTask}
        onDeleteTask={onDeleteTask}
      />
    ),
    [onToggleTask, onDeleteTask],
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>GÜNDELIK MEÝILNAMA</Text>
          <Text style={styles.heading}>Ýumuşlar</Text>
          <Text style={styles.subtitle}>
            Maksatlaryňy bir-birden ýerine ýetir.
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Ionicons
            name="checkmark-done-outline"
            size={23}
            color={COLORS.primary}
          />
        </View>
      </View>

      {/* Statistics */}
      <View style={styles.statsCard}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>Ähli</Text>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Text style={styles.statValue}>{stats.active}</Text>
          <Text style={styles.statLabel}>Garaşýan</Text>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <Text style={[styles.statValue, styles.completedValue]}>
            {stats.completed}
          </Text>
          <Text style={styles.statLabel}>Tamamlanan</Text>
        </View>
      </View>

      {/* Add task */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Täze ýumuş</Text>
      </View>

      <View style={styles.inputCard}>
        <Ionicons name="add-circle-outline" size={21} color={COLORS.muted} />

        <TextInput
          style={styles.input}
          placeholder="Näme etmeli?"
          placeholderTextColor="#A0AAA2"
          value={input}
          onChangeText={setInput}
          onSubmitEditing={handleSubmit}
          returnKeyType="done"
          maxLength={200}
          accessibilityLabel="Täze ýumuşyň ady"
        />

        <TouchableOpacity
          style={[styles.addButton, !input.trim() && styles.addButtonDisabled]}
          onPress={handleSubmit}
          disabled={!input.trim()}
          activeOpacity={0.8}
          accessibilityLabel="Ýumuş goş"
        >
          <Ionicons name="arrow-up" size={21} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Filters */}
      <View style={styles.filterHeader}>
        <Text style={styles.sectionTitle}>Ýumuş sanawy</Text>
      </View>

      <View style={styles.filterRow}>
        {FILTERS.map((tab) => {
          const isActive = filter === tab.key;

          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.filterBtn, isActive && styles.activeFilter]}
              onPress={() => setFilter(tab.key)}
              activeOpacity={0.8}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
            >
              <Text
                style={[styles.filterText, isActive && styles.activeFilterText]}
              >
                {tab.label}
              </Text>

              <View
                style={[
                  styles.filterCount,
                  isActive && styles.activeFilterCount,
                ]}
              >
                <Text
                  style={[
                    styles.filterCountText,
                    isActive && styles.activeFilterCountText,
                  ]}
                >
                  {getCount(tab.key)}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Tasks */}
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
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  listWrapper: {
    flex: 1,
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 22,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.5,
    color: COLORS.primary,
    marginBottom: 6,
  },

  heading: {
    fontSize: 29,
    fontWeight: "800",
    letterSpacing: -0.9,
    color: COLORS.title,
  },

  subtitle: {
    fontSize: 13,
    color: COLORS.text,
    marginTop: 5,
  },

  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },

  // Statistics
  statsCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingVertical: 17,
    marginBottom: 25,
  },

  statItem: {
    flex: 1,
    alignItems: "center",
  },

  statValue: {
    fontSize: 23,
    fontWeight: "800",
    color: COLORS.title,
    letterSpacing: -0.5,
  },

  completedValue: {
    color: COLORS.primary,
  },

  statLabel: {
    fontSize: 11,
    color: COLORS.text,
    fontWeight: "500",
    marginTop: 4,
  },

  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: COLORS.border,
  },

  // Section headers
  sectionHeader: {
    marginBottom: 10,
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.title,
    letterSpacing: -0.2,
  },

  // Input
  inputCard: {
    height: 58,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 13,
    gap: 10,
    marginBottom: 25,
  },

  input: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    color: COLORS.title,
    paddingVertical: 8,
  },

  addButton: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  addButtonDisabled: {
    backgroundColor: "#AAB9AE",
  },

  // Filters
  filterHeader: {
    marginBottom: 11,
  },

  filterRow: {
    flexDirection: "row",
    gap: 7,
    marginBottom: 15,
  },

  filterBtn: {
    flex: 1,
    minHeight: 39,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: COLORS.tabBackground,
    borderRadius: 10,
    paddingHorizontal: 5,
    paddingVertical: 8,
  },

  activeFilter: {
    backgroundColor: COLORS.primary,
  },

  filterText: {
    fontSize: 11,
    fontWeight: "600",
    color: COLORS.text,
  },

  activeFilterText: {
    color: "#FFFFFF",
  },

  filterCount: {
    minWidth: 18,
    height: 18,
    borderRadius: 6,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },

  activeFilterCount: {
    backgroundColor: "rgba(255,255,255,0.18)",
  },

  filterCountText: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.text,
  },

  activeFilterCountText: {
    color: "#FFFFFF",
  },

  // Task cards
  listContent: {
    paddingBottom: 30,
  },

  taskCard: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 9,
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
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.6,
    borderColor: "#C8D0C9",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  checkboxCompleted: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  taskTitle: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    color: COLORS.title,
  },

  completedText: {
    color: COLORS.muted,
    textDecorationLine: "line-through",
  },

  deleteButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.dangerSoft,
    alignItems: "center",
    justifyContent: "center",
  },

  // Empty state
  emptyListContent: {
    flexGrow: 1,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 25,
    paddingVertical: 45,
  },

  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: COLORS.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },

  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.title,
    textAlign: "center",
  },

  emptyDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.text,
    textAlign: "center",
    marginTop: 7,
    maxWidth: 250,
  },
});
