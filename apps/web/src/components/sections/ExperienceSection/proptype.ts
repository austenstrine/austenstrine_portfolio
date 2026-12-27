import type { RefObject } from 'react';
import type {
	ExperienceHighlight,
	ExperienceKind,
	ExperienceRole,
} from '../../../data/experience';

export type DateConnectorRangeProps = {
	range: string;
	roleId: string;
};

export type PeekToggleProps = {
	expanded: boolean;
	onClick: () => void;
	range: string;
	roleId: string;
	title: string;
};

export type ExperienceHighlightRowProps = {
	highlight: ExperienceHighlight;
	defaultOpen: boolean;
	roleId: string;
};

export type ExperienceRoleCardProps = {
	className?: string;
	role: ExperienceRole;
};

export type FacetCheckProps = {
	checked: boolean;
	count: number;
	label: string;
	onChange: () => void;
};

export type SaveSelectedPdfButtonProps = {
	disabled: boolean;
	onClick: () => void;
};

export type ExperienceTimelineListProps = {
	hidePeek: (id: string) => void;
	inScope: (role: ExperienceRole) => boolean;
	peekRole: (id: string) => void;
	peekedIds: string[];
	roles: ExperienceRole[];
	togglePeek: (id: string) => void;
};

export type ExperienceTimelineBlock = {
	id: string;
	title: string;
	roles: ExperienceRole[];
};

export type ExperienceFilterBarProps = {
	canPrintSelected: boolean;
	filtersOpen: boolean;
	onToggleFilters: () => void;
	onToggleKind: (kind: ExperienceKind) => void;
	selectedForPrintCount: number;
	selectedKinds: ExperienceKind[];
	sentinelRef: RefObject<HTMLDivElement>;
	slotRef: RefObject<HTMLDivElement>;
	stickyRef: RefObject<HTMLDivElement>;
};

export type ExperienceTimelinesProps = {
	hidePeek: (id: string) => void;
	inScope: (role: ExperienceRole) => boolean;
	peekRole: (id: string) => void;
	peekedIds: string[];
	timelineBlocks: ExperienceTimelineBlock[];
	timelinesRef: RefObject<HTMLDivElement>;
	togglePeek: (id: string) => void;
};
