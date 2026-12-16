
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NoteItem } from '../types/todo';

interface Props {
  item: NoteItem;
  onToggleComplete: (id: string) => void;
  onEdit: (item: NoteItem) => void;
  onDelete: (id: string) => void;
}

const COLORS = {
  surface: '#FFFFFF',
  border: '#EAECE9',
  title: '#202923',
  text: '#727B74',
  muted: '#A0A8A1',
  primary: '#39765A',
  primarySoft: '#EAF2EC',
  danger: '#C66B68',
  dangerSoft: '#F9EEEE',
  badge: '#F0F3F0',
};

export const TodoItem: React.FC<Props> = ({
  item,
  onToggleComplete,
  onEdit,
  onDelete,
}) => {
  const formattedDate = new Date(item.updatedAt).toLocaleDateString(
    'tk-TM',
    {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    },
  );

  return (
    <TouchableOpacity
      style={[
        styles.card,
        item.completed && styles.completedCard,
      ]}
      onPress={() => onEdit(item)}
      activeOpacity={0.92}
    >
      {/* Main content */}
      <View style={styles.main}>
        <TouchableOpacity
          style={[
            styles.checkbox,
            item.completed && styles.checkboxCompleted,
          ]}
          onPress={() => onToggleComplete(item.id)}
          hitSlop={10}
          activeOpacity={0.7}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.completed }}
          accessibilityLabel="Belligiň ýagdaýyny üýtget"
        >
          {item.completed && (
            <Ionicons
              name="checkmark"
              size={15}
              color="#FFFFFF"
            />
          )}
        </TouchableOpacity>

        <View style={styles.textBlock}>
          <Text
            style={[
              styles.title,
              item.completed && styles.completedText,
            ]}
            numberOfLines={2}
          >
            {item.title?.trim() || 'Atsyz bellik'}
          </Text>

          {!!item.content?.trim() && (
            <Text
              style={[
                styles.description,
                item.completed && styles.completedText,
              ]}
              numberOfLines={2}
            >
              {item.content}
            </Text>
          )}
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <View style={styles.metadata}>
          <View style={styles.categoryBadge}>
            <View style={styles.categoryDot} />
            <Text style={styles.categoryText} numberOfLines={1}>
              {item.category}
            </Text>
          </View>

          <View style={styles.dateContainer}>
            <Ionicons
              name="calendar-outline"
              size={13}
              color={COLORS.muted}
            />
            <Text style={styles.dateText}>
              {formattedDate}
            </Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => onEdit(item)}
            hitSlop={8}
            activeOpacity={0.7}
            accessibilityLabel="Üýtget"
          >
            <Ionicons
              name="create-outline"
              size={18}
              color={COLORS.text}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => onDelete(item.id)}
            hitSlop={8}
            activeOpacity={0.7}
            accessibilityLabel="Poz"
          >
            <Ionicons
              name="trash-outline"
              size={17}
              color={COLORS.danger}
            />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 12,
  },

  completedCard: {
    backgroundColor: '#FCFDFC',
  },

  main: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },

  checkbox: {
    width: 23,
    height: 23,
    borderRadius: 8,
    borderWidth: 1.6,
    borderColor: '#C8D0C9',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    backgroundColor: '#FFFFFF',
  },

  checkboxCompleted: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },

  textBlock: {
    flex: 1,
    minWidth: 0,
  },

  title: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
    letterSpacing: -0.3,
    color: COLORS.title,
  },

  description: {
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.text,
    marginTop: 5,
    letterSpacing: 0.05,
  },

  completedText: {
    color: COLORS.muted,
    textDecorationLine: 'line-through',
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F2EF',
    gap: 8,
  },

  metadata: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    flex: 1,
  },

  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.badge,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
    gap: 6,
    maxWidth: 130,
  },

  categoryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },

  categoryText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#53645A',
  },

  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },

  dateText: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.muted,
  },

  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },

  actionButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#F4F6F3',
    alignItems: 'center',
    justifyContent: 'center',
  },

  deleteButton: {
    backgroundColor: COLORS.dangerSoft,
  },
});
