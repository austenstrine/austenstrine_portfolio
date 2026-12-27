'use client';

import {
	CV_SUMMARY_PARAGRAPHS,
	skillTagsFromSoftwareExperience,
} from '../../data/cv-content';
import { skillGroupsFromPresentTags } from '../../data/experience-skills';
import { useExperienceLive } from '../../lib/use-experience-live';
import {
	cvAdditionalExperienceRoles,
	cvPrimaryExperienceRoles,
	educationExperienceRoles,
	extracurricularExperienceRoles,
	rolePrintBullets,
} from '../../data/experience';
import { recommendations } from '../../data/recommendations';
import {
	SITE_EMAIL,
	SITE_GITHUB,
	SITE_HEADLINE,
	SITE_LINKEDIN,
	SITE_LOCATION_TAG,
	SITE_NAME,
	SITE_OG_IMAGE,
	SITE_PHONE,
	SITE_PHONE_HREF,
	SITE_URL,
} from '../../lib/site';

export function CvDocument() {
	useExperienceLive();
	const cvSkillGroups = skillGroupsFromPresentTags(
		skillTagsFromSoftwareExperience(),
	);
	const siteHost = SITE_URL.replace(/^https?:\/\//, '');
	const linkedInPath = SITE_LINKEDIN
		.replace(/^https?:\/\//, '')
		.replace(/^www\./, '')
		.replace(/\/$/, '');
	const githubPath = SITE_GITHUB
		.replace(/^https?:\/\//, '');

	return (
		<div className="cv">
			<header className="cv-header">
				<div className="cv-header-main">
					<h1>
						{SITE_NAME}
					</h1>
					<p className="cv-headline">
						{SITE_HEADLINE}
					</p>
					<div className="cv-contact">
						<ul className="cv-contact-list">
							<li>
								<a href={`mailto:${SITE_EMAIL}`}>
									{SITE_EMAIL}
								</a>
							</li>
							<li>
								<a href={SITE_PHONE_HREF}>
									{SITE_PHONE}
								</a>
							</li>
							<li>
								<a href={SITE_URL}>
									{siteHost}
								</a>
							</li>
						</ul>
						<ul className="cv-contact-list">
							<li>
								<a
									href={SITE_LINKEDIN}
									target="_blank"
									rel="noopener noreferrer"
								>
									{linkedInPath}
								</a>
							</li>
							<li>
								<a
									href={SITE_GITHUB}
									target="_blank"
									rel="noopener noreferrer"
								>
									{githubPath}
								</a>
							</li>
						</ul>
						<p className="cv-location">
							{SITE_LOCATION_TAG}
						</p>
					</div>
				</div>
				<img
					className="cv-photo"
					src={SITE_OG_IMAGE}
					alt={SITE_NAME}
					width={112}
					height={112}
				/>
			</header>

			<section className="cv-section cv-summary">
				<h2 className="cv-section-title">
					Summary
				</h2>
				{CV_SUMMARY_PARAGRAPHS.map((paragraph) => (
					<p key={paragraph.slice(0, 48)}>
						{paragraph}
					</p>
				))}
			</section>

			{/* Experience bullets: SSOT = apps/web/src/data/experience.ts */}
			<section className="cv-section">
				<h2 className="cv-section-title">
					Experience
				</h2>
				{cvPrimaryExperienceRoles.map((role) => (
					<div
						className="cv-job"
						key={role.id}
					>
						<div className="cv-job-header">
							<span className="cv-job-title">
								{role.title}
							</span>
							{role.dates
								? (
									<span className="cv-job-dates">
										{role.dates}
									</span>
								)
								: null}
						</div>
						<div className="cv-job-company">
							{role.organization}
							{(role.id === 'lumber' || role.id === 'gogreen')
								? ' · Full-time'
								: null}
						</div>
						{role.location
							? (
								<div className="cv-job-meta">
									{role.location}
								</div>
							)
							: null}
						{rolePrintBullets(role).length > 0
							? (
								<ul>
									{rolePrintBullets(role).map((bullet) => (
										<li key={bullet}>
											{bullet}
										</li>
									))}
								</ul>
							)
							: null}
					</div>
				))}
			</section>

			<section className="cv-section">
				<h2 className="cv-section-title">
					Additional Experience
				</h2>
				<table className="cv-additional">
					<tbody>
						{cvAdditionalExperienceRoles.map((role) => (
							<tr key={role.id}>
								<td>
									<div>
										{role.title}
									</div>
									<div className="cv-additional-org">
										{role.organization}
									</div>
								</td>
								<td>
									{rolePrintBullets(role).join('; ')}
								</td>
								<td>
									{role.dates ?? ''}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</section>

			<div className="cv-edu-skills">
				<section className="cv-section cv-section--education">
					<h2 className="cv-section-title">
						Education
					</h2>
					{educationExperienceRoles.map((role) => (
						<div
							className="cv-job"
							key={role.id}
						>
							<div className="cv-job-header">
								<span className="cv-job-title">
									{role.title}
								</span>
								{role.dates
									? (
										<span className="cv-job-dates">
											{role.dates}
										</span>
									)
									: null}
							</div>
							<div className="cv-job-company">
								{role.organization}
							</div>
							{role.location
								? (
									<div className="cv-job-meta">
										{role.location}
									</div>
								)
								: null}
							{rolePrintBullets(role).length > 0
								? (
									<ul>
										{rolePrintBullets(role).map((bullet) => (
											<li key={bullet}>
												{bullet}
											</li>
										))}
									</ul>
								)
								: null}
						</div>
					))}
				</section>
				<section className="cv-section cv-section--skills">
					<h2 className="cv-section-title">
						Skills
					</h2>
					<div className="cv-skills-grid">
						{cvSkillGroups.map((group) => (
							<div
								className="cv-skill-group"
								key={group.label}
							>
								<div className="cv-skill-label">
									{group.label}
								</div>
								<div className="cv-skill-list">
									{group.list}
								</div>
							</div>
						))}
					</div>
				</section>
			</div>

			{/* Extracurriculars: SSOT = experience.ts extracurricularExperienceRoles */}
			<section className="cv-section">
				<h2 className="cv-section-title">
					Extracurriculars
				</h2>
				{extracurricularExperienceRoles.map((role) => (
					<div
						className="cv-job"
						key={role.id}
					>
						<div className="cv-job-header">
							<span className="cv-job-title">
								{role.title}
							</span>
							{role.dates
								? (
									<span className="cv-job-dates">
										{role.dates}
									</span>
								)
								: null}
						</div>
						<div className="cv-job-company">
							{role.organization}
						</div>
						{role.location
							? (
								<div className="cv-job-meta">
									{role.location}
								</div>
							)
							: null}
						{rolePrintBullets(role).length > 0
							? (
								<ul>
									{rolePrintBullets(role).map((bullet) => (
										<li key={bullet}>
											{bullet}
										</li>
									))}
								</ul>
							)
							: null}
					</div>
				))}
			</section>

			<section className="cv-section">
				<h2 className="cv-section-title">
					Recommendations
				</h2>
				{recommendations.map((recommendation) => {
					const paragraphs = recommendation.text
						.split('\n')
						.filter(Boolean);
					const linkedInHandle = recommendation.profileUrl
						.replace(/^https?:\/\//, '')
						.replace(/^www\./, '')
						.replace(/\/$/, '');

					return (
						<article
							className="cv-recommendation"
							key={recommendation.name}
						>
							<div className="cv-recommendation-header">
								<div>
									<a
										className="cv-recommendation-name"
										href={recommendation.profileUrl}
										target="_blank"
										rel="noopener noreferrer"
									>
										{recommendation.name}
									</a>
									<div className="cv-recommendation-meta">
										{recommendation.headline}
										{' · '}
										{recommendation.relationship}
										{' · '}
										{recommendation.date}
									</div>
									<a
										className="cv-recommendation-profile"
										href={recommendation.profileUrl}
										target="_blank"
										rel="noopener noreferrer"
									>
										{linkedInHandle}
									</a>
								</div>
							</div>
							{paragraphs.map((paragraph) => (
								<p key={paragraph.slice(0, 48)}>
									{paragraph}
								</p>
							))}
						</article>
					);
				})}
			</section>
		</div>
	);
}
