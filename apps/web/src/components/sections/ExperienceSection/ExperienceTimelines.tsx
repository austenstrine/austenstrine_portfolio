'use client';

import { ExperienceTimelineList } from './ExperienceTimelineList';
import type { ExperienceTimelinesProps } from './proptype';

export function ExperienceTimelines({
	hidePeek,
	inScope,
	peekRole,
	peekedIds,
	timelineBlocks,
	timelinesRef,
	togglePeek,
}: ExperienceTimelinesProps) {
	return (
		<div
			className="mt-8 space-y-10"
			ref={timelinesRef}
		>
			{timelineBlocks.map((block) => (
				<section
					aria-labelledby={`timeline-${block.id}-heading`}
					key={block.id}
				>
					<h3
						className="
							text-xl
							font-semibold
							text-ink
						"
						id={`timeline-${block.id}-heading`}
					>
						{block.title}
					</h3>
					<ExperienceTimelineList
						hidePeek={hidePeek}
						inScope={inScope}
						peekRole={peekRole}
						peekedIds={peekedIds}
						roles={block.roles}
						togglePeek={togglePeek}
					/>
				</section>
			))}
		</div>
	);
}
