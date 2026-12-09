import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnDialogImports } from '../index';

@Component({
	selector: 'brn-dialog-default-open-app',
	imports: [BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog defaultOpen>
			<button brnDialogTrigger id="trigger">Open</button>
			<div brnDialogContent *brnDialogPortal>dialog content</div>
		</div>
	`,
})
class App {}

describe('BrnDialog that starts open, on the server', () => {
	it('renders the trigger as open and no content, and is destroyed without waiting for a backdrop it never placed', async () => {
		const html = await renderApplication(
			(context) =>
				bootstrapApplication(App, { providers: [provideServerRendering(), provideZonelessChangeDetection()] }, context),
			{
				document: '<html><head></head><body><brn-dialog-default-open-app></brn-dialog-default-open-app></body></html>',
				url: '/',
			},
		);
		expect(html).toMatch(/<button[^>]*id="trigger"[^>]*aria-expanded="true"/);
		expect(html).not.toContain('dialog content');
		expect(html).not.toContain('data-brn-popover-backdrop');
	});
});
