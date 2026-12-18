import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Button } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { colors } from '../../../theme';
import { formatTimerDisplay } from '../../../utils/dateFormat';

interface AttendanceWidgetProps {
	isActive: boolean;
	isLoading: boolean;
	/** Getting a GPS fix (and saving the punch): show text, ignore taps */
	isLocating?: boolean;
	completedSeconds: number;
	activeElapsedSeconds: number;
	loginTime?: string | null;
	pincode?: string | null;
	onToggle: () => void;
}

const AttendanceWidget: React.FC<AttendanceWidgetProps> = ({ isActive, isLoading, isLocating = false, completedSeconds, activeElapsedSeconds, loginTime, pincode, onToggle }) => {
	const [tickSeconds, setTickSeconds] = useState(activeElapsedSeconds);
	const intervalRef = useRef<NodeJS.Timeout | null>(null);

	useEffect(() => {
		if (intervalRef.current) {
			clearInterval(intervalRef.current);
			intervalRef.current = null;
		}

		if (isActive) {
			setTickSeconds(activeElapsedSeconds);
			intervalRef.current = setInterval(() => {
				setTickSeconds((s) => s + 1);
			}, 1000);
		} else {
			setTickSeconds(0);
		}

		return () => {
			if (intervalRef.current) clearInterval(intervalRef.current);
		};
	}, [isActive, activeElapsedSeconds]);

	const totalSeconds = completedSeconds + tickSeconds;

	return (
		<View style={styles.card}>
			{/* Header */}
			<View style={styles.header}>
				<View style={styles.headLeft}>
					<View style={styles.headIcon}>
						<Icon name="calendar-check" size={18} color={colors.white} />
					</View>
					<Text style={styles.heading}>Attendance</Text>
				</View>
				<View style={[styles.statusBadge, { backgroundColor: (isActive ? colors.success : colors.disabled) + '1A' }]}>
					<View style={[styles.statusDot, { backgroundColor: isActive ? colors.success : colors.disabled }]} />
					<Text style={[styles.statusText, { color: isActive ? colors.success : colors.textSecondary }]}>
						{isActive ? 'Active' : 'Inactive'}
					</Text>
				</View>
			</View>

			{/* Total Time */}
			<View style={styles.timeRow}>
				<View style={styles.timerIcon}>
					<Icon name="timer-outline" size={22} color={colors.primary} />
				</View>
				<Text style={styles.timeValue}>{formatTimerDisplay(totalSeconds)}</Text>
				<Text style={styles.timeLabel}>Total Today</Text>
			</View>

			{/* Login time + pincode */}
			{!!(loginTime || pincode) && (
				<View style={styles.locRow}>
					{!!loginTime && (
						<View style={styles.locItem}>
							<Icon name="login" size={14} color={colors.textSecondary} />
							<Text style={styles.locText}>{isActive ? "Logged in at" : "Last login"} {loginTime.slice(0, 5)}</Text>
						</View>
					)}
					{!!pincode && (
						<View style={styles.pinChip}>
							<Icon name="map-marker" size={13} color={colors.primary} />
							<Text style={styles.pinText}>{pincode}</Text>
						</View>
					)}
				</View>
			)}

			{/* Toggle Button */}
			<Button
				mode="contained"
				// Busy: show "Fetching your location..." (no spinner) and ignore taps
				onPress={isLocating || isLoading ? undefined : onToggle}
				accessibilityState={{ busy: isLocating || isLoading }}
				style={[styles.clockBtn, { backgroundColor: isActive ? colors.error : colors.success }]}
				contentStyle={{ height: 48 }}
				labelStyle={{ fontWeight: '600', fontSize: 15 }}
				icon={isLocating || isLoading ? 'crosshairs-gps' : isActive ? 'stop-circle-outline' : 'play-circle-outline'}
			>
				{isLocating || isLoading ? 'Fetching your location…' : isActive ? 'Logout' : 'Login'}
			</Button>
		</View>
	);
};

const styles = StyleSheet.create({
	card: {
		backgroundColor: colors.surface,
		borderRadius: 18,
		padding: 16,
		marginBottom: 16,
		elevation: 2,
		shadowColor: '#1E1B4B',
		shadowOffset: { width: 0, height: 4 },
		shadowOpacity: 0.06,
		shadowRadius: 10,
	},
	headLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
	headIcon: {
		width: 32, height: 32, borderRadius: 10, backgroundColor: colors.success,
		alignItems: 'center', justifyContent: 'center',
	},
	timerIcon: {
		width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primarySoft,
		alignItems: 'center', justifyContent: 'center',
	},
	header: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		marginBottom: 12,
	},
	heading: {
		fontSize: 16,
		fontWeight: '800',
		color: colors.text,
	},
	statusBadge: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingHorizontal: 10,
		paddingVertical: 4,
		borderRadius: 12,
	},
	statusDot: {
		width: 8,
		height: 8,
		borderRadius: 4,
		marginRight: 6,
	},
	statusText: {
		fontSize: 12,
		fontWeight: '600',
	},
	timeRow: {
		flexDirection: 'row',
		alignItems: 'center',
		marginBottom: 14,
	},
	timeValue: {
		fontSize: 26,
		fontWeight: '800',
		color: colors.text,
		marginLeft: 12,
		fontVariant: ['tabular-nums'],
	},
	timeLabel: {
		fontSize: 12,
		color: colors.textSecondary,
		marginLeft: 8,
	},
	locRow: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		marginTop: -4,
		marginBottom: 14,
	},
	locItem: {
		flexDirection: "row",
		alignItems: "center",
	},
	locText: {
		fontSize: 12,
		color: colors.textSecondary,
		marginLeft: 6,
	},
	pinChip: {
		flexDirection: "row",
		alignItems: "center",
		backgroundColor: colors.primarySoft,
		borderRadius: 12,
		paddingHorizontal: 8,
		paddingVertical: 3,
	},
	pinText: {
		fontSize: 12,
		fontWeight: "700",
		color: colors.primary,
		marginLeft: 3,
	},
	clockBtn: {
		borderRadius: 14,
	},
});

export default AttendanceWidget;
