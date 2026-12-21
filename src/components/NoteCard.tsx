import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { NoteItem } from "../types/todo";

interface Props {
  item: NoteItem;
  onEdit: (note: NoteItem) => void;
  onToggleComplete: (id: string) => void;
  onDelete: (id: string) => void;
}

const COLORS = {
  surface: "#FFFFFF",
  surfaceSecondary: "#EFF2ED",
  primary: "#39765A",
  title: "#202923",
  text: "#667168",
  muted: "#98A199",
  border: "#E6EAE4",
  danger: "#C66B68",
};

const dateFormatter = (() => {
  try {
    return new Intl.DateTimeFormat("tk-TM", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return null;
  }
})();

const formatDate = (timestamp: number): string => {
  const date = new Date(timestamp);

  if (dateFormatter) {
    return dateFormatter.format(date);
  }

  return date.toLocaleDateString("tk-TM", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const NoteCard = React.memo(function NoteCard({
  item,
  onEdit,
  onToggleComplete,
  onDelete,
}: Props) {
  const formattedDate = useMemo(
    () => formatDate(item.updatedAt),
    [item.updatedAt],
  );

  const rowOpacity = useRef(new Animated.Value(1)).current;
  const rowTranslateX = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(1)).current;
  const isDeletingRef = useRef(false);
  const prevCompletedRef = useRef(item.completed);

  useEffect(() => {
    if (prevCompletedRef.current === item.completed) return;
    prevCompletedRef.current = item.completed;

    checkScale.setValue(0.78);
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
        onDelete(item.id);
      } else {
        isDeletingRef.current = false;
      }
    });
  }, [item.id, onDelete, rowOpacity, rowTranslateX]);

  return (
    <Animated.View
      style={[
        styles.noteCard,
        {
          opacity: rowOpacity,
          transform: [{ translateX: rowTranslateX }],
        },
      ]}
    >
      <View style={styles.noteTopRow}>
        <View style={styles.noteCategory}>
          <View style={styles.categoryDot} />

          <Text style={styles.noteCategoryText}>{item.category}</Text>
        </View>

        <Text style={styles.noteDate}>{formattedDate}</Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.noteContent,
          pressed && styles.cardPressed,
        ]}
        onPress={() => onEdit(item)}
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
          style={({ pressed }) => [
            styles.noteAction,
            pressed && styles.actionPressed,
          ]}
          onPress={() => onToggleComplete(item.id)}
          hitSlop={8}
        >
          <Animated.View style={{ transform: [{ scale: checkScale }] }}>
            <Ionicons
              name={
                item.completed ? "checkmark-circle" : "checkmark-circle-outline"
              }
              size={19}
              color={item.completed ? COLORS.primary : COLORS.muted}
            />
          </Animated.View>

          <Text style={styles.noteActionText}>
            {item.completed ? "Tamamlandy" : "Tamamla"}
          </Text>
        </Pressable>

        <View style={styles.noteRightActions}>
          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.iconButtonPressed,
            ]}
            onPress={() => onEdit(item)}
            hitSlop={8}
            accessibilityLabel="Belligi üýtget"
          >
            <Ionicons name="create-outline" size={19} color={COLORS.text} />
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              pressed && styles.iconButtonPressed,
            ]}
            onPress={handleDeletePress}
            hitSlop={8}
            accessibilityLabel="Belligi poz"
          >
            <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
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
    fontWeight: "700",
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

  cardPressed: {
    opacity: 0.78,
  },

  actionPressed: {
    opacity: 0.65,
    transform: [{ scale: 0.96 }],
  },

  iconButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.9 }],
  },
});
