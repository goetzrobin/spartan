import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnToggle } from '@spartan-ng/brain/toggle-next';
import { BrnToggleGroup } from './brn-toggle-group';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnToggleGroup, BrnToggle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToggleGroup id="single" [defaultValue]="['two']">
			<button brnToggle id="one" value="one">One</button>
			<button brnToggle id="two" value="two">Two</button>
		</div>
		<div brnToggleGroup id="multiple" multiple disabled orientation="vertical" [value]="['a', 'b']">
			<button brnToggle id="a" value="a">A</button>
			<button brnToggle id="b" value="b">B</button>
		</div>
	`,
})
class ServerApp {}

function renderOnServer(): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(
				ServerApp,
				{ providers: [provideServerRendering(), provideZonelessChangeDetection()] },
				context,
			),
		{ document: '<html><head></head><body><brn-test-server-app></brn-test-server-app></body></html>', url: '/' },
	);
}

function tagOf(html: string, tag: string, id: string): string {
	return new RegExp(`<${tag}[^>]*id="${id}"[^>]*>`).exec(html)?.[0] ?? '';
}

describe('BrnToggleGroup on the server', () => {
	it('renders the group and the pressed state of its items in the server markup [ng-tgg-8]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();

		const single = tagOf(html, 'div', 'single');
		expect(single).toContain('role="group"');
		expect(single).toContain('data-orientation="horizontal"');
		expect(single).not.toContain('data-multiple');
		expect(single).not.toContain('data-disabled');

		const one = tagOf(html, 'button', 'one');
		expect(one).toContain('aria-pressed="false"');
		expect(one).not.toContain('data-pressed');
		expect(one).not.toContain('data-state');
		expect(one).toContain('aria-disabled="false"');
		const two = tagOf(html, 'button', 'two');
		expect(two).toContain('aria-pressed="true"');
		expect(two).toContain('data-pressed=""');
		expect(two).not.toContain('data-state');

		const multiple = tagOf(html, 'div', 'multiple');
		expect(multiple).toContain('data-multiple=""');
		expect(multiple).toContain('data-disabled=""');
		expect(multiple).toContain('data-orientation="vertical"');
		for (const id of ['a', 'b']) {
			const item = tagOf(html, 'button', id);
			expect(item).toContain('aria-pressed="true"');
			expect(item).toContain('disabled=""');
			expect(item).toContain('aria-disabled="true"');
		}
	});
});
