/** @type {import('next').NextConfig} */
const nextConfig = {
	reactStrictMode: true,
	webpack: (config, { dev }) => {
		if(dev) {
			config.watchOptions = {
				...config.watchOptions,
				ignored: [
					'**/node_modules/**',
					'**/.git/**',
					'**/src/data/experience/*.json',
				],
			};
		}
		return config;
	},
	images: {
		remotePatterns: [
			{ protocol: 'https', hostname: 'cdn.local.austenstrine.dev' },
			{ protocol: 'https', hostname: 'cdn.austenstrine.dev' },
		],
	},
	async rewrites() {
		return [
			{
				source: '/cv.html',
				destination: '/cv',
			},
		];
	},
	async redirects() {
		return [
			{
				source: '/shop',
				destination: '/place-et-marque',
				permanent: true,
			},
			{
				source: '/shop/:path*',
				destination: '/place-et-marque/:path*',
				permanent: true,
			},
			{
				source: '/auth',
				destination: '/place-et-marque/auth/login',
				permanent: true,
			},
			{
				source: '/auth/:path*',
				destination: '/place-et-marque/auth/:path*',
				permanent: true,
			},
		];
	},
};

export default nextConfig;
