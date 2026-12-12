import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnToggle } from './brn-toggle';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnToggle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnToggle id="plain">Plain</button>
		<button brnToggle id="default" defaultPressed>Default</button>
		<button brnToggle id="controlled" [pressed]="true" defaultPressed="false">Controlled</button>
		<button brnToggle id="disabled" disabled>Disabled</button>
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

function tagOf(html: string, id: string): string {
	return new RegExp(`<button[^>]*id="${id}"[^>]*>`).exec(html)?.[0] ?? '';
}

describe('BrnToggle on the server', () => {
	it('renders the pressed state of each toggle in the server markup', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();

		const plain = tagOf(html, 'plain');
		expect(plain).toContain('aria-pressed="false"');
		expect(plain).toContain('data-state="off"');
		expect(plain).toContain('type="button"');
		expect(plain).not.toContain('data-pressed');
		expect(plain).not.toContain('disabled');

		const defaulted = tagOf(html, 'default');
		expect(defaulted).toContain('aria-pressed="true"');
		expect(defaulted).toContain('data-pressed=""');
		expect(defaulted).toContain('data-state="on"');

		expect(tagOf(html, 'controlled')).toContain('aria-pressed="true"');

		const disabled = tagOf(html, 'disabled');
		expect(disabled).toContain('disabled=""');
		expect(disabled).toContain('data-disabled=""');
	});
});
