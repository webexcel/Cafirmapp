import React from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors, colorForName } from '../../../theme';
import { formatDate } from '../../../utils/dateFormat';

interface Task {
  task_name: string;
  description: string;
  due_date: string;
  assigned_to?: { emp_name: string; photo?: string }[];
}

interface RecentTasksProps {
  data: Task[];
}

const RecentTasks: React.FC<RecentTasksProps> = ({ data }) => {
  const renderItem = ({ item }: { item: Task }) => (
    <View style={styles.item}>
      <View style={[styles.iconContainer, { backgroundColor: colorForName(item.task_name) + '1A' }]}>
        <Icon name="clipboard-text" size={20} color={colorForName(item.task_name)} />
      </View>
      <View style={styles.content}>
        <Text style={styles.taskName} numberOfLines={1}>{item.task_name}</Text>
        <Text style={styles.description} numberOfLines={1}>{item.description}</Text>
        <View style={styles.footer}>
          {item.assigned_to && item.assigned_to.length > 0 && (
            <Text style={styles.assignee} numberOfLines={1}>
              {item.assigned_to.map((a) => a.emp_name).join(', ')}
            </Text>
          )}
          <Text style={styles.date}>{formatDate(item.due_date)}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.card}>
      <View style={styles.headRow}>
        <View style={styles.headIcon}>
          <Icon name="clipboard-check" size={16} color={colors.white} />
        </View>
        <Text style={styles.heading}>Recent Tasks</Text>
      </View>
      <FlatList
        data={data}
        keyExtractor={(_, i) => String(i)}
        renderItem={renderItem}
        scrollEnabled={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <Text style={styles.empty}>No recent tasks</Text>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  headIcon: { width: 28, height: 28, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#1E1B4B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  heading: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
  },
  item: {
    flexDirection: 'row',
    paddingVertical: 10,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  taskName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  description: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  assignee: {
    fontSize: 11,
    color: colors.accent,
    flex: 1,
    marginRight: 8,
  },
  date: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  separator: {
    height: 1,
    backgroundColor: colors.border,
  },
  empty: {
    fontSize: 13,
    color: colors.disabled,
    textAlign: 'center',
    paddingVertical: 16,
  },
});

export default RecentTasks;
