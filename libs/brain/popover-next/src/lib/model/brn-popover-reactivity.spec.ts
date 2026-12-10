import { commands } from 'vitest/browser';

declare global {
	interface ImportMeta {
		glob(patterns: readonly string[]): Record<string, () => Promise<unknown>>;
	}
}

const files = Object.keys(import.meta.glob(['../../**/*.ts', '!../../**/*.spec.ts']));

function fromProject(file: string): string {
	return new URL(file, 'http://x/popover-next/src/lib/model/').pathname.slice(1);
}

describe('popover-next reactivity', () => {
	it('finds every source file of the entry point', () => {
		expect(files.map(fromProject)).toContain('popover-next/src/lib/brn-popover.ts');
		expect(files.map(fromProject)).toContain('popover-next/src/index.ts');
		expect(files.length).toBeGreaterThan(30);
	});

	it('the popover uses no effect() and no linkedSignal() [ng-7]', async () => {
		const offenders: string[] = [];
		for (const file of files.map(fromProject)) {
			const source = await commands.readFile(file);
			if (/\b(effect|linkedSignal)\s*\(/.test(source)) offenders.push(file);
		}
		expect(offenders).toEqual([]);
	});
});
