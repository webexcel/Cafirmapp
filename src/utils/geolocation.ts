import { Platform, PermissionsAndroid } from "react-native";
import Geolocation from "react-native-geolocation-service";

export interface LocationCoords {
	latitude: number;
	longitude: number;
}

export type WorkMode = "office" | "remote";

const OFFICE_LATITUDE = 13.141954;
const OFFICE_LONGITUDE = 80.249285;
const OFFICE_RADIUS_METERS = 50;

// Location fix quality: stop early once this accurate, else give up after MAX_WAIT_MS
const GOOD_ACCURACY_M = 25;
const MAX_WAIT_MS = 8000;

async function requestAndroidPermission(): Promise<boolean> {
	const granted = await PermissionsAndroid.request(
		PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
		{
			title: "Location Permission",
			message: "This app needs access to your location for attendance tracking.",
			buttonPositive: "OK",
		},
	);
	return granted === PermissionsAndroid.RESULTS.GRANTED;
}

function getDistanceInMeters(
	lat1: number,
	lon1: number,
	lat2: number,
	lon2: number,
): number {
	const toRad = (deg: number) => (deg * Math.PI) / 180;
	const R = 6371000;
	const dLat = toRad(lat2 - lat1);
	const dLon = toRad(lon2 - lon1);
	const a =
		Math.sin(dLat / 2) * Math.sin(dLat / 2) +
		Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
		Math.sin(dLon / 2) * Math.sin(dLon / 2);
	const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
	return R * c;
}

export function isWithinOffice(coords: LocationCoords): boolean {
	const distance = getDistanceInMeters(
		coords.latitude,
		coords.longitude,
		OFFICE_LATITUDE,
		OFFICE_LONGITUDE,
	);
	return distance <= OFFICE_RADIUS_METERS;
}

// Classify a login/logout for the "log, don't block" policy: within the office
// geofence is "office", anywhere else (or an unavailable location) is "remote".
export function getWorkMode(coords: LocationCoords | null): WorkMode {
	return coords && isWithinOffice(coords) ? "office" : "remote";
}

export async function getCurrentLocation(): Promise<LocationCoords | null> {
	if (Platform.OS === "android") {
		const hasPermission = await requestAndroidPermission();
		if (!hasPermission) {
			return null;
		}
	}

	// Watch GPS for a few seconds and keep the most accurate reading, instead
	// of taking the first (often a coarse Wi-Fi/cell or cached) fix. Stops as
	// soon as a reading is accurate to GOOD_ACCURACY_M.
	return new Promise((resolve) => {
		let best: { latitude: number; longitude: number; accuracy: number } | null = null;
		let done = false;
		let watchId: number | null = null;

		const finish = () => {
			if (done) return;
			done = true;
			if (watchId !== null) Geolocation.clearWatch(watchId);
			clearTimeout(timer);
			resolve(best ? { latitude: best.latitude, longitude: best.longitude } : null);
		};
		const timer = setTimeout(finish, MAX_WAIT_MS);

		watchId = Geolocation.watchPosition(
			(position) => {
				const { latitude, longitude, accuracy } = position.coords;
				const acc = accuracy ?? Number.MAX_VALUE;
				if (!best || acc < best.accuracy) best = { latitude, longitude, accuracy: acc };
				if (acc <= GOOD_ACCURACY_M) finish();
			},
			() => finish(),
			{
				enableHighAccuracy: true,
				distanceFilter: 0,
				interval: 1000,
				fastestInterval: 500,
				forceRequestLocation: true,
				showLocationDialog: true,
			},
		);
	});
}
