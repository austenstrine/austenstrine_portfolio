'use client';

import {
	useEffect,
	useRef,
	useState,
	type CSSProperties,
	type FormEvent,
	type ReactNode,
} from 'react';
import {
	applyExperienceRoles,
	professionalExperience,
	type ExperienceRole,
} from '../../data/experience';
import { CloseIcon } from '../icons/CloseIcon';
import { PlusIcon } from '../icons/PlusIcon';
import {
	SKILL_CATEGORIES,
	SKILL_TAG_DEFS,
	normalizeRolesLeafTags,
	type SkillTag,
} from '../../data/experience-skills';
import {
	DEFAULT_HOMEPAGE_TAILOR,
	FOR_TARGETS,
	listForTargetSlugs,
	type ForTargetConfig,
	type HomepageTailorConfig,
} from '../../data/for-targets';
import {
	AuthApiError,
	loginUser,
	probeCurrentUser,
	verifyLoginOtp,
	type AuthUser,
} from '../../lib/auth-api';
import {
	fetchExperienceAdminStatus,
	fetchExperienceRolesJson,
	saveExperienceJson,
} from '../../lib/experience-admin-api';
import {
	publishExperienceEditorState,
	subscribeExperienceEditorSelect,
	type ExperienceEditorSelection,
} from '../../lib/experience-editor-bridge';

const DOUBLE_TAP_MS = 450;
const FOR_SLUG_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

type AdminAccess = 'unknown' | 'yes' | 'no';

type RoleDraft = {
	id: string;
	kind: 'software' | 'non-software';
	category: 'professional' | 'education' | 'extracurricular';
	title: string;
	organization: string;
	dates?: string;
	location?: string;
	tags?: string[];
	highlights: HighlightDraft[];
};

type HighlightDraft = {
	id: string;
	summary: string;
	tags?: string[];
	details?: Array<{
		id: string;
		text: string | null;
		tags?: string[];
	}> | null;
};

type HomepageDraft = HomepageTailorConfig;
type ForTargetDraft = ForTargetConfig & { key: string };

type Selection = ExperienceEditorSelection;

type LoginStep = 'credentials' | 'otp';

function slugFieldError(
	slug: string,
	others: readonly { slug: string; key?: string }[],
	selfKey?: string,
): string | null {
	const trimmed = slug.trim();
	if(trimmed.length === 0) {
		return 'Enter a URL name';
	}
	if(!FOR_SLUG_PATTERN.test(trimmed)) {
		return 'Letters, numbers, dots, underscores, hyphens only';
	}
	const clash = others.some((other) => (
		other.slug.toLowerCase() === trimmed.toLowerCase()
		&& other.key !== selfKey
	));
	if(clash) {
		return 'That URL name is already used';
	}
	return null;
}

function parseIdList(raw: string): string[] {
	return (
		raw
		.split(',')
		.map((part) => part.trim())
		.filter(Boolean)
	);
}

function cloneRoles(): RoleDraft[] {
	return normalizeRolesLeafTags(
		JSON.parse(JSON.stringify(professionalExperience)) as RoleDraft[],
	) as RoleDraft[];
}

function cloneSkillTags() {
	return {
		categories: [...SKILL_CATEGORIES],
		tags: SKILL_TAG_DEFS.map((def) => {
			if(def.category) {
				return {
					id: def.id,
					label: def.label,
					category: def.category,
				};
			}
			return {
				id: def.id,
				label: def.label,
			};
		}),
	};
}

function cloneHomepage(): HomepageDraft {
	return {
		headline: DEFAULT_HOMEPAGE_TAILOR.headline,
		blurb: DEFAULT_HOMEPAGE_TAILOR.blurb,
		skillSet: [...DEFAULT_HOMEPAGE_TAILOR.skillSet],
		preExpandHighlightIds: [
			...DEFAULT_HOMEPAGE_TAILOR.preExpandHighlightIds,
		],
	};
}

function cloneForTargets(): ForTargetDraft[] {
	return listForTargetSlugs().map((slug) => {
		const target = FOR_TARGETS[slug];
		return {
			key: `for-${target.slug}`,
			slug: target.slug,
			headline: target.headline,
			blurb: target.blurb,
			skillSet: [...target.skillSet],
			preExpandHighlightIds: target.preExpandHighlightIds
				? [...target.preExpandHighlightIds]
				: undefined,
		};
	});
}

function allHighlightIds(roles: RoleDraft[]): string[] {
	return roles.flatMap((role) => role.highlights.map((h) => h.id));
}

function findRole(roles: RoleDraft[], roleId: string): RoleDraft | null {
	return roles.find((role) => role.id === roleId) ?? null;
}

function findHighlight(
	roles: RoleDraft[],
	roleId: string,
	highlightId: string,
): HighlightDraft | null {
	const role = findRole(roles, roleId);
	if(!role) {
		return null;
	}
	return role.highlights.find((h) => h.id === highlightId) ?? null;
}

function usedNodeIds(roles: RoleDraft[]): Set<string> {
	const used = new Set<string>();
	for(const role of roles) {
		used.add(role.id);
		for(const highlight of role.highlights) {
			used.add(highlight.id);
			for(const detail of highlight.details ?? []) {
				used.add(detail.id);
			}
		}
	}
	return used;
}

function nextUniqueId(preferred: string, used: Set<string>): string {
	if(!used.has(preferred)) {
		return preferred;
	}
	let n = 1;
	while(used.has(`${preferred}-${n}`)) {
		n += 1;
	}
	return `${preferred}-${n}`;
}

function withLeafTags(roles: RoleDraft[]): RoleDraft[] {
	return normalizeRolesLeafTags(roles) as RoleDraft[];
}

function menuNodeLabel(
	title: string | null | undefined,
	text: string | null | undefined,
	emptyLabel: string,
): string {
	const titled = (title ?? '').replace(/\s+/g, ' ').trim();
	if(titled.length > 0) {
		return titled;
	}
	const body = (text ?? '').replace(/\s+/g, ' ').trim();
	if(body.length > 0) {
		return body;
	}
	return emptyLabel;
}

const paneShellStyle: CSSProperties = {
	position: 'fixed',
	zIndex: 80,
	display: 'none',
	boxSizing: 'border-box',
	border: '1px solid #3b82f6',
	margin: '-1px',
	background: 'rgba(13, 27, 42, 0.94)',
	color: '#e8eef5',
	fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
	fontSize: '12px',
	lineHeight: 1.35,
	overflow: 'auto',
};

