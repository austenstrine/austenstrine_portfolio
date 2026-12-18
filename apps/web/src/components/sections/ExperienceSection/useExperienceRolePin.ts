'use client';

import {
	useLayoutEffect,
	useRef,
	type RefObject,
} from 'react';
import { PIN_MS } from './experienceSectionHelpers';

export function useExperienceRolePin({
	peekedIds,
	selectedKinds,
	stickyRef,
	timelinesRef,
}: {
	peekedIds: string[];
	selectedKinds: string[];
	stickyRef: RefObject<HTMLDivElement>;
	timelinesRef: RefObject<HTMLDivElement>;
}) {
	const pinRef = useRef<{ id: string; offset: number } | null>(null);
	const pinUntilRef = useRef(0);

	function pinFromSticky(preferredId?: string) {
		const sticky = stickyRef.current;
		const timelines = timelinesRef.current;
		if(!sticky || !timelines) {
			return;
		}

		const stickyBottom = sticky.getBoundingClientRect().bottom;
		let item: HTMLElement | null = preferredId
			? timelines.querySelector(`[data-role-mark="${preferredId}"]`)
			: null;

		if(!item) {
			const rows = timelines.querySelectorAll<HTMLElement>('[data-role-id]');
			for(const row of rows) {
				if(row.getBoundingClientRect().bottom > stickyBottom + 8) {
					item = row.querySelector('[data-role-mark]') ?? row;
					break;
				}
			}
		}

		const id = item?.dataset.roleMark ?? item?.dataset.roleId;
		if(!item || !id) {
			return;
		}

		pinRef.current = {
			id,
			offset: item.getBoundingClientRect().top - stickyBottom,
		};
		pinUntilRef.current = performance.now() + PIN_MS;
	}

	function applyPin() {
		const pin = pinRef.current;
		const sticky = stickyRef.current;
		const timelines = timelinesRef.current;
		if(!pin || !sticky || !timelines || performance.now() > pinUntilRef.current) {
			return;
		}

		const item = timelines.querySelector<HTMLElement>(
			`[data-role-mark="${pin.id}"]`,
		) ?? timelines.querySelector<HTMLElement>(
			`[data-role-id="${pin.id}"]`,
		);
		if(!item) {
			return;
		}

		const delta = item.getBoundingClientRect().top
			- sticky.getBoundingClientRect().bottom
			- pin.offset;
		if(Math.abs(delta) > 0.5) {
			window.scrollBy(0, delta);
		}
	}

	useLayoutEffect(() => {
		if(!pinRef.current) {
			return;
		}

		applyPin();
		const timelines = timelinesRef.current;
		if(!timelines) {
			return;
		}

		const observer = new ResizeObserver(() => applyPin());
		observer.observe(timelines);
		const timer = window.setTimeout(() => {
			observer.disconnect();
			pinRef.current = null;
		}, PIN_MS);

		return () => {
			observer.disconnect();
			window.clearTimeout(timer);
		};
	}, [peekedIds, selectedKinds, timelinesRef]);

	return {
		pinFromSticky,
	};
}
