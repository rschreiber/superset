import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { getHookTemplateFileName, IS_WINDOWS } from "./hook-scripts";
import { NOTIFY_SCRIPT_MARKER } from "./notify-hook";

describe("getNotifyScriptContent", () => {
	it("bumps the notify hook marker when hook semantics change", () => {
		expect(NOTIFY_SCRIPT_MARKER).toBe("# Superset agent notification hook v3");
	});

	it("emits the v2 host-service payload with full agent identity", () => {
		const script = readFileSync(
			path.join(
				import.meta.dir,
				"templates",
				getHookTemplateFileName("notify-hook"),
			),
			"utf-8",
		);

			if (IS_WINDOWS) {
				expect(script).toContain("$resourceId = if ($payload.resourceId)");
			expect(script).toContain("$sessionId = if ($resourceId) { $resourceId }");
			expect(script).toContain("terminalId = $env:SUPERSET_TERMINAL_ID");
			expect(script).toContain('"resourceId=$resourceId"');
			expect(script).toContain('"hookSessionId=$hookSessionId"');
		} else {
			expect(script).toContain('RESOURCE_ID=$(echo "$INPUT"');
			expect(script).toContain(
				"SESSION_ID=" + "\u0024{RESOURCE_ID:-$HOOK_SESSION_ID}",
			);
			expect(script).toContain(
				'PAYLOAD="{\\"json\\":{\\"terminalId\\":\\"$(json_escape "$SUPERSET_TERMINAL_ID")\\",\\"eventType\\":\\"$(json_escape "$EVENT_TYPE")\\"}}"',
			);
			expect(script).toContain('--data-urlencode "resourceId=$RESOURCE_ID"');
				expect(script).toContain(
					'--data-urlencode "hookSessionId=$HOOK_SESSION_ID"',
				);
			}
		});

	it("gives the v2 host-service hook enough time to deliver", () => {
		const script = readFileSync(
			path.join(
				import.meta.dir,
				"templates",
				getHookTemplateFileName("notify-hook"),
			),
			"utf-8",
		);

		if (IS_WINDOWS) {
			expect(script).toContain("Invoke-WebRequest -Uri $env:SUPERSET_HOST_AGENT_HOOK_URL");
			expect(script).toContain("-TimeoutSec 5");
		} else {
			expect(script).toContain(
				'curl -sX POST "$SUPERSET_HOST_AGENT_HOOK_URL" \\\n    --connect-timeout 2 --max-time 5',
			);
		}
	});

	it("falls back to the v1 Electron hook when v2 is unavailable", () => {
		const script = readFileSync(
			path.join(
				import.meta.dir,
				"templates",
				getHookTemplateFileName("notify-hook"),
			),
			"utf-8",
		);

			if (IS_WINDOWS) {
				expect(script).toContain("if ($env:SUPERSET_HOST_AGENT_HOOK_URL)");
			expect(script).toContain("if (-not $env:SUPERSET_TAB_ID -and -not $sessionId)");
			expect(script).toContain('"http://127.0.0.1:$port/hook/complete?"');
			expect(script).toContain('"paneId=$($env:SUPERSET_PANE_ID)"');
			expect(script).toContain('"tabId=$($env:SUPERSET_TAB_ID)"');
			expect(script).toContain('"sessionId=$sessionId"');
		} else {
			expect(script).toContain('if [ -n "$SUPERSET_HOST_AGENT_HOOK_URL" ]; then');
			expect(script).toContain(
				'[ -z "$SUPERSET_TAB_ID" ] && [ -z "$SESSION_ID" ] && exit 0',
			);
			expect(script).toContain(
				'curl -sG "http://127.0.0.1:' +
					"$" +
					"{SUPERSET_PORT:-{{DEFAULT_PORT}}}" +
					'/hook/complete"',
			);
			expect(script).toContain('--data-urlencode "paneId=$SUPERSET_PANE_ID"');
			expect(script).toContain('--data-urlencode "tabId=$SUPERSET_TAB_ID"');
				expect(script).toContain('--data-urlencode "sessionId=$SESSION_ID"');
			}
		});
});

describe("per-agent hook scripts dispatch to v2", () => {
	const expectedV2Payload =
		'PAYLOAD="{\\"json\\":{\\"terminalId\\":\\"$(json_escape "$SUPERSET_TERMINAL_ID")\\",\\"eventType\\":\\"$(json_escape "$EVENT_TYPE")\\",\\"agent\\":{\\"agentId\\":\\"$(json_escape "$SUPERSET_AGENT_ID")\\",\\"sessionId\\":\\"$(json_escape "$HOOK_SESSION_ID")\\"}}}"';

	for (const template of [
		"cursor-hook.template.sh",
		"copilot-hook.template.sh",
		"gemini-hook.template.sh",
	]) {
		it(`${template} posts v2 first and falls back to v1`, () => {
			const script = readFileSync(
				path.join(import.meta.dir, "templates", template),
				"utf-8",
			);
			expect(script).toContain(expectedV2Payload);
			expect(script).toContain('curl -sX POST "$SUPERSET_HOST_AGENT_HOOK_URL"');
			expect(script).toContain(
				'if [ -n "$SUPERSET_HOST_AGENT_HOOK_URL" ] && [ -n "$SUPERSET_TERMINAL_ID" ]; then',
			);
			expect(script).toContain("/hook/complete");
			expect(script).toContain('V1_EVENT_TYPE="$EVENT_TYPE"');
			expect(script).toContain("eventType=$V1_EVENT_TYPE");
			expect(script).toContain("terminalId=$SUPERSET_TERMINAL_ID");
			expect(script).toContain("SUPERSET_TAB_ID");
			expect(script).toContain("SUPERSET_PANE_ID");
		});
	}
});
