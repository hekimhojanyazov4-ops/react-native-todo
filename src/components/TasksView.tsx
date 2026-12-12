import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TaskItem } from '../types/todo';

interface Props {
  tasks: TaskItem[];
  onAddTask: (title: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

type TaskFilter = 'all' | 'active' | 'completed';

export const TasksView: React.FC<Props> = ({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}) => {
  const [input, setInput] = useState('');
  const [filter, setFilter] = useState<TaskFilter>('all');

  const handleSubmit = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    onAddTask(trimmed);
    setInput('');
  };

  const filteredTasks = useMemo(() => {
    if (filter === 'active') return tasks.filter((t) => !t.completed);
    if (filter === 'completed') return tasks.filter((t) => t.completed);
    return tasks;
  }, [tasks, filter]);

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Zadaçalar</Text>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Täze zadaça ýazyň..."
          value={input}
          onChangeText={setInput}
          onSubmitEditing={handleSubmit}
        />
        <TouchableOpacity style={styles.addBtn} onPress={handleSubmit}>
          <Ionicons name="add" size={22} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <View style={styles.filterRow}>
        {(
          [
            { key: 'all', label: 'Ählisi' },
            { key: 'active', label: 'Açyk' },
            { key: 'completed', label: 'Tamamlanan' },
          ] as const
        ).map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.filterBtn, filter === tab.key && styles.activeFilter]}
            onPress={() => setFilter(tab.key)}
          >
            <Text
              style={[
                styles.filterText,
                filter === tab.key && styles.activeFilterText,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredTasks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.taskCard}>
            <TouchableOpacity
              style={styles.taskLeft}
              onPress={() => onToggleTask(item.id)}
              activeOpacity={0.7}
            >
              <Ionicons
                name={item.completed ? 'checkbox' : 'square-outline'}
                size={24}
                color={item.completed ? '#16a34a' : '#64748b'}
              />
              <Text
                style={[styles.taskTitle, item.completed && styles.completedText]}
              >
                {item.title}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => onDeleteTask(item.id)} hitSlop={8}>
              <Ionicons name="trash-outline" size={20} color="#dc2626" />
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Bu bölümde zadaça ýok.</Text>
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 14,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    fontSize: 15,
    color: '#0f172a',
  },
  addBtn: {
    backgroundColor: '#2563eb',
    width: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
  },
  activeFilter: { backgroundColor: '#0f172a' },
  filterText: { color: '#334155', fontWeight: '600', fontSize: 13 },
  activeFilterText: { color: '#ffffff' },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
  },
  taskLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
    paddingRight: 10,
  },
  taskTitle: { fontSize: 16, color: '#0f172a', flexShrink: 1 },
  completedText: { textDecorationLine: 'line-through', color: '#94a3b8' },
  listContent: { paddingBottom: 24 },
  emptyText: {
    textAlign: 'center',
    color: '#64748b',
    marginTop: 32,
    fontSize: 15,
  },
});
