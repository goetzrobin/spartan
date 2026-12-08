import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnSeparator } from './brn-separator';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnSeparator],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSeparator id="plain"></div>
		<div brnSeparator id="decorative" decorative orientation="vertical"></div>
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

describe('BrnSeparator on the server', () => {
	it('renders the role and the orientation attributes in the server markup', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();
		expect(html).toMatch(/<div[^>]*id="plain"[^>]*>/);
		const plain = /<div[^>]*id="plain"[^>]*>/.exec(html)?.[0] ?? '';
		expect(plain).toContain('role="separator"');
		expect(plain).toContain('aria-orientation="horizontal"');
		expect(plain).toContain('data-orientation="horizontal"');
		const decorative = /<div[^>]*id="decorative"[^>]*>/.exec(html)?.[0] ?? '';
		expect(decorative).toContain('role="none"');
		expect(decorative).not.toContain('aria-orientation');
		expect(decorative).toContain('data-orientation="vertical"');
	});
});
