import { readFile } from 'fs/promises';
import { join } from 'path';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function rolesJsonCandidates(): string[] {
	return [
		join(process.cwd(), 'src/data/experience/roles.json'),
		join(process.cwd(), 'apps/web/src/data/experience/roles.json'),
	];
}

export async function GET() {
	let lastError: unknown = null;
	for(const path of rolesJsonCandidates()) {
		try {
			const raw = await readFile(path, 'utf8');
			const roles = JSON.parse(raw) as unknown;
			if(!Array.isArray(roles)) {
				return NextResponse.json(
					{ message: 'roles.json is not an array.' },
					{ status: 500 },
				);
			}
			return NextResponse.json(roles, {
				headers: {
					'Cache-Control': 'no-store',
				},
			});
		}
		catch(error) {
			lastError = error;
		}
	}
	const message = lastError instanceof Error
		? lastError.message
		: 'roles.json unreadable';
	return NextResponse.json(
		{ message },
		{ status: 500 },
	);
}
