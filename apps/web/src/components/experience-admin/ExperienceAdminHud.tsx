'use client';

import {
	useEffect,
	useRef,
	useState,
	type CSSProperties,
	type FormEvent,
	type ReactNode,
} from 'react';
import { professionalExperience } from '../../data/experience';
import {
	SKILL_CATEGORIES,
	SKILL_TAG_DEFS,
	type ExperienceHighlight,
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
	saveExperienceJson,
} from '../../lib/experience-admin-api';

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
	tags?: SkillTag[];
	highlights: HighlightDraft[];
};

type HighlightDraft = {
	id: string;
	summary: string;
	tags?: SkillTag[];
	details: Array<{
		id: string;
		text: string;
		tags?: SkillTag[];
	}>;
};

type HomepageDraft = HomepageTailorConfig;
type ForTargetDraft = ForTargetConfig;

type Selection =
	| { kind: 'role'; roleId: string }
	| { kind: 'highlight'; roleId: string; highlightId: string }
	| { kind: 'tags'; roleId: string; highlightId?: string }
	| { kind: 'thin'; roleId: string; highlightId: string }
	| { kind: 'rich'; roleId: string; highlightId: string }
	| { kind: 'homepage' }
	| { kind: 'for-target'; slug: string }
	| { kind: 'for-new' };

type LoginStep = 'credentials' | 'otp';

