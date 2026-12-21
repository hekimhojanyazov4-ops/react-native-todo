import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { NoteItem } from "../types/todo";
import { AppTheme } from "../theme/themes";
import { Translations } from "../i18n/translations";

interface Props {
  item: NoteItem;
  theme: AppTheme;
  t: Translations;
  isSecret?: boolean;
  onEdit: (note: NoteItem) => void;
  onToggleComplete: (id: string) => void;
  onDelete: (id: string) => void;
}

const formatterCache = new Map<string, Intl.DateTimeFormat | null>();

const formatDate = (timestamp: number, locale: string): string => {
  let formatter = formatterCache.get(locale);

  if (formatter === undefined) {
    try {
      formatter = new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      formatter = null;
    }
    formatterCache.set(locale, formatter);
  }

  const date = new Date(timestamp);
  if (formatter) {
    return formatter.format(date);
  }

  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const NoteCard = React.memo(function NoteCard({
  item,
  theme,
  t,
  isSecret = false,
  onEdit,
  onToggleComplete,
  onDelete,
}: Props) {
  const formattedDate = useMemo(
    () => formatDate(item.updatedAt, t.locale),
    [item.updatedAt, t.locale],
  );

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
        onDelete(item.id);
      } else {
        isDeletingRef.current = false;
      }
    });
  }, [item.id, onDelete, rowOpacity, rowTranslateX]);

  const accentColor = isSecret ? theme.vaultPrimary : theme.primary;
  const accentSoft = isSecret ? theme.vaultSoft : theme.primarySoft;
  const borderColor = isSecret ? theme.vaultBorder : theme.border;

  return (
    <Animated.View
      style={[
        styles.noteCard,
        {
          backgroundColor: theme.surface,
          borderColor,
          shadowColor: theme.shadowColor,
          opacity: rowOpacity,
          transform: [{ translateX: rowTranslateX }],
        },
        item.completed && styles.completedCard,
      ]}
    >
      <View style={[styles.accentRail, { backgroundColor: item.completed ? theme.muted : accentColor }]} />

      <View style={styles.cardBody}>
        <View style={styles.noteTopRow}>
          <View style={[styles.noteCategory, { backgroundColor: accentSoft }]}>
            <Ionicons
              name={isSecret ? "lock-closed" : "sparkles"}
              size={10}
              color={accentColor}
            />
            <Text style={[styles.noteCategoryText, { color: accentColor }]}>
              {t.categoryLabels[item.category]}
            </Text>
          </View>

          <View style={styles.dateWrap}>
            <Ionicons name="time-outline" size={12} color={theme.muted} />
            <Text style={[styles.noteDate, { color: theme.muted }]}>
              {formattedDate}
            </Text>
          </View>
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
              { color: item.completed ? theme.muted : theme.title },
              item.completed && styles.completedNoteTitle,
            ]}
            numberOfLines={2}
          >
            {item.title}
          </Text>

          {!!item.content && (
            <Text
              style={[
                styles.noteDescription,
                { color: item.completed ? theme.muted : theme.text },
              ]}
              numberOfLines={3}
            >
              {item.content}
            </Text>
          )}
        </Pressable>

        <View style={[styles.noteFooter, { borderTopColor: theme.border }]}>
          <Pressable
            style={({ pressed }) => [
              styles.noteAction,
              {
                backgroundColor: item.completed
                  ? theme.successSoft
                  : theme.surfaceSecondary,
              },
              pressed && styles.actionPressed,
            ]}
            onPress={() => onToggleComplete(item.id)}
            hitSlop={8}
          >
            <Animated.View style={{ transform: [{ scale: checkScale }] }}>
              <Ionicons
                name={
                  item.completed
                    ? "checkmark-circle"
                    : "ellipse-outline"
                }
                size={17}
                color={item.completed ? theme.success : theme.muted}
              />
            </Animated.View>

            <Text
              style={[
                styles.noteActionText,
                { color: item.completed ? theme.success : theme.text },
              ]}
            >
              {item.completed ? t.completedBtn : t.completeBtn}
            </Text>
          </Pressable>

          <View style={styles.noteRightActions}>
            <Pressable
              style={({ pressed }) => [
                styles.iconButton,
                { backgroundColor: theme.surfaceSecondary },
                pressed && styles.iconButtonPressed,
              ]}
              onPress={() => onEdit(item)}
              hitSlop={8}
              accessibilityLabel={t.editLabel}
            >
              <Ionicons name="create-outline" size={17} color={theme.text} />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.iconButton,
                { backgroundColor: theme.dangerSoft },
                pressed && styles.iconButtonPressed,
              ]}
              onPress={handleDeletePress}
              hitSlop={8}
              accessibilityLabel={t.deleteLabel}
            >
              <Ionicons name="trash-outline" size={16} color={theme.danger} />
            </Pressable>
          </View>
        </View>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  noteCard: {
    flexDirection: "row",
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 12,
    overflow: "hidden",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
  },

  completedCard: {
    opacity: 0.82,
  },

  accentRail: {
    width: 4,
  },

  cardBody: {
    flex: 1,
    padding: 15,
  },

  noteTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 11,
  },

  noteCategory: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },

  noteCategoryText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.1,
  },

  dateWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  noteDate: {
    fontSize: 11,
    fontWeight: "500",
  },

  noteContent: {
    paddingBottom: 13,
  },

  noteTitle: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 22,
    letterSpacing: -0.25,
    marginBottom: 5,
  },

  completedNoteTitle: {
    textDecorationLine: "line-through",
  },

  noteDescription: {
    fontSize: 13,
    lineHeight: 19,
  },

  noteFooter: {
    borderTopWidth: 1,
    paddingTop: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  noteAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },

  noteActionText: {
    fontSize: 12,
    fontWeight: "600",
  },

  noteRightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  cardPressed: {
    opacity: 0.78,
  },

  actionPressed: {
    opacity: 0.68,
    transform: [{ scale: 0.96 }],
  },

  iconButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.9 }],
  },
});
