import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';
import { colors, initialsOf } from '../../../theme';
import type { RootState } from '../../../app/store';

const greeting = () => {
	const h = new Date().getHours();
	if (h < 12) return 'Good morning';
	if (h < 17) return 'Good afternoon';
	return 'Good evening';
};

// Dashboard hero: greeting, name and identity chips on the brand colour
const UserInfoCard: React.FC = () => {
	const user = useSelector((state: RootState) => state.auth.user);
	const name = user?.name || 'User';

	return (
		<View style={styles.card}>
			{/* soft decorative circles */}
			<View style={[styles.bubble, styles.bubbleA]} />
			<View style={[styles.bubble, styles.bubbleB]} />

			<View style={styles.row}>
				<View style={styles.info}>
					<Text style={styles.greet}>{greeting()} 👋</Text>
					<Text style={styles.name} numberOfLines={1}>{name}</Text>
				</View>
				<View style={styles.avatar}>
					<Text style={styles.avatarText}>{initialsOf(name)}</Text>
				</View>
			</View>

			<View style={styles.chips}>
				{!!user?.email && (
					<View style={styles.chip}>
						<Icon name="email-outline" size={13} color={colors.white} />
						<Text style={styles.chipText} numberOfLines={1}>{user.email}</Text>
					</View>
				)}
				<View style={styles.chip}>
					<Icon name="card-account-details-outline" size={13} color={colors.white} />
					<Text style={styles.chipText}>EMP-{user?.employee_id || '—'}</Text>
				</View>
			</View>
		</View>
	);
};

const styles = StyleSheet.create({
	card: {
		backgroundColor: colors.primary,
		borderRadius: 20,
		padding: 18,
		marginBottom: 16,
		overflow: 'hidden',
		shadowColor: colors.primary,
		shadowOffset: { width: 0, height: 8 },
		shadowOpacity: 0.25,
		shadowRadius: 16,
		elevation: 6,
	},
	bubble: { position: 'absolute', borderRadius: 200, backgroundColor: 'rgba(255,255,255,0.08)' },
	bubbleA: { width: 180, height: 180, top: -70, right: -50 },
	bubbleB: { width: 120, height: 120, bottom: -60, right: 70 },
	row: { flexDirection: 'row', alignItems: 'center' },
	info: { flex: 1 },
	greet: { fontSize: 13, color: '#C7D2FE', fontWeight: '500' },
	name: { fontSize: 22, fontWeight: '800', color: colors.white, marginTop: 2 },
	avatar: {
		width: 52, height: 52, borderRadius: 26, backgroundColor: colors.white,
		alignItems: 'center', justifyContent: 'center', marginLeft: 12,
	},
	avatarText: { fontSize: 18, fontWeight: '800', color: colors.primary },
	chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
	chip: {
		flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%',
		backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12,
	},
	chipText: { fontSize: 12, color: colors.white, fontWeight: '500', flexShrink: 1 },
});

export default UserInfoCard;
