function run(command: string[], env: Record<string, string | undefined> = {}) {
	const proc = Bun.spawnSync({
		cmd: command,
		stdout: "inherit",
		stderr: "inherit",
		env: { ...process.env, ...env },
	});
	if (proc.exitCode !== 0) {
		process.exit(proc.exitCode);
	}
}

if (process.env.SUPERSET_POSTINSTALL_RUNNING) {
	process.exit(0);
}

const guardedEnv = { SUPERSET_POSTINSTALL_RUNNING: "1" };

run(["bunx", "sherif"], guardedEnv);

if (process.env.CI) {
	process.exit(0);
}

run(["bun", "run", "--filter=@superset/desktop", "install:deps"], guardedEnv);