const fieldStyle: CSSProperties = {
	width: '100%',
	boxSizing: 'border-box',
	background: '#0d1b2a',
	color: '#e8eef5',
	border: '1px solid #334155',
	borderRadius: 0,
	padding: '6px 8px',
	font: 'inherit',
};

const labelStyle: CSSProperties = {
	display: 'block',
	marginBottom: 4,
	opacity: 0.8,
};

function HudButton({
	children,
	onClick,
	disabled,
	type = 'button',
}: {
	children: ReactNode;
	onClick?: () => void;
	disabled?: boolean;
	type?: 'button' | 'submit';
}) {
	return (
		<button
			type={type}
			disabled={disabled}
			onClick={onClick}
			style={{
				border: '1px solid #64748b',
				background: disabled ? '#1e293b' : '#1b263b',
				color: '#e8eef5',
				padding: '4px 10px',
				cursor: disabled ? 'not-allowed' : 'pointer',
				font: 'inherit',
			}}
		>
			{children}
		</button>
	);
}

function HudAddButton({
	label,
	onClick,
}: {
	label: string;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			onClick={(event) => {
				event.preventDefault();
				event.stopPropagation();
				onClick();
			}}
			style={{
				display: 'inline-flex',
				alignItems: 'center',
				justifyContent: 'center',
				flex: '0 0 auto',
				width: 22,
				height: 22,
				padding: 0,
				borderRadius: 999,
				border: '1px solid #64748b',
				background: '#1b263b',
				color: '#257257',
				cursor: 'pointer',
			}}
		>
			<PlusIcon className="h-3.5 w-3.5" />
		</button>
	);
}

function tagMatchesQuery(
	tag: { id: string; label: string },
	query: string,
): boolean {
	const q = query.trim().toLowerCase();
	if(q.length === 0) {
		return false;
	}
	return (
		tag.id.toLowerCase().includes(q)
		|| tag.label.toLowerCase().includes(q)
	);
}

function HudTagEditor({
	tags,
	catalog,
	draft,
	onDraftChange,
	onChange,
	inputRef,
}: {
	tags: string[];
	catalog: Array<{ id: string; label: string }>;
	draft: string;
	onDraftChange: (value: string) => void;
	onChange: (next: string[] | undefined) => void;
	inputRef?: (node: HTMLInputElement | null) => void;
}) {
	const taken = new Set(tags);
	const suggestions = catalog
		.filter((tag) => !taken.has(tag.id) && tagMatchesQuery(tag, draft))
		.slice(0, 8);

	const commit = (raw: string) => {
		const id = raw.trim();
		if(id.length === 0 || taken.has(id)) {
			onDraftChange('');
			return;
		}
		onChange([...tags, id]);
		onDraftChange('');
	};

	return (
		<div style={{ display: 'grid', gap: 8 }}>
			<ul
				style={{
					listStyle: 'none',
					margin: 0,
					padding: 0,
					display: 'flex',
					flexWrap: 'wrap',
					gap: 6,
				}}
			>
				{tags.map((tag) => (
					<li
						key={tag}
						style={{
							display: 'inline-flex',
							alignItems: 'center',
							gap: 4,
							border: '1px solid #64748b',
							borderRadius: 999,
							background: '#1b263b',
							padding: '2px 4px 2px 8px',
						}}
					>
						<span>
							{tag}
						</span>
						<button
							type="button"
							aria-label={`Remove ${tag}`}
							onClick={() => {
								const next = tags.filter((row) => row !== tag);
								onChange(next.length > 0 ? next : undefined);
							}}
							style={{
								display: 'inline-flex',
								alignItems: 'center',
								justifyContent: 'center',
								width: 18,
								height: 18,
								padding: 0,
								border: 'none',
								borderRadius: 999,
								background: 'transparent',
								color: '#e8eef5',
								cursor: 'pointer',
							}}
						>
							<CloseIcon className="h-3 w-3" />
						</button>
					</li>
				))}
			</ul>
			<input
				ref={inputRef}
				style={fieldStyle}
				value={draft}
				onChange={(e) => onDraftChange(e.target.value)}
				onKeyDown={(e) => {
					if(e.key === 'Enter') {
						e.preventDefault();
						const typed = draft.trim();
						const exact = catalog.find((tag) => (
							tag.id === typed
							|| tag.label.toLowerCase() === typed.toLowerCase()
						));
						commit(exact?.id ?? typed);
					}
				}}
			/>
			<div>
				<HudAddButton
					label="Add tag"
					onClick={() => {
						const typed = draft.trim();
						const exact = catalog.find((tag) => (
							tag.id === typed
							|| tag.label.toLowerCase() === typed.toLowerCase()
						));
						commit(exact?.id ?? typed);
					}}
				/>
			</div>
			{suggestions.length > 0
				? (
					<ul
						style={{
							listStyle: 'none',
							margin: 0,
							padding: 0,
							display: 'grid',
							gap: 2,
						}}
					>
						{suggestions.map((tag) => (
							<li key={tag.id}>
								<button
									type="button"
									onClick={() => commit(tag.id)}
									style={treeBtnStyle(false)}
								>
									{tag.id === tag.label
										? tag.id
										: `${tag.id} · ${tag.label}`}
								</button>
							</li>
						))}
					</ul>
				)
				: null}
		</div>
	);
}

function HudListHead({
	label,
	addLabel,
	onAdd,
}: {
	label: string;
	addLabel: string;
	onAdd: () => void;
}) {
	return (
		<div
			style={{
				display: 'flex',
				alignItems: 'center',
				gap: 6,
				marginBottom: 4,
			}}
		>
			<span style={{ flex: 1, opacity: 0.8 }}>
				{label}
			</span>
			<HudAddButton
				label={addLabel}
				onClick={onAdd}
			/>
		</div>
	);
}

