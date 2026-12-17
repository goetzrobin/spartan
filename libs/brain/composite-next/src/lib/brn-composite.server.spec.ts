import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnCompositeImports } from '../index';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot dir="rtl" [disabledIndices]="[0]">
			<button brnCompositeItem type="button" id="first">First</button>
			<button brnCompositeItem type="button" id="second">Second</button>
			<button brnCompositeItem type="button" id="third" active>Third</button>
		</div>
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

describe('BrnCompositeRoot on the server', () => {
	it('hydrates a server-rendered list without a mismatch under Strict Mode [cmp-89, ng-cmp-26]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await render();
		expect(html).toMatch(/<button[^>]*id="first"[^>]*tabindex="-1"/);
		expect(html).toMatch(/<button[^>]*id="second"[^>]*tabindex="-1"/);
		expect(html).toMatch(/<button[^>]*id="third"[^>]*tabindex="0"/);
	});
});
