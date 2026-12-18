'use client';

import { useLayoutEffect, type RefObject } from 'react';
import {
	snapCssPixel,
	STICKY_MOBILE_MQ,
	STICKY_SCROLL_DELTA,
	STICKY_SHOW_TOP,
} from './experienceSectionHelpers';

export function useExperienceStickyDock({
	barRef,
	filtersOpen,
	sectionRef,
	sentinelRef,
	slotRef,
}: {
	barRef: RefObject<HTMLDivElement>;
	filtersOpen: boolean;
	sectionRef: RefObject<HTMLElement>;
	sentinelRef: RefObject<HTMLDivElement>;
	slotRef: RefObject<HTMLDivElement>;
}) {
	useLayoutEffect(() => {
		const sectionNode = sectionRef.current;
		const sentinelNode = sentinelRef.current;
		const slotNode = slotRef.current;
		const barNode = barRef.current;
		if(!sectionNode || !sentinelNode || !slotNode || !barNode) {
			return;
		}

		const sectionEl: HTMLElement = sectionNode;
		const sentinelEl: HTMLDivElement = sentinelNode;
		const slotEl: HTMLDivElement = slotNode;
		const barEl: HTMLDivElement = barNode;
		const mobileMq = window.matchMedia(STICKY_MOBILE_MQ);

		let frame = 0;
		let stuck = false;
		let barHidden = false;
		let lastScrollY = window.scrollY;
		const box = {
			left: 0,
			width: 0,
		};

		function write(
			el: HTMLElement,
			key: 'height' | 'left' | 'position' | 'top' | 'transform' | 'width',
			value: string,
		) {
			if(el.style[key] !== value) {
				el.style[key] = value;
			}
		}

		function canAutoHide() {
			return !filtersOpen && mobileMq.matches;
		}

		function measureBox() {
			const sectionRect = sectionEl.getBoundingClientRect();
			const styles = getComputedStyle(sectionEl);
			const borderLeft = Number.parseFloat(styles.borderLeftWidth);
			const borderRight = Number.parseFloat(styles.borderRightWidth);
			box.left = snapCssPixel(sectionRect.left + borderLeft);
			box.width = snapCssPixel(
				sectionRect.width - borderLeft - borderRight,
			);
		}

		function release() {
			write(slotEl, 'height', '');
			barEl.removeAttribute('data-stuck');
			barEl.removeAttribute('data-hidden');
			write(barEl, 'position', '');
			write(barEl, 'top', '');
			write(barEl, 'left', '');
			write(barEl, 'width', '');
			write(barEl, 'transform', '');
			if(barEl.style.pointerEvents) {
				barEl.style.pointerEvents = '';
			}
		}

		function dock() {
			const sentinelRect = sentinelEl.getBoundingClientRect();
			const sectionRect = sectionEl.getBoundingClientRect();
			const y = Math.max(0, window.scrollY);
			const delta = y - lastScrollY;

			if(sentinelRect.bottom <= 0) {
				stuck = true;
			}
			else if(sentinelRect.top >= 0) {
				stuck = false;
			}

			if(!stuck) {
				barHidden = false;
				lastScrollY = y;
				release();
				return;
			}

			if(canAutoHide()) {
				// Sentinel just crossed → keep bar visible near stick start.
				if(sentinelRect.bottom > -STICKY_SHOW_TOP) {
					barHidden = false;
					lastScrollY = y;
				}
				else if(delta > STICKY_SCROLL_DELTA) {
					barHidden = true;
					lastScrollY = y;
				}
				else if(delta < -STICKY_SCROLL_DELTA) {
					barHidden = false;
					lastScrollY = y;
				}
			}
			else {
				barHidden = false;
				lastScrollY = y;
			}

			if(barEl.style.position !== 'fixed') {
				measureBox();
			}

			// Reserve the in-flow bar height on the slot BEFORE taking the
			// bar out of flow. Reading offsetHeight after position:fixed
			// forces a reflow with a collapsed slot; scroll anchoring then
			// eats homepage hash scroll-margin (#featured-build lands on
			// the title instead of the frost gutter above the card).
			// Keep spacer at full bar height while hidden — collapsing it
			// to 0 also fights auto-hide via the same anchor loop.
			barEl.setAttribute('data-stuck', '');
			barEl.setAttribute(
				'data-hidden',
				barHidden
					? 'true'
					: 'false',
			);
			if(barEl.style.position !== 'fixed') {
				write(slotEl, 'height', `${barEl.offsetHeight}px`);
			}
			write(barEl, 'position', 'fixed');
			write(barEl, 'left', `${box.left}px`);
			write(barEl, 'width', `${box.width}px`);
			const height = barEl.offsetHeight;
			write(slotEl, 'height', `${height}px`);
			write(barEl, 'top', `${
				snapCssPixel(Math.min(0, sectionRect.bottom - height))
			}px`);
			write(
				barEl,
				'transform',
				barHidden
					? 'translateY(-100%)'
					: 'translateY(0)',
			);
			barEl.style.pointerEvents = barHidden
				? 'none'
				: '';
		}

		function onFrame() {
			frame = 0;
			dock();
		}

		function requestDock() {
			if(frame !== 0) {
				return;
			}

			frame = window.requestAnimationFrame(onFrame);
		}

		function onResize() {
			measureBox();
			requestDock();
		}

		function onFocusCapture() {
			if(!barHidden) {
				return;
			}

			barHidden = false;
			requestDock();
		}

		measureBox();
		dock();
		window.addEventListener('scroll', requestDock, { passive: true });
		window.addEventListener('resize', onResize);
		mobileMq.addEventListener('change', onResize);
		barEl.addEventListener('focusin', onFocusCapture);
		const observer = new ResizeObserver(onResize);
		observer.observe(sectionEl);
		observer.observe(barEl);

		return () => {
			if(frame !== 0) {
				window.cancelAnimationFrame(frame);
			}

			window.removeEventListener('scroll', requestDock);
			window.removeEventListener('resize', onResize);
			mobileMq.removeEventListener('change', onResize);
			barEl.removeEventListener('focusin', onFocusCapture);
			observer.disconnect();
			release();
		};
	}, [barRef, filtersOpen, sectionRef, sentinelRef, slotRef]);
}