export function ExperienceAdminHud() {
	const [editMode, setEditMode] = useState(false);
	const [clickthrough, setClickthrough] = useState(false);
	const [user, setUser] = useState<AuthUser | null>(null);
	const [authChecked, setAuthChecked] = useState(false);
	const [roles, setRoles] = useState<RoleDraft[]>(() => cloneRoles());
	const [skillTags, setSkillTags] = useState(() => cloneSkillTags());
	const [homepage, setHomepage] = useState<HomepageDraft>(() => cloneHomepage());
	const [forTargets, setForTargets] = useState<ForTargetDraft[]>(
		() => cloneForTargets(),
	);
	const [newSlugDraft, setNewSlugDraft] = useState('');
	const [slugError, setSlugError] = useState<string | null>(null);
	const [tagDraft, setTagDraft] = useState('');
	const [skillTagDraft, setSkillTagDraft] = useState('');
	const [dirty, setDirty] = useState(false);
	const [narrow, setNarrow] = useState(false);
	const [selection, setSelection] = useState<Selection | null>(null);
	const [saveState, setSaveState] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const [saveWritable, setSaveWritable] = useState(false);
	const [adminAccess, setAdminAccess] = useState<AdminAccess>('unknown');

	const [loginStep, setLoginStep] = useState<LoginStep>('credentials');
	const [loginEmail, setLoginEmail] = useState('');
	const [loginPassword, setLoginPassword] = useState('');
	const [otpCode, setOtpCode] = useState('');
	const [pendingToken, setPendingToken] = useState<string | null>(null);
	const [loginError, setLoginError] = useState<string | null>(null);
	const [loginBusy, setLoginBusy] = useState(false);

	const ctrlHeld = useRef(false);
	const backtickTaps = useRef<number[]>([]);
	const eTaps = useRef<number[]>([]);
	const altTaps = useRef<number[]>([]);
	const dirtyRef = useRef(false);
	const reloadRolesRef = useRef<() => void>(() => {});
	const reloadInFlight = useRef(false);
	const loginEmailRef = useRef<HTMLInputElement | null>(null);
	const otpRef = useRef<HTMLInputElement | null>(null);
	const editorFirstRef = useRef<HTMLInputElement | null>(null);
	const setEditorFirstRef = (node: HTMLInputElement | null) => {
		editorFirstRef.current = node;
	};
	const modalRef = useRef<HTMLDivElement | null>(null);
	const leftPaneRef = useRef<HTMLElement | null>(null);
	const bottomPaneRef = useRef<HTMLElement | null>(null);

	useEffect(() => {
		let cancelled = false;
		void (async () => {
			const probe = await probeCurrentUser();
			if(cancelled) {
				return;
			}
			if(probe.status === 'ok') {
				setUser(probe.user);
			}
			setAuthChecked(true);
		})();
		return () => {
			cancelled = true;
		};
	}, []);

	useEffect(() => {
		if(!editMode) {
			setAdminAccess('unknown');
			setSaveWritable(false);
			return;
		}
		if(!authChecked) {
			return;
		}
		if(!user) {
			setAdminAccess('no');
			setSaveWritable(false);
			return;
		}
		let cancelled = false;
		void (async () => {
			try {
				const status = await fetchExperienceAdminStatus();
				if(cancelled) {
					return;
				}
				setAdminAccess('yes');
				setSaveWritable(status.writable);
				if(!status.writable) {
					const parts = [
						status.reason ?? 'not writable',
						status.dir ? `dir ${status.dir}` : null,
					].filter(Boolean);
					setSaveState(parts.join(' · '));
				}
			}
			catch(error) {
				if(cancelled) {
					return;
				}
				setSaveWritable(false);
				if(error instanceof AuthApiError && error.status === 403) {
					setAdminAccess('no');
					setSaveState(null);
					return;
				}
				if(error instanceof AuthApiError && error.status === 401) {
					setUser(null);
					setAdminAccess('no');
					setSaveState(null);
					return;
				}
				setAdminAccess('no');
				setSaveState(
					error instanceof AuthApiError
						? error.message
						: 'status failed',
				);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [editMode, authChecked, user]);

	useEffect(() => {
		const syncNarrow = () => setNarrow(window.innerWidth < 480);
		syncNarrow();
		window.addEventListener('resize', syncNarrow);
		return () => window.removeEventListener('resize', syncNarrow);
	}, []);

	const markDirty = () => {
		dirtyRef.current = true;
		setDirty(true);
	};

	const reloadExperienceRoles = async () => {
		if(reloadInFlight.current) {
			return;
		}
		reloadInFlight.current = true;
		try {
			const fetched = await fetchExperienceRolesJson();
			applyExperienceRoles(fetched as ExperienceRole[]);
			const nextRoles = cloneRoles();
			setRoles(nextRoles);
			setSelection((prev) => {
				if(!prev || !('roleId' in prev)) {
					return prev;
				}
				return findRole(nextRoles, prev.roleId) ? prev : null;
			});
			setSaveState('Reloaded roles JSON');
		}
		catch(error) {
			setSaveState(
				error instanceof AuthApiError
					? error.message
					: 'Reload failed.',
			);
		}
		finally {
			reloadInFlight.current = false;
		}
	};
	reloadRolesRef.current = () => {
		void reloadExperienceRoles();
	};

	const openOrToggleEdit = () => {
		setEditMode((prev) => {
			const next = !prev;
			if(next) {
				if(!dirtyRef.current) {
					setRoles(cloneRoles());
					setSkillTags(cloneSkillTags());
					setHomepage(cloneHomepage());
					setForTargets(cloneForTargets());
					setNewSlugDraft('');
					setSlugError(null);
					setSelection(null);
					setSaveState(null);
				}
				setClickthrough(false);
			}
			return next;
		});
	};

	useEffect(() => {
		publishExperienceEditorState({
			editMode,
			selection,
		});
	}, [editMode, selection]);

	useEffect(() => {
		return subscribeExperienceEditorSelect((next) => {
			setEditMode((prev) => {
				if(!prev && !dirtyRef.current) {
					setRoles(cloneRoles());
					setSkillTags(cloneSkillTags());
					setHomepage(cloneHomepage());
					setForTargets(cloneForTargets());
					setNewSlugDraft('');
					setSlugError(null);
					setSaveState(null);
				}
				return true;
			});
			setClickthrough(false);
			setSelection(next);
		});
	}, []);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if(event.key === 'Escape' && editMode) {
				event.preventDefault();
				setEditMode(false);
				setClickthrough(false);
				return;
			}
			if(event.key === 'Control') {
				ctrlHeld.current = true;
				return;
			}
			const controlHeld = ctrlHeld.current
				|| event.ctrlKey
				|| event.getModifierState('Control');
			const now = Date.now();
			const altChord =
				event.key === 'Alt'
				|| event.code === 'AltLeft'
				|| event.code === 'AltRight';
			if(altChord) {
				if(!controlHeld || event.repeat) {
					return;
				}
				event.preventDefault();
				if(event.shiftKey || event.getModifierState('Shift')) {
					return;
				}
				altTaps.current = altTaps.current
					.filter((t) => now - t < DOUBLE_TAP_MS)
					.concat(now);
				if(altTaps.current.length >= 2) {
					altTaps.current = [];
					setClickthrough((prev) => !prev);
				}
				return;
			}
			const altHeld = event.altKey || event.getModifierState('Alt');
			const shiftHeld = event.shiftKey || event.getModifierState('Shift');
			if(
				controlHeld
				&& altHeld
				&& shiftHeld
				&& event.code === 'KeyR'
			) {
				event.preventDefault();
				event.stopPropagation();
				if(event.repeat) {
					return;
				}
				altTaps.current = [];
				reloadRolesRef.current();
				return;
			}
			if(!controlHeld) {
				return;
			}
			const openChord =
				event.code === 'Backquote'
				|| event.key === '`'
				|| event.code === 'KeyE';
			if(openChord) {
				event.preventDefault();
				const bucket = event.code === 'KeyE' ? eTaps : backtickTaps;
				bucket.current = bucket.current
					.filter((t) => now - t < DOUBLE_TAP_MS)
					.concat(now);
				if(bucket.current.length >= 2) {
					bucket.current = [];
					openOrToggleEdit();
				}
			}
		};
		const onKeyUp = (event: KeyboardEvent) => {
			if(event.key === 'Control') {
				ctrlHeld.current = false;
				backtickTaps.current = [];
				eTaps.current = [];
				altTaps.current = [];
			}
		};
		window.addEventListener('keydown', onKeyDown, true);
		window.addEventListener('keyup', onKeyUp, true);
		return () => {
			window.removeEventListener('keydown', onKeyDown, true);
			window.removeEventListener('keyup', onKeyUp, true);
		};
	}, [editMode]);

	const showLogin = editMode && authChecked && !user;
	const showDenied = editMode && authChecked && Boolean(user) && adminAccess === 'no';
	const showPanes = editMode && adminAccess === 'yes';

	useEffect(() => {
		if(!editMode) {
			return;
		}
		if(showLogin && loginStep === 'credentials') {
			loginEmailRef.current?.focus();
			return;
		}
		if(showLogin && loginStep === 'otp') {
			otpRef.current?.focus();
		}
	}, [editMode, showLogin, loginStep]);

	useEffect(() => {
		setTagDraft('');
	}, [selection]);

	useEffect(() => {
		if(!showPanes || !selection) {
			return;
		}
		const id = window.setTimeout(() => {
			editorFirstRef.current?.focus();
		}, 0);
		return () => window.clearTimeout(id);
	}, [showPanes, selection]);

	useEffect(() => {
		if(!(showLogin || showDenied || showPanes)) {
			return;
		}
		const FOCUSABLE =
			'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), summary, [href]';
		const collect = (): HTMLElement[] => {
			if(showLogin || showDenied) {
				const root = modalRef.current;
				return root
					? Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE))
					: [];
			}
			const roots = [leftPaneRef.current, bottomPaneRef.current]
				.filter((node): node is HTMLElement => Boolean(node));
			return roots.flatMap((root) => (
				Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE))
			));
		};
		const onTrap = (event: KeyboardEvent) => {
			if(event.key !== 'Tab') {
				return;
			}
			const focusable = collect();
			if(focusable.length === 0) {
				return;
			}
			const first = focusable[0];
			const last = focusable[focusable.length - 1];
			const active = document.activeElement as HTMLElement | null;
			const inside = Boolean(
				active && focusable.some((node) => node === active || node.contains(active)),
			);
			if(!inside) {
				event.preventDefault();
				(event.shiftKey ? last : first).focus();
				return;
			}
			if(event.shiftKey && active === first) {
				event.preventDefault();
				last.focus();
			}
			else if(!event.shiftKey && active === last) {
				event.preventDefault();
				first.focus();
			}
		};
		window.addEventListener('keydown', onTrap, true);
		return () => window.removeEventListener('keydown', onTrap, true);
	}, [showLogin, showDenied, showPanes, loginStep]);

	const onLoginCredentials = async (event: FormEvent) => {
		event.preventDefault();
		setLoginError(null);
		setLoginBusy(true);
		try {
			const pending = await loginUser(loginEmail.trim(), loginPassword);
			setPendingToken(pending.pendingToken);
			setLoginStep('otp');
		}
		catch(error) {
			setLoginError(
				error instanceof AuthApiError
					? error.message
					: 'Sign-in failed.',
			);
		}
		finally {
			setLoginBusy(false);
		}
	};

	const onLoginOtp = async (event: FormEvent) => {
		event.preventDefault();
		if(!pendingToken) {
			return;
		}
		setLoginError(null);
		setLoginBusy(true);
		try {
			const session = await verifyLoginOtp(pendingToken, otpCode.trim());
			setUser(session.user);
			setAdminAccess('unknown');
			setLoginStep('credentials');
			setLoginEmail('');
			setLoginPassword('');
			setOtpCode('');
			setPendingToken(null);
		}
		catch(error) {
			setLoginError(
				error instanceof AuthApiError
					? error.message
					: 'Code rejected.',
			);
		}
		finally {
			setLoginBusy(false);
		}
	};

	const forSlugBlockingError = forTargets
		.map((target) => slugFieldError(target.slug, forTargets, target.key))
		.find(Boolean) ?? null;

	const onSave = async () => {
		if(forSlugBlockingError) {
			setSlugError(forSlugBlockingError);
			setSaveState(forSlugBlockingError);
			return;
		}
		setSaving(true);
		setSaveState(null);
		try {
			const result = await saveExperienceJson({
				roles: normalizeRolesLeafTags(roles) as RoleDraft[],
				skillTags,
				homepage: {
					headline: homepage.headline,
					blurb: homepage.blurb,
					skillSet: [...homepage.skillSet],
					preExpandHighlightIds: [...homepage.preExpandHighlightIds],
				},
				forTargets: {
					targets: forTargets.map((target) => ({
						slug: target.slug,
						headline: target.headline,
						blurb: target.blurb,
						skillSet: [...target.skillSet],
						preExpandHighlightIds: target.preExpandHighlightIds
							? [...target.preExpandHighlightIds]
							: undefined,
					})),
				},
			});
			dirtyRef.current = false;
			setDirty(false);
			setSlugError(null);
			setSaveState(`Saved ${result.written.length} files`);
		}
		catch(error) {
			setSaveState(
				error instanceof AuthApiError
					? error.message
					: 'Save failed.',
			);
		}
		finally {
			setSaving(false);
		}
	};

	const updateForTarget = (
		key: string,
		patch: Partial<ForTargetDraft>,
	) => {
		markDirty();
		setForTargets((prev) => prev.map((target) => (
			target.key === key
				? { ...target, ...patch }
				: target
		)));
	};

	const createForSlug = () => {
		const slug = newSlugDraft.trim();
		const error = slugFieldError(slug, forTargets);
		if(error) {
			setSlugError(error);
			return;
		}
		const key = `for-new-${Date.now()}`;
		const next: ForTargetDraft = {
			key,
			slug,
			headline: '',
			blurb: '',
			skillSet: [],
		};
		markDirty();
		setForTargets((prev) => [...prev, next]);
		setNewSlugDraft('');
		setSlugError(null);
		setSelection({ kind: 'for-target', key });
		setSaveState('Unsaved');
	};

	const removeForTarget = (key: string) => {
		markDirty();
		setForTargets((prev) => prev.filter((target) => target.key !== key));
		setSelection({ kind: 'for-new' });
		setSlugError(null);
		setSaveState('Unsaved');
	};

	const updateRole = (roleId: string, patch: Partial<RoleDraft>) => {
		markDirty();
		setRoles((prev) => prev.map((role) => (
			role.id === roleId
				? { ...role, ...patch }
				: role
		)));
	};

	const updateHighlight = (
		roleId: string,
		highlightId: string,
		patch: Partial<HighlightDraft>,
	) => {
		markDirty();
		setRoles((prev) => prev.map((role) => {
			if(role.id !== roleId) {
				return role;
			}
			return {
				...role,
				highlights: role.highlights.map((highlight) => (
					highlight.id === highlightId
						? { ...highlight, ...patch }
						: highlight
				)),
			};
		}));
	};

	const addRole = () => {
		const id = nextUniqueId('role', usedNodeIds(roles));
		const next: RoleDraft = {
			id,
			kind: 'software',
			category: 'professional',
			title: '',
			organization: '',
			highlights: [],
		};
		markDirty();
		setRoles((prev) => [...prev, next]);
		setSelection({ kind: 'role', roleId: id });
		setSaveState('Unsaved');
	};

	const addHighlight = (roleId: string) => {
		const role = findRole(roles, roleId);
		if(!role) {
			return;
		}
		const used = usedNodeIds(roles);
		const highlightId = nextUniqueId(
			`${roleId}-h${role.highlights.length}`,
			used,
		);
		used.add(highlightId);
		const detailId = nextUniqueId(`${highlightId}-d0`, used);
		const highlight: HighlightDraft = {
			id: highlightId,
			summary: '',
			details: [
				{
					id: detailId,
					text: null,
				},
			],
		};
		markDirty();
		setRoles((prev) => withLeafTags(prev.map((row) => (
			row.id === roleId
				? {
					...row,
					highlights: [...row.highlights, highlight],
				}
				: row
		))));
		setSelection({
			kind: 'highlight',
			roleId,
			highlightId,
		});
		setSaveState('Unsaved');
	};

	const addDetail = (roleId: string, highlightId: string) => {
		const highlight = findHighlight(roles, roleId, highlightId);
		if(!highlight) {
			return;
		}
		const details = highlight.details ?? [];
		const detailId = nextUniqueId(
			`${highlightId}-d${details.length}`,
			usedNodeIds(roles),
		);
		markDirty();
		setRoles((prev) => withLeafTags(prev.map((role) => {
			if(role.id !== roleId) {
				return role;
			}
			return {
				...role,
				highlights: role.highlights.map((row) => (
					row.id === highlightId
						? {
							...row,
							details: [
								...(row.details ?? []),
								{
									id: detailId,
									text: null,
								},
							],
						}
						: row
				)),
			};
		})));
		setSelection({
			kind: 'tags',
			roleId,
			highlightId,
			detailId,
		});
		setSaveState('Unsaved');
	};

	const skillIdOptions = skillTags.tags.map((tag) => tag.id);
	const highlightIdOptions = allHighlightIds(roles);

	const panePointer: CSSProperties = clickthrough
		? { pointerEvents: 'none', opacity: 0.1 }
		: { pointerEvents: 'auto', opacity: 1 };

	const leftStyle: CSSProperties = narrow
		? {
			...paneShellStyle,
			...panePointer,
			display: showPanes ? 'block' : 'none',
			top: 8,
			left: 8,
			right: 8,
			height: '34vh',
			width: 'auto',
			maxWidth: 'none',
			padding: 8,
		}
		: {
			...paneShellStyle,
			...panePointer,
			display: showPanes ? 'block' : 'none',
			top: 8,
			left: 8,
			bottom: 'min(42vh, 360px)',
			width: 280,
			maxWidth: '36vw',
			padding: 8,
		};

	const bottomStyle: CSSProperties = narrow
		? {
			...paneShellStyle,
			...panePointer,
			display: showPanes ? 'block' : 'none',
			left: 8,
			right: 8,
			bottom: 8,
			top: 'calc(34vh + 16px)',
			height: 'auto',
			padding: 8,
		}
		: {
			...paneShellStyle,
			...panePointer,
			display: showPanes ? 'block' : 'none',
			left: 8,
			right: 8,
			bottom: 8,
			height: 'min(42vh, 360px)',
			padding: 8,
		};

	const modalStyle: CSSProperties = {
		...paneShellStyle,
		display: (showLogin || showDenied) ? 'block' : 'none',
		top: '30%',
		left: '50%',
		transform: 'translateX(-50%)',
		width: 320,
		padding: 12,
		pointerEvents: 'auto',
		opacity: 1,
	};

	const fieldErrorStyle: CSSProperties = {
		margin: '4px 0 0',
		color: '#fca5a5',
	};

	let editor: ReactNode = (
		<p style={{ opacity: 0.7, margin: 0 }}>
			Select a node
		</p>
	);

	if(selection?.kind === 'role') {
		const role = findRole(roles, selection.roleId);
		if(role) {
			editor = (
				<div style={{ display: 'grid', gap: 8 }}>
					<label style={labelStyle}>
						title
						<input
							style={fieldStyle}
							value={role.title}
							onChange={(e) => updateRole(role.id, { title: e.target.value })}
						/>
					</label>
					<label style={labelStyle}>
						organization
						<input
							style={fieldStyle}
							value={role.organization}
							onChange={(e) => updateRole(role.id, { organization: e.target.value })}
						/>
					</label>
					<label style={labelStyle}>
						dates
						<input
							style={fieldStyle}
							value={role.dates ?? ''}
							onChange={(e) => updateRole(role.id, {
								dates: e.target.value || undefined,
							})}
						/>
					</label>
					<label style={labelStyle}>
						location
						<input
							style={fieldStyle}
							value={role.location ?? ''}
							onChange={(e) => updateRole(role.id, {
								location: e.target.value || undefined,
							})}
						/>
					</label>
					<label style={labelStyle}>
						kind
						<select
							style={fieldStyle}
							value={role.kind}
							onChange={(e) => updateRole(role.id, {
								kind: e.target.value as RoleDraft['kind'],
							})}
						>
							<option value="software">
								Software
							</option>
							<option value="non-software">
								Non-software
							</option>
						</select>
					</label>
					<label style={labelStyle}>
						timeline
						<select
							style={fieldStyle}
							value={role.category}
							onChange={(e) => updateRole(role.id, {
								category: e.target.value as RoleDraft['category'],
							})}
						>
							<option value="professional">
								Work experience
							</option>
							<option value="education">
								Education
							</option>
							<option value="extracurricular">
								Extra-Curricular
							</option>
						</select>
					</label>
				</div>
			);
		}
	}
	else if(selection?.kind === 'tags') {
		const role = findRole(roles, selection.roleId);
		const highlight = selection.highlightId
			? findHighlight(roles, selection.roleId, selection.highlightId)
			: null;
		const highlightDetails = highlight?.details ?? [];
		const detail = highlight && selection.detailId
			? highlightDetails.find((row) => row.id === selection.detailId)
			: highlightDetails[0];
		const current = detail
			? (detail.tags ?? [])
			: highlight
				? (highlight.tags ?? [])
				: (role?.tags ?? []);
		const writeTags = (tags: string[] | undefined) => {
			if(selection.highlightId && highlight) {
				if(highlightDetails.length === 0) {
					updateHighlight(
						selection.roleId,
						selection.highlightId,
						{ tags },
					);
					return;
				}
				const detailId = selection.detailId
					?? highlightDetails[0]?.id;
				updateHighlight(selection.roleId, selection.highlightId, {
					tags: undefined,
					details: highlightDetails.map((row) => (
						row.id === detailId
							? { ...row, tags }
							: row
					)),
				});
				return;
			}
			if(role && role.highlights.length === 0) {
				updateRole(selection.roleId, { tags });
			}
		};
		editor = (
			<HudTagEditor
				tags={[...current]}
				catalog={skillTags.tags}
				draft={tagDraft}
				onDraftChange={setTagDraft}
				onChange={writeTags}
				inputRef={setEditorFirstRef}
			/>
		);
	}
	else if(selection?.kind === 'thin') {
		const highlight = findHighlight(
			roles,
			selection.roleId,
			selection.highlightId,
		);
		if(highlight) {
			editor = (
				<label style={labelStyle}>
					thin summary
					<textarea
						style={{ ...fieldStyle, minHeight: 120, resize: 'vertical' }}
						value={highlight.summary}
						onChange={(e) => updateHighlight(
							selection.roleId,
							selection.highlightId,
							{ summary: e.target.value },
						)}
					/>
				</label>
			);
		}
	}
	else if(selection?.kind === 'rich') {
		const highlight = findHighlight(
			roles,
			selection.roleId,
			selection.highlightId,
		);
		const detailText = (highlight?.details ?? [])
			.map((d) => d.text ?? '')
			.join('\n\n');
		if(highlight) {
			editor = (
				<label style={labelStyle}>
					rich detail
					<textarea
						style={{ ...fieldStyle, minHeight: 120, resize: 'vertical' }}
						value={detailText}
						onChange={(e) => {
							const raw = e.target.value;
							const text = raw.trim().length > 0 ? raw : null;
							const first = (highlight.details ?? [])[0];
							updateHighlight(selection.roleId, selection.highlightId, {
								details: [
									{
										id: first?.id ?? `${highlight.id}-d0`,
										text,
										tags: first?.tags
											? [...first.tags]
											: undefined,
									},
								],
							});
						}}
					/>
				</label>
			);
		}
	}
	else if(selection?.kind === 'highlight') {
		const highlight = findHighlight(
			roles,
			selection.roleId,
			selection.highlightId,
		);
		if(highlight) {
			editor = (
				<p style={{ margin: 0 }}>
					{highlight.id}
				</p>
			);
		}
	}
	else if(selection?.kind === 'homepage') {
		editor = (
			<div style={{ display: 'grid', gap: 8 }}>
				<label style={labelStyle}>
					Title
					<input
						ref={setEditorFirstRef}
						style={fieldStyle}
						value={homepage.headline}
						onChange={(e) => {
							markDirty();
							setHomepage((prev) => ({
								...prev,
								headline: e.target.value,
							}));
						}}
					/>
				</label>
				<label style={labelStyle}>
					About
					<textarea
						style={{ ...fieldStyle, minHeight: 100, resize: 'vertical' }}
						value={homepage.blurb}
						onChange={(e) => {
							markDirty();
							setHomepage((prev) => ({
								...prev,
								blurb: e.target.value,
							}));
						}}
					/>
				</label>
				<label style={labelStyle}>
					Skills
					<input
						style={fieldStyle}
						list="hud-skill-ids"
						value={homepage.skillSet.join(', ')}
						onChange={(e) => {
							markDirty();
							setHomepage((prev) => ({
								...prev,
								skillSet: parseIdList(e.target.value) as SkillTag[],
							}));
						}}
					/>
				</label>
				<label style={labelStyle}>
					Open highlights
					<input
						style={fieldStyle}
						list="hud-highlight-ids"
						value={homepage.preExpandHighlightIds.join(', ')}
						onChange={(e) => {
							markDirty();
							setHomepage((prev) => ({
								...prev,
								preExpandHighlightIds: parseIdList(e.target.value),
							}));
						}}
					/>
				</label>
			</div>
		);
	}
	else if(selection?.kind === 'for-target') {
		const target = forTargets.find((t) => t.key === selection.key);
		if(target) {
			const targetSlugError = slugFieldError(
				target.slug,
				forTargets,
				target.key,
			);
			editor = (
				<div style={{ display: 'grid', gap: 8 }}>
					<label style={labelStyle}>
						URL name
						<input
							ref={setEditorFirstRef}
							style={fieldStyle}
							value={target.slug}
							onChange={(e) => {
								const nextSlug = e.target.value;
								setSlugError(slugFieldError(
									nextSlug,
									forTargets,
									target.key,
								));
								updateForTarget(target.key, { slug: nextSlug.trim() });
							}}
						/>
					</label>
					{(slugError ?? targetSlugError)
						? (
							<p style={fieldErrorStyle}>
								{slugError ?? targetSlugError}
							</p>
						)
						: null}
					<label style={labelStyle}>
						Title
						<input
							style={fieldStyle}
							value={target.headline}
							onChange={(e) => updateForTarget(target.key, {
								headline: e.target.value,
							})}
						/>
					</label>
					<label style={labelStyle}>
						About
						<textarea
							style={{ ...fieldStyle, minHeight: 100, resize: 'vertical' }}
							value={target.blurb}
							onChange={(e) => updateForTarget(target.key, {
								blurb: e.target.value,
							})}
						/>
					</label>
					<label style={labelStyle}>
						Skills
						<input
							style={fieldStyle}
							list="hud-skill-ids"
							value={target.skillSet.join(', ')}
							onChange={(e) => {
								updateForTarget(target.key, {
									skillSet: parseIdList(e.target.value) as SkillTag[],
								});
							}}
						/>
					</label>
					<label style={labelStyle}>
						Open highlights
						<input
							style={fieldStyle}
							list="hud-highlight-ids"
							value={(target.preExpandHighlightIds ?? []).join(', ')}
							onChange={(e) => {
								const next = parseIdList(e.target.value);
								updateForTarget(target.key, {
									preExpandHighlightIds: next.length > 0
										? next
										: undefined,
								});
							}}
						/>
					</label>
					<div>
						<HudButton
							onClick={() => removeForTarget(target.key)}
						>
							Remove
						</HudButton>
					</div>
				</div>
			);
		}
	}
	else if(selection?.kind === 'for-new') {
		editor = (
			<div style={{ display: 'grid', gap: 8 }}>
				<label style={labelStyle}>
					URL name
					<input
						ref={setEditorFirstRef}
						style={fieldStyle}
						value={newSlugDraft}
						onChange={(e) => {
							setNewSlugDraft(e.target.value);
							setSlugError(slugFieldError(e.target.value, forTargets));
						}}
						onKeyDown={(e) => {
							if(e.key === 'Enter') {
								e.preventDefault();
								createForSlug();
							}
						}}
					/>
				</label>
				{slugError
					? (
						<p style={fieldErrorStyle}>
							{slugError}
						</p>
					)
					: null}
				<div>
					<HudButton
						disabled={Boolean(slugFieldError(newSlugDraft, forTargets))}
						onClick={createForSlug}
					>
						Add
					</HudButton>
				</div>
			</div>
		);
	}

	return (
		<>
			<div
				ref={modalRef}
				role="dialog"
				aria-modal="true"
				style={modalStyle}
				aria-hidden={!showLogin && !showDenied}
			>
				{showDenied
					? (
						<div style={{ display: 'grid', gap: 8 }}>
							<p style={{ margin: 0 }}>
								Access denied.
							</p>
							<HudButton
								onClick={() => {
									setUser(null);
									setAdminAccess('no');
									setLoginStep('credentials');
								}}
							>
								Sign out
							</HudButton>
						</div>
					)
					: null}
				{showLogin && loginStep === 'credentials'
					? (
						<form
							onSubmit={onLoginCredentials}
							style={{ display: 'grid', gap: 8 }}
						>
							<label style={labelStyle}>
								email
								<input
									ref={loginEmailRef}
									style={fieldStyle}
									type="email"
									autoComplete="username"
									value={loginEmail}
									onChange={(e) => setLoginEmail(e.target.value)}
								/>
							</label>
							<label style={labelStyle}>
								password
								<input
									style={fieldStyle}
									type="password"
									autoComplete="current-password"
									value={loginPassword}
									onChange={(e) => setLoginPassword(e.target.value)}
								/>
							</label>
							{loginError
								? (
									<p style={fieldErrorStyle}>
										{loginError}
									</p>
								)
								: null}
							<HudButton
								type="submit"
								disabled={loginBusy}
							>
								{loginBusy ? '…' : 'Continue'}
							</HudButton>
						</form>
					)
					: null}
				{showLogin && loginStep === 'otp'
					? (
						<form
							onSubmit={onLoginOtp}
							style={{ display: 'grid', gap: 8 }}
						>
							<label style={labelStyle}>
								code
								<input
									ref={otpRef}
									style={fieldStyle}
									inputMode="numeric"
									autoComplete="one-time-code"
									value={otpCode}
									onChange={(e) => setOtpCode(e.target.value)}
								/>
							</label>
							{loginError
								? (
									<p style={fieldErrorStyle}>
										{loginError}
									</p>
								)
								: null}
							<HudButton
								type="submit"
								disabled={loginBusy}
							>
								{loginBusy ? '…' : 'Verify'}
							</HudButton>
						</form>
					)
					: null}
			</div>

			<aside
				ref={leftPaneRef}
				style={leftStyle}
				aria-hidden={!showPanes}
			>
				<div
					style={{
						display: 'flex',
						gap: 8,
						alignItems: 'center',
						marginBottom: 8,
					}}
				>
					<strong style={{ flex: 1 }}>
						{dirty ? 'experience · unsaved' : 'experience'}
					</strong>
					<HudButton
						disabled={saving || !saveWritable || Boolean(forSlugBlockingError)}
						onClick={() => {
							void onSave();
						}}
					>
						{saving ? '…' : dirty ? 'Save*' : 'Save'}
					</HudButton>
				</div>
				{saveState
					? (
						<p style={{ margin: '0 0 8px', opacity: 0.85 }}>
							{saveState}
						</p>
					)
					: null}
				<HudListHead
					label="roles"
					addLabel="Add role"
					onAdd={addRole}
				/>
				<ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
					{roles.map((role) => (
						<li
							key={role.id}
							style={{ marginBottom: 6 }}
						>
							<details
								open={
									selection != null
									&& 'roleId' in selection
									&& selection.roleId === role.id
										? true
										: undefined
								}
							>
								<summary
									style={{
										...treeBtnStyle(
											selection?.kind === 'role' && selection.roleId === role.id,
										),
										cursor: 'pointer',
										listStyle: 'none',
									}}
									onClick={(event) => {
										// Select role without blocking open/close.
										if((event.target as HTMLElement).tagName === 'SUMMARY') {
											setSelection({ kind: 'role', roleId: role.id });
										}
									}}
								>
									{menuNodeLabel(role.title, null, role.id)}
								</summary>
								<div style={{ paddingLeft: 10, marginTop: 4 }}>
									<HudListHead
										label="highlights"
										addLabel="Add highlight"
										onAdd={() => addHighlight(role.id)}
									/>
									<ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
										{role.highlights.map((highlight, index) => (
											<li
												key={highlight.id}
												style={{ marginBottom: 4 }}
											>
												<details
													open={
														selection != null
														&& 'highlightId' in selection
														&& selection.highlightId === highlight.id
															? true
															: undefined
													}
												>
													<summary
														style={{
															...treeBtnStyle(
																selection?.kind === 'highlight'
																&& selection.highlightId === highlight.id,
															),
															cursor: 'pointer',
															listStyle: 'none',
														}}
														onClick={() => setSelection({
															kind: 'highlight',
															roleId: role.id,
															highlightId: highlight.id,
														})}
													>
														{menuNodeLabel(
															null,
															highlight.summary,
															`h${index}`,
														)}
													</summary>
													<div style={{ paddingLeft: 10, marginTop: 2 }}>
														<HudListHead
															label="details"
															addLabel="Add detail"
															onAdd={() => addDetail(role.id, highlight.id)}
														/>
														<ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
															{(highlight.details ?? []).map((detail, detailIndex) => (
																<li key={detail.id}>
																	<button
																		type="button"
																		onClick={() => setSelection({
																			kind: 'tags',
																			roleId: role.id,
																			highlightId: highlight.id,
																			detailId: detail.id,
																		})}
																		style={treeBtnStyle(
																			selection?.kind === 'tags'
																			&& selection.highlightId === highlight.id
																			&& selection.detailId === detail.id,
																		)}
																	>
																		{menuNodeLabel(
																			null,
																			detail.text,
																			`d${detailIndex}`,
																		)}
																	</button>
																</li>
															))}
															{(
																[
																	['tags', 'tags'],
																	['thin', 'thin'],
																	['rich', 'rich'],
																] as const
															).map(([kind, label]) => (
																<li key={kind}>
																	<button
																		type="button"
																		onClick={() => setSelection(
																			kind === 'tags'
																				? {
																					kind: 'tags',
																					roleId: role.id,
																					highlightId: highlight.id,
																					detailId: highlight.details?.[0]?.id,
																				}
																				: {
																					kind,
																					roleId: role.id,
																					highlightId: highlight.id,
																				},
																		)}
																		style={treeBtnStyle(
																			kind === 'tags'
																				? (
																					selection?.kind === 'tags'
																					&& selection.highlightId === highlight.id
																					&& (
																						!selection.detailId
																						|| selection.detailId === highlight.details?.[0]?.id
																					)
																				)
																				: (
																					selection?.kind === kind
																					&& 'highlightId' in selection
																					&& selection.highlightId === highlight.id
																				),
																		)}
																	>
																		{label}
																	</button>
																</li>
															))}
														</ul>
													</div>
												</details>
											</li>
										))}
										{role.highlights.length === 0
											? (
												<li>
													<button
														type="button"
														onClick={() => setSelection({
															kind: 'tags',
															roleId: role.id,
														})}
														style={treeBtnStyle(
															selection?.kind === 'tags'
															&& selection.roleId === role.id
															&& !selection.highlightId,
														)}
													>
														tags
													</button>
												</li>
											)
											: null}
									</ul>
								</div>
							</details>
						</li>
					))}
				</ul>
				<details style={{ marginTop: 10 }}>
					<summary style={{ cursor: 'pointer' }}>
						skill-tags.json
					</summary>
					<div style={{ marginTop: 6 }}>
						<HudTagEditor
							tags={skillTags.tags.map((tag) => tag.id)}
							catalog={skillTags.tags}
							draft={skillTagDraft}
							onDraftChange={setSkillTagDraft}
							onChange={(next) => {
								markDirty();
								const ids = next ?? [];
								const byId = new Map(
									skillTags.tags.map((tag) => [tag.id, tag]),
								);
								setSkillTags((prev) => ({
									...prev,
									tags: ids.map((id) => {
										const existing = byId.get(id);
										if(existing) {
											return existing;
										}
										return {
											id,
											label: id,
										};
									}),
								}));
							}}
						/>
					</div>
				</details>
				<details
					style={{ marginTop: 10 }}
					open
				>
					<summary style={{ cursor: 'pointer' }}>
						homepage + for/
					</summary>
					<ul style={{ listStyle: 'none', margin: '6px 0 0', padding: 0 }}>
						<li style={{ marginBottom: 4 }}>
							<button
								type="button"
								onClick={() => setSelection({ kind: 'homepage' })}
								style={treeBtnStyle(selection?.kind === 'homepage')}
							>
								homepage
							</button>
						</li>
						{forTargets.map((target) => (
							<li
								key={target.key}
								style={{ marginBottom: 4 }}
							>
								<button
									type="button"
									onClick={() => setSelection({
										kind: 'for-target',
										key: target.key,
									})}
									style={treeBtnStyle(
										selection?.kind === 'for-target'
										&& selection.key === target.key,
									)}
								>
									{target.slug ? `for/${target.slug}` : 'for/…'}
								</button>
							</li>
						))}
						<li>
							<button
								type="button"
								onClick={() => {
									setSlugError(null);
									setSelection({ kind: 'for-new' });
								}}
								style={treeBtnStyle(selection?.kind === 'for-new')}
							>
								+ URL name
							</button>
						</li>
					</ul>
				</details>
			</aside>

			<section
				ref={bottomPaneRef}
				style={bottomStyle}
				aria-hidden={!showPanes}
			>
				{editor}
			</section>

			<datalist id="hud-skill-ids">
				{skillIdOptions.map((id) => (
					<option
						key={id}
						value={id}
					/>
				))}
			</datalist>
			<datalist id="hud-highlight-ids">
				{highlightIdOptions.map((id) => (
					<option
						key={id}
						value={id}
					/>
				))}
			</datalist>
		</>
	);
}

function treeBtnStyle(active: boolean): CSSProperties {
	return {
		display: 'block',
		width: '100%',
		textAlign: 'left',
		background: active ? '#1e3a5f' : 'transparent',
		// Always 1px border + -1px margin — never toggle (zero CLS).
		border: active ? '1px solid #3b82f6' : '1px solid transparent',
		margin: '-1px',
		color: '#e8eef5',
		padding: '2px 4px',
		cursor: 'pointer',
		font: 'inherit',
		whiteSpace: 'nowrap',
		overflow: 'hidden',
		textOverflow: 'ellipsis',
	};
}
