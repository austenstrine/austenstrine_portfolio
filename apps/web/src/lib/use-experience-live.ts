'use client';

import { useSyncExternalStore } from 'react';
import {
	getExperienceDataVersion,
	subscribeExperienceData,
} from '../data/experience';

/** Re-render when experience roles JSON is applied in memory. */
export function useExperienceLive(): number {
	return useSyncExternalStore(
		subscribeExperienceData,
		getExperienceDataVersion,
		getExperienceDataVersion,
	);
}
