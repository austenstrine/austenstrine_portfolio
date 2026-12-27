'use client';

import { useRef, useState } from 'react';
import {
	educationExperienceRoles,
	extracurricularExperienceRoles,
	workExperienceRoles,
	type ExperienceKind,
	type ExperienceRole,
} from '../../../data/experience';
import { useExperienceLive } from '../../../lib/use-experience-live';
import { ExperiencePrintSheet } from '../ExperiencePrintSheet';
import { ExperienceFilterBar } from './ExperienceFilterBar';
import { ExperienceSectionHeader } from './ExperienceSectionHeader';
import { ExperienceTimelines } from './ExperienceTimelines';
import { matchesKindInclude } from './experienceSectionHelpers';
import { useExperienceRolePin } from './useExperienceRolePin';
import { useExperienceStickyDock } from './useExperienceStickyDock';
import type { ExperienceTimelineBlock } from './proptype';

export function ExperienceSection() {
	useExperienceLive();
	const [selectedKinds, setSelectedKinds] = useState<ExperienceKind[]>([
		'software',
	]);
	const [peekedIds, setPeekedIds] = useState<string[]>([]);
	const [filtersOpen, setFiltersOpen] = useState(true);
	const sectionRef = useRef<HTMLElement>(null);
	const sentinelRef = useRef<HTMLDivElement>(null);
	const slotRef = useRef<HTMLDivElement>(null);
	const stickyRef = useRef<HTMLDivElement>(null);
	const timelinesRef = useRef<HTMLDivElement>(null);

	useExperienceStickyDock({
		barRef: stickyRef,
		filtersOpen,
		sectionRef,
		sentinelRef,
		slotRef,
	});

	const { pinFromSticky } = useExperienceRolePin({
		peekedIds,
		selectedKinds,
		stickyRef,
		timelinesRef,
	});

	function inScope(role: ExperienceRole) {
		return matchesKindInclude(selectedKinds, role.kind);
	}

	function toggleKind(kind: ExperienceKind) {
		pinFromSticky();
		setSelectedKinds((current) => (
			current.includes(kind)
				? current.filter((row) => row !== kind)
				: [...current, kind]
		));
	}

	function peekRole(id: string) {
		pinFromSticky(id);
		setPeekedIds((current) => (
			current.includes(id) ? current : [...current, id]
		));
	}

	function hidePeek(id: string) {
		pinFromSticky(id);
		setPeekedIds((current) => current.filter((row) => row !== id));
	}

	function togglePeek(id: string) {
		if(peekedIds.includes(id)) {
			hidePeek(id);
			return;
		}

		peekRole(id);
	}

	/**
	 * Three category timelines; shared kind includes ANDs with each
	 * (in-scope = selected kind; else peekable — same UX as before).
	 */
	const timelineBlocks: ExperienceTimelineBlock[] = [
		{
			id: 'work-experience',
			title: 'Work experience',
			roles: workExperienceRoles,
		},
		{
			id: 'education',
			title: 'Education',
			roles: educationExperienceRoles,
		},
		{
			id: 'extracurricular',
			title: 'Extra-Curricular',
			roles: extracurricularExperienceRoles,
		},
	];

	const expandedRoles = timelineBlocks.flatMap((block) => (
		block.roles.filter((role) => (
			inScope(role) || peekedIds.includes(role.id)
		))
	));
	const selectedForPrintCount = expandedRoles.length;
	const canPrintSelected = selectedForPrintCount > 0;

	return (
		<section
			className="
				rounded-none
				border
				border-slate-200
				bg-white
				px-gutter
				py-8
				shadow-sm
				sm:rounded-2xl
			"
			id="experience"
			ref={sectionRef}
		>
			<ExperiencePrintSheet roles={expandedRoles} />
			<ExperienceSectionHeader />
			<ExperienceFilterBar
				canPrintSelected={canPrintSelected}
				filtersOpen={filtersOpen}
				onToggleFilters={() => setFiltersOpen((open) => !open)}
				onToggleKind={toggleKind}
				selectedForPrintCount={selectedForPrintCount}
				selectedKinds={selectedKinds}
				sentinelRef={sentinelRef}
				slotRef={slotRef}
				stickyRef={stickyRef}
			/>
			<ExperienceTimelines
				hidePeek={hidePeek}
				inScope={inScope}
				peekRole={peekRole}
				peekedIds={peekedIds}
				timelineBlocks={timelineBlocks}
				timelinesRef={timelinesRef}
				togglePeek={togglePeek}
			/>
		</section>
	);
}
