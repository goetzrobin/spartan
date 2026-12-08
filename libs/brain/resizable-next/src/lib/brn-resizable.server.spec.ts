import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnResizableImports } from '../index';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnResizableImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-resizable-group id="group">
			<brn-resizable-panel id="left" defaultSize="30" />
			<brn-resizable-handle />
			<brn-resizable-panel id="right" [defaultSize]="70" />
		</brn-resizable-group>
	`,
})
class ServerApp {}

function render(): Promise<string> {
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

describe('BrnResizableGroup on the server', () => {
	it('should not cause layout shift for server-rendered client components [rrp-7]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await render();
		expect(html).toMatch(/<brn-resizable-panel[^>]*id="left"[^>]*style="[^"]*flex-grow: 30;/);
		expect(html).toMatch(/<brn-resizable-panel[^>]*id="right"[^>]*style="[^"]*flex-grow: 70;/);
		expect(html).toMatch(/<brn-resizable-group[^>]*style="[^"]*display: flex;/);
	});
});
