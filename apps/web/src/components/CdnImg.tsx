'use client';

import { useState, type ImgHTMLAttributes } from 'react';
import { CDN_BASE_URL, cdnUrl, type CdnImageOptions } from '../lib/cdn';
import { useCdnBase } from './CdnBaseProvider';

type CdnImgProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & {
	src: string;
	cdn?: CdnImageOptions;
};

export function CdnImg({ src, cdn, onError, ...props }: CdnImgProps) {
	const [failed, setFailed] = useState(false);
	const cdnBase = useCdnBase() ?? CDN_BASE_URL;
	const resolved = !failed && cdnBase ? cdnUrl(src, cdn, cdnBase) : src;

	return (
		<img
			{...props}
			src={resolved}
			onError={(event) => {
				if(!failed && resolved !== src) {
					setFailed(true);
					return;
				}
				onError?.(event);
			}}
		/>
	);
}
