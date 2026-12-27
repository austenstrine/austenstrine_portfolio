'use client';

import {
	DateConnector,
	DateConnectorTail,
} from './DateConnector';
import { ExperienceRoleCard } from './ExperienceRoleCard';
import { PeekToggle } from './PeekToggle';
import { splitRoleDates } from './experienceSectionHelpers';
import type { ExperienceTimelineListProps } from './proptype';

export function ExperienceTimelineList({
	hidePeek,
	inScope,
	peekRole,
	peekedIds,
	roles,
	togglePeek,
}: ExperienceTimelineListProps) {
	return (
		<ol
			className="
				timeline-list
				relative
				mt-4
			"
		>
			<div
				aria-hidden="true"
				className="
					absolute
					bottom-3
					left-[7px]
					top-3
					w-px
					bg-slate-200
				"
			/>
			{roles.map((role) => {
				const scoped = inScope(role);
				const peeked = peekedIds.includes(role.id);
				const expanded = scoped || peeked;
				const dateRange = splitRoleDates(role.dates).range;
				const markClass = `
					flex
					h-4
					w-4
					items-center
					justify-center
					rounded-full
					border-2
					ring-4
					ring-white
					transition-[background-color,border-color]
					duration-300
					${scoped && expanded
						? 'border-sky bg-sky'
						: peeked && expanded
							? 'border-slate-400 bg-white'
							: 'border-slate-300 bg-white'}
				`;

				return (
					<li
						className={
							expanded
								? `
									relative
									flex
									items-start
									gap-4
									pb-6
									transition-[padding]
									duration-300
									last:pb-0
								`
								: `
									relative
									flex
									items-start
									gap-4
									pb-3
									transition-[padding]
									duration-300
									last:pb-0
								`
						}
						data-role-id={role.id}
						key={role.id}
					>
						{expanded
							? (
								<span
									aria-hidden="true"
									className="
										pointer-events-none
										absolute
										left-4
										top-[0.875rem]
										z-[1]
										h-px
										w-4
										bg-slate-200
									"
								/>
							)
							: null}
						<div
							className="
								relative
								z-10
								mt-1.5
								h-4
								w-4
								shrink-0
							"
						>
							{scoped
								? (
									<span
										aria-hidden="true"
										className={markClass}
										data-role-mark={role.id}
									/>
								)
								: (
									<button
										aria-label={
											expanded
												? `Hide ${role.title}`
												: `Peek ${role.title}`
										}
										className="
											absolute
											left-1/2
											top-1/2
											flex
											h-11
											w-11
											-translate-x-1/2
											-translate-y-1/2
											items-center
											justify-center
											md:h-4
											md:w-4
										"
										data-role-mark={role.id}
										onClick={() => (
											expanded
												? hidePeek(role.id)
												: peekRole(role.id)
										)}
										type="button"
									>
										<span
											aria-hidden="true"
											className={markClass}
										>
											<span
												aria-hidden="true"
												className={
													expanded
														? `
															block
															h-0.5
															w-2
															rounded-full
															bg-slate-400
															opacity-100
															transition-opacity
															duration-300
														`
														: `
															block
															h-0.5
															w-2
															rounded-full
															bg-slate-400
															opacity-0
															transition-opacity
															duration-300
														`
												}
											/>
										</span>
									</button>
								)}
						</div>
						<div className="min-w-0 flex-1">
							{!scoped
								? (
									<PeekToggle
										expanded={expanded}
										onClick={() => togglePeek(role.id)}
										range={dateRange || role.organization}
										roleId={role.id}
										title={role.title}
									/>
								)
								: null}
							<div
								aria-hidden={!expanded}
								className={
									expanded
										? 'timeline-fold timeline-fold-open'
										: 'timeline-fold'
								}
							>
								<div className="timeline-fold-inner">
									{scoped && dateRange
										? (
											<DateConnector
												range={dateRange}
												roleId={role.id}
											/>
										)
										: (
											<DateConnectorTail />
										)}
									<ExperienceRoleCard role={role} />
								</div>
							</div>
						</div>
					</li>
				);
			})}
		</ol>
	);
}
