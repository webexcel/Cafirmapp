import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../theme';

type Status = 'pending' | 'inprogress' | 'completed' | 'low' | 'medium' | 'high' | 'critical';

const statusConfig: Record<Status, { color: string; label: string; icon: string }> = {
  pending: { color: colors.warning, label: 'Pending', icon: 'clock-outline' },
  inprogress: { color: colors.accent, label: 'In Progress', icon: 'progress-clock' },
  completed: { color: colors.success, label: 'Completed', icon: 'check-circle' },
  low: { color: colors.success, label: 'Low', icon: 'arrow-down' },
  medium: { color: colors.warning, label: 'Medium', icon: 'equal' },
  high: { color: colors.pink, label: 'High', icon: 'arrow-up' },
  critical: { color: colors.error, label: 'Critical', icon: 'alert' },
};

interface StatusBadgeProps {
  status: Status | string;
  label?: string;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label }) => {
  const key = String(status).toLowerCase() as Status;
  const config = statusConfig[key] || statusConfig.pending;
  return (
    <View style={[styles.badge, { backgroundColor: config.color + '1A' }]}>
      <Icon name={config.icon} size={12} color={config.color} />
      <Text style={[styles.text, { color: config.color }]}>{label || config.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
  },
});

export default StatusBadge;
