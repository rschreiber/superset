export const IS_WINDOWS = process.platform === "win32";

export function getHookScriptName(baseName: string): string {
	return `${baseName}.${IS_WINDOWS ? "ps1" : "sh"}`;
}

export function getHookTemplateFileName(baseName: string): string {
	return `${baseName}.template.${IS_WINDOWS ? "ps1" : "sh"}`;
}

function quotePosix(value: string): string {
	return `'${value.replaceAll("'", "'\\''")}'`;
}

function quoteWindows(value: string): string {
	return `"${value.replaceAll('"', '\\"')}"`;
}

export function buildHookCommand(scriptPath: string, ...args: string[]): string {
	if (IS_WINDOWS) {
		const quotedArgs = args.map((arg) => quoteWindows(arg)).join(" ");
		return `pwsh -NoLogo -NoProfile -NonInteractive -File ${quoteWindows(scriptPath)}${quotedArgs ? ` ${quotedArgs}` : ""}`;
	}

	const quotedArgs = args.map((arg) => quotePosix(arg)).join(" ");
	return `${quotePosix(scriptPath)}${quotedArgs ? ` ${quotedArgs}` : ""}`;
}
