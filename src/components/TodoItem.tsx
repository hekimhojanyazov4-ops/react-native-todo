import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NoteItem } from '../types/todo';

interface Props {
  item: NoteItem;
  onToggleComplete: (id: string) => void;
  onEdit: (item: NoteItem) => void;
  onDelete: (id: string) => void;
}

export const TodoItem: React.FC<Props> = ({
  item,
  onToggleComplete,
  onEdit,
  onDelete,
}) => {
  const formattedDate = new Date(item.updatedAt).toLocaleDateString('tk-TM', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onEdit(item)}
      activeOpacity={0.8}
    >
      <View style={styles.topRow}>
        <TouchableOpacity
          onPress={() => onToggleComplete(item.id)}
          hitSlop={8}
          style={styles.checkBtn}
        >
          <Ionicons
            name={item.completed ? 'checkmark-circle' : 'ellipse-outline'}
            size={22}
            color={item.completed ? '#16a34a' : '#64748b'}
          />
        </TouchableOpacity>

        <View style={styles.textBlock}>
          <Text
            style={[styles.title, item.completed && styles.completedText]}
            numberOfLines={1}
          >
            {item.title || 'Atsyz bellik'}
          </Text>
          {!!item.content && (
            <Text
              style={[styles.content, item.completed && styles.completedText]}
              numberOfLines={3}
            >
              {item.content}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.footerRow}>
        <View style={styles.metaGroup}>
          <Text style={styles.badge}>{item.category}</Text>
          <Text style={styles.dateText}>{formattedDate}</Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity onPress={() => onEdit(item)} hitSlop={8}>
            <Ionicons name="create-outline" size={20} color="#2563eb" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onDelete(item.id)} hitSlop={8}>
            <Ionicons name="trash-outline" size={20} color="#dc2626" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  checkBtn: {
    marginTop: 2,
  },
  textBlock: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  content: {
    fontSize: 14,
    lineHeight: 20,
    color: '#334155',
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: '#94a3b8',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  metaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1d4ed8',
    backgroundColor: '#dbeafe',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  dateText: {
    fontSize: 12,
    color: '#64748b',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
});
