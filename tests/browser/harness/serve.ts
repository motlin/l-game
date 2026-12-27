import {spawn} from "node:child_process";
import {join, resolve} from "node:path";

process.title = "l-game-harness";

// Serves the build through `vp preview` on workerd, the way Cloudflare serves it, including public/_headers.
// Nothing touches the account.
const root = resolve(import.meta.dirname, "../../..");
const vp = join(root, "node_modules/.bin/vp");
const port = process.env["L_GAME_PORT"] ?? "4828";
const preview = spawn(
	vp,
	["preview", "--port", port, "--strictPort", "--host", "127.0.0.1"],
	{
		cwd: root,
		env:
		{
			...process.env,
			CI: "1",
			CF_SEND_TELEMETRY: "false",
		},
		stdio: "inherit",
	},
);
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => preview.kill(signal));
preview.on("exit", (code) => process.exit(code ?? 0));
