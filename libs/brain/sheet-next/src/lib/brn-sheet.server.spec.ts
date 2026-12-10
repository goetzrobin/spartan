import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnSheetImports } from '../index';

@Component({
	selector: 'brn-sheet-server-app',
	imports: [BrnSheetImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container brnSheet>
			<button brnSheetTrigger id="closed-trigger">Open</button>
			<div brnSheetContent *brnSheetPortal side="left">closed content</div>
		</ng-container>
		<div brnSheet defaultOpen>
			<button brnSheetTrigger id="open-trigger">Open</button>
			<div brnSheetContent *brnSheetPortal side="left">open content</div>
		</div>
	`,
})
class App {}

describe('BrnSheet on the server', () => {
	it('renders its triggers and no content, also when it starts open [sheet-34]', async () => {
		const html = await renderApplication(
			(context) =>
				bootstrapApplication(App, { providers: [provideServerRendering(), provideZonelessChangeDetection()] }, context),
			{ document: '<html><head></head><body><brn-sheet-server-app></brn-sheet-server-app></body></html>', url: '/' },
		);
		expect(html).toMatch(/<button[^>]*id="closed-trigger"[^>]*aria-expanded="false"/);
		expect(html).toMatch(/<button[^>]*id="open-trigger"[^>]*aria-expanded="true"/);
		expect(html).not.toContain('closed content');
		expect(html).not.toContain('open content');
		expect(html).not.toContain('data-side');
	});
});
