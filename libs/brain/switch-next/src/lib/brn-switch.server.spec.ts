import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnSwitchImports } from '../index';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnSwitchImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label for="wifi">Wi-Fi</label>
		<brn-switch id="wifi" name="wifi" defaultChecked><brn-switch-thumb /></brn-switch>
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

describe('BrnSwitch on the server', () => {
	it('renders on the server without reading the DOM [ng-sw-6]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();
		expect(html).toMatch(/<button[^>]*role="switch"[^>]*aria-checked="true"/);
		expect(html).toMatch(/<button[^>]*id="wifi"/);
		expect(html).toMatch(/<input[^>]*type="checkbox"[^>]*checked=""[^>]*name="wifi"/);
		expect(html).not.toMatch(/<button[^>]*aria-labelledby/);
		expect(html).toMatch(/<label for="wifi">/);
	});
});