function cloneRoles(): RoleDraft[] {
	return JSON.parse(JSON.stringify(professionalExperience)) as RoleDraft[];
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

function findRole(roles: RoleDraft[], roleId: string): RoleDraft | null {
	return roles.find((role) => role.id === roleId) ?? null;
}

function findHighlight(
	roles: RoleDraft[],
	roleId: string,
	highlightId: string,
): ExperienceHighlight | null {
	const role = findRole(roles, roleId);
	if(!role) {
		return null;
	}
	return role.highlights.find((h) => h.id === highlightId) ?? null;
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
	const altTaps = useRef<number[]>([]);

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
		const onKeyDown = (event: KeyboardEvent) => {
			if(event.key === 'Control') {
				ctrlHeld.current = true;
				return;
			}
			if(!ctrlHeld.current) {
				return;
			}
			const now = Date.now();
			if(event.code === 'Backquote' || event.key === '`') {
				event.preventDefault();
				backtickTaps.current = backtickTaps.current
					.filter((t) => now - t < DOUBLE_TAP_MS)
					.concat(now);
				if(backtickTaps.current.length >= 2) {
					backtickTaps.current = [];
					setEditMode((prev) => {
						const next = !prev;
						if(next) {
							setRoles(cloneRoles());
							setSkillTags(cloneSkillTags());
							setHomepage(cloneHomepage());
							setForTargets(cloneForTargets());
							setNewSlugDraft('');
							setSelection(null);
							setSaveState(null);
							setClickthrough(false);
						}
						return next;
					});
				}
				return;
			}
			if(event.key === 'Alt') {
				event.preventDefault();
				altTaps.current = altTaps.current
					.filter((t) => now - t < DOUBLE_TAP_MS)
					.concat(now);
				if(altTaps.current.length >= 2) {
					altTaps.current = [];
					setClickthrough((prev) => !prev);
				}
			}
		};
		const onKeyUp = (event: KeyboardEvent) => {
			if(event.key === 'Control') {
				ctrlHeld.current = false;
				backtickTaps.current = [];
				altTaps.current = [];
			}
		};
		window.addEventListener('keydown', onKeyDown, true);
		window.addEventListener('keyup', onKeyUp, true);
		return () => {
			window.removeEventListener('keydown', onKeyDown, true);
			window.removeEventListener('keyup', onKeyUp, true);
		};
	}, []);

	const showLogin = editMode && authChecked && !user;
	const showDenied = editMode && authChecked && Boolean(user) && adminAccess === 'no';
	const showPanes = editMode && adminAccess === 'yes';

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

	const onSave = async () => {
		setSaving(true);
		setSaveState(null);
		try {
			const result = await saveExperienceJson({
				roles,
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
		slug: string,
		patch: Partial<ForTargetDraft>,
	) => {
		setForTargets((prev) => prev.map((target) => (
			target.slug === slug
				? { ...target, ...patch }
				: target
		)));
	};

	const createForSlug = () => {
		const slug = newSlugDraft.trim();
		if(!FOR_SLUG_PATTERN.test(slug)) {
			setSaveState(
				'Slug must match [A-Za-z0-9][A-Za-z0-9._-]{0,127}',
			);
			return;
		}
		if(forTargets.some((t) => t.slug.toLowerCase() === slug.toLowerCase())) {
			setSaveState(`Slug already exists: ${slug}`);
			return;
		}
		const next: ForTargetDraft = {
			slug,
			headline: homepage.headline,
			blurb: '',
			skillSet: [],
		};
		setForTargets((prev) => [...prev, next]);
		setNewSlugDraft('');
		setSelection({ kind: 'for-target', slug });
		setSaveState(`Created /for/${slug}`);
	};

	const updateRole = (roleId: string, patch: Partial<RoleDraft>) => {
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

	const panePointer: CSSProperties = clickthrough
		? { pointerEvents: 'none', opacity: 0.1 }
		: { pointerEvents: 'auto', opacity: 1 };

	const leftStyle: CSSProperties = {
		...paneShellStyle,
		...panePointer,
		display: showPanes ? 'block' : 'none',
		top: 8,
		left: 8,
		bottom: 220,
		width: 280,
		maxWidth: '36vw',
		padding: 8,
	};

	const bottomStyle: CSSProperties = {
		...paneShellStyle,
		...panePointer,
		display: showPanes ? 'block' : 'none',
		left: 8,
		right: 8,
		bottom: 8,
		height: 200,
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
				</div>
			);
		}
	}
	else if(selection?.kind === 'tags') {
		const role = findRole(roles, selection.roleId);
		const highlight = selection.highlightId
			? findHighlight(roles, selection.roleId, selection.highlightId)
			: null;
		const current = selection.highlightId
			? (highlight?.tags ?? [])
			: (role?.tags ?? []);
		const joined = current.join(', ');
		editor = (
			<label style={labelStyle}>
				tags (comma-separated ids)
				<input
					style={fieldStyle}
					value={joined}
					onChange={(e) => {
						const next = e.target.value
							.split(',')
							.map((part) => part.trim())
							.filter(Boolean) as SkillTag[];
						if(selection.highlightId) {
							updateHighlight(selection.roleId, selection.highlightId, {
								tags: next.length > 0 ? next : undefined,
							});
						}
						else {
							updateRole(selection.roleId, {
								tags: next.length > 0 ? next : undefined,
							});
						}
					}}
				/>
			</label>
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
		const detailText = highlight?.details.map((d) => d.text).join('\n\n') ?? '';
		if(highlight) {
			editor = (
				<label style={labelStyle}>
					rich detail
					<textarea
						style={{ ...fieldStyle, minHeight: 120, resize: 'vertical' }}
						value={detailText}
						onChange={(e) => {
							const text = e.target.value;
							const first = highlight.details[0];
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
					headline
					<input
						style={fieldStyle}
						value={homepage.headline}
						onChange={(e) => setHomepage((prev) => ({
							...prev,
							headline: e.target.value,
						}))}
					/>
				</label>
				<label style={labelStyle}>
					blurb
					<textarea
						style={{ ...fieldStyle, minHeight: 100, resize: 'vertical' }}
						value={homepage.blurb}
						onChange={(e) => setHomepage((prev) => ({
							...prev,
							blurb: e.target.value,
						}))}
					/>
				</label>
				<label style={labelStyle}>
					skillSet (comma-separated ids)
					<input
						style={fieldStyle}
						value={homepage.skillSet.join(', ')}
						onChange={(e) => {
							const next = e.target.value
								.split(',')
								.map((part) => part.trim())
								.filter(Boolean) as SkillTag[];
							setHomepage((prev) => ({
								...prev,
								skillSet: next,
							}));
						}}
					/>
				</label>
				<label style={labelStyle}>
					preExpandHighlightIds (comma-separated)
					<input
						style={fieldStyle}
						value={homepage.preExpandHighlightIds.join(', ')}
						onChange={(e) => {
							const next = e.target.value
								.split(',')
								.map((part) => part.trim())
								.filter(Boolean);
							setHomepage((prev) => ({
								...prev,
								preExpandHighlightIds: next,
							}));
						}}
					/>
				</label>
			</div>
		);
	}
	else if(selection?.kind === 'for-target') {
		const target = forTargets.find((t) => t.slug === selection.slug);
		if(target) {
			editor = (
				<div style={{ display: 'grid', gap: 8 }}>
					<label style={labelStyle}>
						slug
						<input
							style={fieldStyle}
							value={target.slug}
							onChange={(e) => {
								const nextSlug = e.target.value.trim();
								updateForTarget(selection.slug, { slug: nextSlug });
								if(nextSlug !== selection.slug) {
									setSelection({ kind: 'for-target', slug: nextSlug });
								}
							}}
						/>
					</label>
					<label style={labelStyle}>
						headline
						<input
							style={fieldStyle}
							value={target.headline}
							onChange={(e) => updateForTarget(selection.slug, {
								headline: e.target.value,
							})}
						/>
					</label>
					<label style={labelStyle}>
						blurb
						<textarea
							style={{ ...fieldStyle, minHeight: 100, resize: 'vertical' }}
							value={target.blurb}
							onChange={(e) => updateForTarget(selection.slug, {
								blurb: e.target.value,
							})}
						/>
					</label>
					<label style={labelStyle}>
						skillSet (comma-separated ids)
						<input
							style={fieldStyle}
							value={target.skillSet.join(', ')}
							onChange={(e) => {
								const next = e.target.value
									.split(',')
									.map((part) => part.trim())
									.filter(Boolean) as SkillTag[];
								updateForTarget(selection.slug, { skillSet: next });
							}}
						/>
					</label>
					<label style={labelStyle}>
						preExpandHighlightIds (comma-separated)
						<input
							style={fieldStyle}
							value={(target.preExpandHighlightIds ?? []).join(', ')}
							onChange={(e) => {
								const next = e.target.value
									.split(',')
									.map((part) => part.trim())
									.filter(Boolean);
								updateForTarget(selection.slug, {
									preExpandHighlightIds: next.length > 0
										? next
										: undefined,
								});
							}}
						/>
					</label>
				</div>
			);
		}
	}
	else if(selection?.kind === 'for-new') {
		editor = (
			<div style={{ display: 'grid', gap: 8 }}>
				<label style={labelStyle}>
					new /for/ slug
					<input
						style={fieldStyle}
						value={newSlugDraft}
						onChange={(e) => setNewSlugDraft(e.target.value)}
						onKeyDown={(e) => {
							if(e.key === 'Enter') {
								e.preventDefault();
								createForSlug();
							}
						}}
					/>
				</label>
				<div>
					<HudButton onClick={createForSlug}>
						Create slug
					</HudButton>
				</div>
			</div>
		);
	}

	return (
		<>
			<div
				style={modalStyle}
				aria-hidden={!showLogin && !showDenied}
			>
				{showDenied
					? (
						<p style={{ margin: 0 }}>
							Access denied.
						</p>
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
									<p style={{ margin: 0, color: '#fca5a5' }}>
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
									style={fieldStyle}
									inputMode="numeric"
									autoComplete="one-time-code"
									value={otpCode}
									onChange={(e) => setOtpCode(e.target.value)}
								/>
							</label>
							{loginError
								? (
									<p style={{ margin: 0, color: '#fca5a5' }}>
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
					<strong style={{ flex: 1 }}>experience</strong>
					<HudButton
						disabled={saving || !saveWritable}
						onClick={() => {
							void onSave();
						}}
					>
						{saving ? '…' : 'Save'}
					</HudButton>
				</div>
				{saveState
					? (
						<p style={{ margin: '0 0 8px', opacity: 0.85 }}>
							{saveState}
						</p>
					)
					: null}
				<ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
					{roles.map((role) => (
						<li
							key={role.id}
							style={{ marginBottom: 6 }}
						>
							<details>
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
									{role.id}
								</summary>
								<ul style={{ listStyle: 'none', margin: '4px 0 0', paddingLeft: 10 }}>
									{role.highlights.map((highlight, index) => (
										<li
											key={highlight.id}
											style={{ marginBottom: 4 }}
										>
											<details>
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
													{`h${index}`}
												</summary>
												<ul style={{ listStyle: 'none', margin: '2px 0 0', paddingLeft: 10 }}>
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
																onClick={() => setSelection({
																	kind,
																	roleId: role.id,
																	highlightId: highlight.id,
																})}
																style={treeBtnStyle(
																	selection?.kind === kind
																	&& 'highlightId' in selection
																	&& selection.highlightId === highlight.id,
																)}
															>
																{label}
															</button>
														</li>
													))}
												</ul>
											</details>
										</li>
									))}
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
								</ul>
							</details>
						</li>
					))}
				</ul>
				<details style={{ marginTop: 10 }}>
					<summary style={{ cursor: 'pointer' }}>
						skill-tags.json
					</summary>
					<textarea
						style={{ ...fieldStyle, minHeight: 100, marginTop: 6 }}
						value={JSON.stringify(skillTags, null, '\t')}
						onChange={(e) => {
							try {
								const parsed = JSON.parse(e.target.value) as ReturnType<
									typeof cloneSkillTags
								>;
								if(
									Array.isArray(parsed.categories)
									&& Array.isArray(parsed.tags)
								) {
									setSkillTags(parsed);
								}
							}
							catch {
								// keep typing until valid JSON
							}
						}}
					/>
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
								key={target.slug}
								style={{ marginBottom: 4 }}
							>
								<button
									type="button"
									onClick={() => setSelection({
										kind: 'for-target',
										slug: target.slug,
									})}
									style={treeBtnStyle(
										selection?.kind === 'for-target'
										&& selection.slug === target.slug,
									)}
								>
									{`for/${target.slug}`}
								</button>
							</li>
						))}
						<li>
							<button
								type="button"
								onClick={() => setSelection({ kind: 'for-new' })}
								style={treeBtnStyle(selection?.kind === 'for-new')}
							>
								+ new slug
							</button>
						</li>
					</ul>
				</details>
			</aside>

			<section
				style={bottomStyle}
				aria-hidden={!showPanes}
			>
				{editor}
			</section>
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
	};
}
