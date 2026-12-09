import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnButton } from './brn-button';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnButton id="plain">Plain</button>
		<button brnButton id="disabled" disabled>Disabled</button>
		<button brnButton id="focusable" disabled focusableWhenDisabled>Focusable</button>
		<span brnButton id="custom" [nativeButton]="false" pending>Custom</span>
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
	return new RegExp(`<[a-z]+[^>]*id="${id}"[^>]*>`).exec(html)?.[0] ?? '';
}

describe('BrnButton on the server', () => {
	it('renders the button attributes in the server markup [ng-btn-13]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();

		expect(tagOf(html, 'plain')).toContain('type="button"');
		const disabled = tagOf(html, 'disabled');
		expect(disabled).toContain('disabled=""');
		expect(disabled).toContain('data-disabled=""');
		const focusable = tagOf(html, 'focusable');
		expect(focusable).toContain('aria-disabled="true"');
		expect(focusable).not.toContain(' disabled=""');
		const custom = tagOf(html, 'custom');
		expect(custom).toContain('role="button"');
		expect(custom).toContain('data-pending=""');
		expect(custom).toContain('aria-disabled="true"');
	});
});
