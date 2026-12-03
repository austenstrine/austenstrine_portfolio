/**
 * Shared CV chrome copy (summary paragraphs + skill groups).
 *
 * Agents — preferred pattern:
 * - Job / role bullets and education narratives: `experience.ts` (SSOT).
 * - `/cv` must render experience from `professionalExperience` filters
 *   (`cvPrimaryExperienceRoles`, `cvAdditionalExperienceRoles`,
 *   `educationExperienceRoles`, `extracurricularExperienceRoles`), not
 *   hardcoded `<li>` job lists in `CvDocument.tsx`.
 * - Keep skill-group strings here in sync with tags/truth in experience;
 *   homepage `SkillsSection` imports these groups — do not fork a second list.
 * - Verbosity: CV-complete rich **details**; keep highlight **summaries** thin
 *   (collapsed). Fill lorem details from CV / `additional-details.txt`.
 */

export const CV_SUMMARY_PARAGRAPHS = [
	'I\'m a Senior Product, Catalog, and Search Software Engineer who has been programming (and loving it) for the past 10 years (since 2016), including 6 1/2 years of professional experience developing several production e-commerce sites. I specialize in owning features end to end and I partner very well with product owners. I\'m objectively a force stack multiplier in small teams when I have leeway to move fast and drill deep.',
	'My skills as an engineer are uniquely complimented by earlier sales, theater, and customer-service roles. In those roles I experienced a wide range of personalities, needs, tastes, preferences, desires, and skill levels, which inform the kinds of decisions I make when shipping features and products that will please both product owners and users.',
] as const;

export type CvSkillGroup = {
	label: string;
	list: string;
};

export const CV_SKILL_GROUPS: CvSkillGroup[] = [
	{
		label: 'Frontend',
		list: 'Next.js, React, TypeScript, Tailwind CSS, MUI, HTML5, CSS3, Chart.js',
	},
	{
		label: 'Backend',
		list: 'Node.js, NestJS (Nest.js), PHP, Laravel, REST APIs, Prisma',
	},
	{
		label: 'Data & search',
		list: 'PostgreSQL (Postgres), MySQL, MongoDB, Elasticsearch, OpenSearch, Unbxd, Redis',
	},
	{
		label: 'Mobile',
		list: 'Swift (iOS) and SQLite on a paid in-house app at GO Green. Dart/Flutter used there as well; TypeScript, Node.js, and React also from that period.',
	},
	{
		label: 'Infrastructure',
		list: 'AWS, Ubuntu, Apache, Bash, Git, CI/CD',
	},
	{
		label: 'How I work',
		list: 'Unsupervised ownership, product-owner communication, junior mentorship, production incident response.',
	},
];
