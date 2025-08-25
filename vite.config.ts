import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
	plugins: [
		react(),
		VitePWA({
			registerType: 'autoUpdate',
			includeAssets: ['favicon.svg', 'robots.txt', 'apple-touch-icon.png'],
			workbox: {
				maximumFileSizeToCacheInBytes: 25 * 1024 * 1024, // 25MB limit
				runtimeCaching: [
					{
						urlPattern: ({ url }) => url.pathname.startsWith('/models/'),
						handler: 'CacheFirst',
						options: {
							cacheName: 'models-cache',
							expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 30 }
						}
					}
				]
			},
			manifest: {
				name: 'Image Style Transfer',
				short_name: 'StyleXfer',
				description: 'On-device WebGPU style transfer',
				display: 'standalone',
				background_color: '#0b0b0b',
				theme_color: '#0b0b0b',
				icons: [
					{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
					{ src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' }
				]
			}
		})
	]
});
