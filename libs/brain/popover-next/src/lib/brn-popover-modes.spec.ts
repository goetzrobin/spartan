import { commands } from 'vitest/browser';

const files = Object.keys(import.meta.glob(['./**/*.spec.ts', '!./**/*.server.spec.ts']));

function fromProject(file: string): string {
	return new URL(file, 'http://x/popover-next/src/lib/').pathname.slice(1);
}

describe('BrnPopover change detection modes', () => {
	it('runs every spec that renders a component in both zone and zoneless mode [ng-1]', async () => {
		const sources = await Promise.all(
			files.map(async (file) => [file, await commands.readFile(fromProject(file))] as const),
		);
		const rendering = sources.filter(([, source]) => source.includes('TestBed.createComponent('));
		expect(rendering.length).toBeGreaterThan(1);
		const single = rendering.filter(([, source]) => !source.includes('describe.each(brnChangeDetectionModes)'));
		expect(single.map(([file]) => file)).toEqual([]);
	});
});
