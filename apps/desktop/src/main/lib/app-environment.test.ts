import { describe, expect, it } from "bun:test";
import { resolveSupersetHomeDir } from "./app-environment";

describe("resolveSupersetHomeDir", () => {
	it("falls back to default when unset", () => {
		expect(resolveSupersetHomeDir(undefined, "/Users/test", "darwin")).toBe(
			"\\Users\\test\\.superset",
		);
	});

	it("expands Windows %VAR% tokens", () => {
		process.env.SystemDrive = "C:";
		expect(
			resolveSupersetHomeDir(
				"%SystemDrive%/ProgramData/Microsoft/Windows/Caches",
				"C:\\Users\\test",
				"win32",
			),
		).toBe("C:/ProgramData/Microsoft/Windows/Caches");
	});

	it("falls back when unresolved Windows token remains", () => {
		delete process.env.MISSING_TOKEN;
		expect(
			resolveSupersetHomeDir(
				"%MISSING_TOKEN%/ProgramData/Microsoft/Windows/Caches%",
				"C:\\Users\\test",
				"win32",
			),
		).toBe("C:\\Users\\test\\.superset");
	});
});
