import {defineConfig} from "cf/config";

// The built game as static assets on a Worker, with no Worker script.
//
//   just worker   builds and serves the build with `vp preview`, the way Cloudflare serves it
//   just deploy   deploys to l-game.motlin.com
export default defineConfig(
	{
		worker:
		{
			name: "l-game",
			compatibilityDate: "2026-11-01",
			// Served only on the custom domain; workers.dev and preview URLs are off.
			domains: ["l-game.motlin.com"],
			workersDev: false,
			previewUrls: false,
		},
	},
);
