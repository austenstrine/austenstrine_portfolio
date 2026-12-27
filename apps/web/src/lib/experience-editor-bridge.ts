'use client';

import { useSyncExternalStore, type MouseEvent } from 'react';

export type ExperienceEditorSelection =
	| { kind: 'role'; roleId: string }
	| { kind: 'highlight'; roleId: string; highlightId: string }
	| { kind: 'tags'; roleId: string; highlightId?: string; detailId?: string }
	| { kind: 'thin'; roleId: string; highlightId: string }
	| { kind: 'rich'; roleId: string; highlightId: string }
	| { kind: 'homepage' }
	| { kind: 'for-target'; key: string }
	| { kind: 'for-new' };

type EditorBridgeState = {
	editMode: boolean;
	selection: ExperienceEditorSelection | null;
};

type BridgeStore = {
	state: EditorBridgeState;
	listeners: Set<() => void>;
	selectListeners: Set<(selection: ExperienceEditorSelection) => void>;
};

const FALLBACK_STORE: BridgeStore = {
	state: {
		editMode: false,
		selection: null,
	},
	listeners: new Set(),
	selectListeners: new Set(),
};

function bridgeStore(): BridgeStore {
	if(typeof window === 'undefined') {
		return FALLBACK_STORE;
	}
	const host = window as Window & {
		__experienceEditorBridge?: BridgeStore;
	};
	if(!host.__experienceEditorBridge) {
		host.__experienceEditorBridge = {
			state: {
				editMode: false,
				selection: null,
			},
			listeners: new Set(),
			selectListeners: new Set(),
		};
	}
	return host.__experienceEditorBridge;
}

function emit() {
	for(const listener of bridgeStore().listeners) {
		listener();
	}
}

export function publishExperienceEditorState(next: EditorBridgeState) {
	bridgeStore().state = next;
	emit();
}

export function subscribeExperienceEditor(listener: () => void) {
	bridgeStore().listeners.add(listener);
	return () => {
		bridgeStore().listeners.delete(listener);
	};
}

export function getExperienceEditorState() {
	return bridgeStore().state;
}

export function subscribeExperienceEditorSelect(
	listener: (selection: ExperienceEditorSelection) => void,
) {
	bridgeStore().selectListeners.add(listener);
	return () => {
		bridgeStore().selectListeners.delete(listener);
	};
}

export function requestExperienceEditorSelect(
	selection: ExperienceEditorSelection,
) {
	for(const listener of bridgeStore().selectListeners) {
		listener(selection);
	}
}

export function useExperienceEditorBridge(): EditorBridgeState {
	return useSyncExternalStore(
		subscribeExperienceEditor,
		getExperienceEditorState,
		getExperienceEditorState,
	);
}

/** Soft inset cue. Class lives in globals.css (Tailwind does not scan src/lib). */
export const EXPERIENCE_EDITOR_SELECT_CLASS = 'experience-editor-select';

export function experienceEditorSelectClass(active: boolean) {
	return active ? EXPERIENCE_EDITOR_SELECT_CLASS : '';
}

export function selectionTouchesRole(
	selection: ExperienceEditorSelection | null,
	roleId: string,
) {
	return Boolean(
		selection
		&& 'roleId' in selection
		&& selection.roleId === roleId,
	);
}

export function selectionTouchesHighlight(
	selection: ExperienceEditorSelection | null,
	roleId: string,
	highlightId: string,
) {
	return Boolean(
		selection
		&& 'roleId' in selection
		&& selection.roleId === roleId
		&& 'highlightId' in selection
		&& selection.highlightId === highlightId,
	);
}

export function selectionExpandsDetail(
	selection: ExperienceEditorSelection | null,
	roleId: string,
	highlightId: string,
) {
	if(!selectionTouchesHighlight(selection, roleId, highlightId) || !selection) {
		return false;
	}
	return selection.kind === 'rich' || selection.kind === 'tags';
}

export function handleExperienceEditorCtrlClick(
	event: MouseEvent,
	selection: ExperienceEditorSelection,
) {
	if(!event.ctrlKey && !event.metaKey) {
		return false;
	}
	event.preventDefault();
	event.stopPropagation();
	requestExperienceEditorSelect(selection);
	return true;
}

export function experienceEditorPageTailorSelection(
	pathname: string | null,
): ExperienceEditorSelection {
	if(pathname?.startsWith('/for/')) {
		const key = decodeURIComponent(
			pathname.slice('/for/'.length).split('/')[0] ?? '',
		);
		if(key) {
			return { kind: 'for-target', key };
		}
	}
	return { kind: 'homepage' };
}

export function experienceEditorTailorSelected(
	editMode: boolean,
	selection: ExperienceEditorSelection | null,
	pageSelection: ExperienceEditorSelection,
) {
	if(!editMode || !selection) {
		return false;
	}
	if(pageSelection.kind === 'homepage') {
		return selection.kind === 'homepage';
	}
	return selection.kind === 'for-target'
		&& pageSelection.kind === 'for-target'
		&& selection.key === pageSelection.key;
}
