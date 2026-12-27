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

let state: EditorBridgeState = {
	editMode: false,
	selection: null,
};

const listeners = new Set<() => void>();
const selectListeners = new Set<(selection: ExperienceEditorSelection) => void>();

function emit() {
	for(const listener of listeners) {
		listener();
	}
}

export function publishExperienceEditorState(next: EditorBridgeState) {
	state = next;
	emit();
}

export function subscribeExperienceEditor(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export function getExperienceEditorState() {
	return state;
}

export function subscribeExperienceEditorSelect(
	listener: (selection: ExperienceEditorSelection) => void,
) {
	selectListeners.add(listener);
	return () => {
		selectListeners.delete(listener);
	};
}

export function requestExperienceEditorSelect(
	selection: ExperienceEditorSelection,
) {
	for(const listener of selectListeners) {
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

/** Soft inset cue. Static class so Tailwind keeps it. */
export const EXPERIENCE_EDITOR_SELECT_CLASS =
	'shadow-[inset_0_0_0_999px_rgba(56,126,184,0.18)]';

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
