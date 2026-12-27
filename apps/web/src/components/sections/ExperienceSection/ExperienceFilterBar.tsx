'use client';

import { printSelectedExperience } from '../ExperiencePrintSheet';
import {
	experienceRoleCount,
	nonSoftwareRoleCount,
	softwareRoleCount,
} from './experienceSectionHelpers';
import { useExperienceLive } from '../../../lib/use-experience-live';
import { FacetCheck } from './FacetCheck';
import { SaveSelectedPdfButton } from './SaveSelectedPdfButton';
import type { ExperienceFilterBarProps } from './proptype';

export function ExperienceFilterBar({
	canPrintSelected,
	filtersOpen,
	onToggleFilters,
	onToggleKind,
	selectedForPrintCount,
	selectedKinds,
	sentinelRef,
	slotRef,
	stickyRef,
}: ExperienceFilterBarProps) {
	useExperienceLive();
	const softwareCount = softwareRoleCount();
	const nonSoftwareCount = nonSoftwareRoleCount();
	const roleCount = experienceRoleCount();
	return (
		<>
			<div
				aria-hidden="true"
				className="h-4"
				ref={sentinelRef}
			/>
			<div
				className="
					-mx-gutter
					[overflow-anchor:none]
				"
				ref={slotRef}
			>
			<div
				className="
					z-20
					bg-white
					px-gutter
					py-2
					[overflow-anchor:none]
					transition-transform
					duration-200
					ease-out
					motion-reduce:transition-none
					after:pointer-events-none
					after:absolute
					after:inset-x-0
					after:bottom-0
					after:h-px
					after:bg-slate-200
					after:content-['']
					after:opacity-0
					data-[stuck]:after:opacity-100
					data-[stuck]:shadow-[0_-1rem_0_0_#fff]
				"
				ref={stickyRef}
			>
				<div
					className="
						flex
						h-11
						flex-nowrap
						items-center
						justify-between
						gap-3
						md:hidden
					"
				>
					{filtersOpen
						? (
							<div
								className="
									flex
									min-w-0
									items-center
									gap-x-4
								"
							>
								<FacetCheck
									checked={selectedKinds.includes('software')}
									count={softwareCount}
									label="Software"
									onChange={() => onToggleKind('software')}
								/>
								<FacetCheck
									checked={selectedKinds.includes('non-software')}
									count={nonSoftwareCount}
									label="Non-software"
									onChange={() => onToggleKind('non-software')}
								/>
							</div>
						)
						: (
							<p
								aria-live="polite"
								className="
									truncate
									text-sm
									text-slate-600
								"
							>
								{`${selectedForPrintCount} of ${roleCount} selected for print`}
							</p>
						)}
					<div
						className="
							flex
							shrink-0
							items-center
							gap-2
						"
					>
						<SaveSelectedPdfButton
							disabled={!canPrintSelected}
							onClick={printSelectedExperience}
						/>
						<button
							className="
								shrink-0
								text-sm
								font-semibold
								text-ink
							"
							onClick={onToggleFilters}
							type="button"
						>
							{filtersOpen
								? 'Hide'
								: 'View'}
						</button>
					</div>
				</div>
				<div
					className="
						hidden
						items-center
						justify-between
						gap-x-4
						md:flex
					"
				>
					<div
						className="
							flex
							items-center
							gap-x-5
						"
					>
						<FacetCheck
							checked={selectedKinds.includes('software')}
							count={softwareCount}
							label="Software"
							onChange={() => onToggleKind('software')}
						/>
						<FacetCheck
							checked={selectedKinds.includes('non-software')}
							count={nonSoftwareCount}
							label="Non-software"
							onChange={() => onToggleKind('non-software')}
						/>
					</div>
					<div
						className="
							flex
							items-center
							gap-3
						"
					>
						<p
							aria-live="polite"
							className="
								text-sm
								text-slate-600
							"
						>
							{`${selectedForPrintCount} of ${roleCount} selected for print`}
						</p>
						<SaveSelectedPdfButton
							disabled={!canPrintSelected}
							onClick={printSelectedExperience}
						/>
					</div>
				</div>
			</div>
			</div>
		</>
	);
}
