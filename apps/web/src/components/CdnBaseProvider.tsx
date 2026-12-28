'use client';

import { createContext, useContext, type ReactNode } from 'react';

const CdnBaseContext = createContext<string | null>(null);

export function CdnBaseProvider({
	base,
	children,
}: {
	base: string;
	children: ReactNode;
}) {
	return (
		<CdnBaseContext.Provider value={base}>
			{children}
		</CdnBaseContext.Provider>
	);
}

export function useCdnBase() {
	return useContext(CdnBaseContext);
}
