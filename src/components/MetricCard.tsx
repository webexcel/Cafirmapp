import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../theme';

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: string;
  color?: string;
}

// Stat tile: solid colour icon badge, big number, label on a soft tint
const MetricCard: React.FC<MetricCardProps> = ({ title, value, icon, color = colors.accent }) => (
  <View style={[styles.card, { backgroundColor: color + '12', borderColor: color + '26' }]}>
    <View style={[styles.iconBox, { backgroundColor: color, shadowColor: color }]}>
      <Icon name={icon} size={20} color={colors.white} />
    </View>
    <Text style={styles.value}>{value}</Text>
    <Text style={[styles.title, { color }]} numberOfLines={1}>{title}</Text>
  </View>
);

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  value: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.text,
  },
  title: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
});

export default MetricCard;
