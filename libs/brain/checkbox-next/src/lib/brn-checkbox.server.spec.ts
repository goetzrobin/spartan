import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnCheckboxImports } from '../index';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnCheckboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<label for="terms">Terms</label>
		<brn-checkbox id="terms" name="terms" defaultChecked>
			<span *brnCheckboxIndicatorPresence brnCheckboxIndicator class="tick"></span>
		</brn-checkbox>
		<brn-checkbox id="off">
			<span *brnCheckboxIndicatorPresence brnCheckboxIndicator class="off-tick"></span>
		</brn-checkbox>
		<div brnCheckboxGroup [defaultValue]="['a']" [allValues]="['a', 'b']">
			<brn-checkbox parent id="all" />
			<brn-checkbox value="a" id="a" />
			<brn-checkbox value="b" id="b" />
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

describe('BrnCheckbox on the server', () => {
	it('renders on the server without reading the DOM [ng-cb-7]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();
		expect(html).toMatch(
			/<button[^>]*role="checkbox"[^>]*aria-checked="true"[^>]*id="terms"|<button[^>]*id="terms"[^>]*aria-checked="true"/,
		);
		expect(html).toMatch(/<input[^>]*type="checkbox"[^>]*checked=""[^>]*name="terms"/);
		expect(html).toMatch(/<span[^>]*class="tick"/);
		expect(html).not.toMatch(/class="off-tick"/);
		expect(html).toMatch(/<label for="terms">/);
		expect(html).toMatch(/<button[^>]*id="all"[^>]*aria-checked="mixed"|<button[^>]*aria-checked="mixed"[^>]*id="all"/);
		expect(html).toMatch(/aria-controls="a b"/);
	});
});
