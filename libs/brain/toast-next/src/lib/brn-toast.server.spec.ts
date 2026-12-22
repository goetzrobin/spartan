import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnToastImports } from '../index';

@Component({
	selector: 'brn-toast-server-app',
	imports: [BrnToastImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider id="provider">
			<div *brnToastPortal brnToastViewport id="viewport"></div>
		</div>
	`,
})
class App {}

describe('BrnToast on the server', () => {
	it('does not add the containers on the server [ngtoast-52]', async () => {
		const html = await renderApplication(
			(context) =>
				bootstrapApplication(App, { providers: [provideServerRendering(), provideZonelessChangeDetection()] }, context),
			{ document: '<html><head></head><body><brn-toast-server-app></brn-toast-server-app></body></html>', url: '/' },
		);

		expect(html).toContain('id="provider"');
		expect(html).not.toContain('id="viewport"');
	});
});
