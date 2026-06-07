import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const projectRoot = join(import.meta.dirname, "..");
const targetArch = process.env.TARGET_ARCH || process.arch;
const targetPlatform = process.env.TARGET_PLATFORM || process.platform;
type DesktopPackageJson = {
	devDependencies: {
		electron: string;
	};
};
const packageJson = JSON.parse(
	readFileSync(join(projectRoot, "package.json"), "utf8"),
) as DesktopPackageJson;
const electronVersion = packageJson.devDependencies.electron.replace(/^\^/, "");

const betterSqliteDir = join(projectRoot, "node_modules", "better-sqlite3");
const betterSqliteBinary = join(
	betterSqliteDir,
	"build",
	"Release",
	"better_sqlite3.node",
);

function ensureBetterSqlitePrebuild(): void {
	if (!existsSync(betterSqliteDir)) {
		console.error(
			"[prepare:native-binaries] better-sqlite3 is missing. Run `bun install` first.",
		);
		process.exit(1);
	}

	if (existsSync(betterSqliteBinary)) {
		console.log(
			"[prepare:native-binaries] better-sqlite3 binding already present",
		);
		return;
	}

	console.log(
		`[prepare:native-binaries] Fetching better-sqlite3 prebuild for electron ${electronVersion} (${targetPlatform}/${targetArch})...`,
	);

	execSync(
		[
			"bunx prebuild-install",
			"-r electron",
			`-t ${electronVersion}`,
			`--platform ${targetPlatform}`,
			`--arch ${targetArch}`,
		].join(" "),
		{
			cwd: betterSqliteDir,
			stdio: "inherit",
		},
	);

	if (!existsSync(betterSqliteBinary)) {
		console.error(
			[
				"[prepare:native-binaries] Failed to materialize better-sqlite3 binding.",
				"Expected file: node_modules/better-sqlite3/build/Release/better_sqlite3.node",
				"Try `bun run install:deps` on a machine with native build tools.",
			].join("\n"),
		);
		process.exit(1);
	}

	console.log("[prepare:native-binaries] better-sqlite3 binding ready");
}

ensureBetterSqlitePrebuild();
