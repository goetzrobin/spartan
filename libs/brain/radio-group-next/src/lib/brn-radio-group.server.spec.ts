import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnRadioGroupImports } from '../index';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnRadioGroupImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnRadioGroup id="plan" name="plan" defaultValue="pro">
			<brn-radio id="free" value="free">Free</brn-radio>
			<brn-radio id="pro" value="pro">
				<span *brnRadioIndicatorPresence brnRadioIndicator></span>
				Pro
			</brn-radio>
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

describe('BrnRadioGroup on the server', () => {
	it('renders on the server without reading the DOM [ng-rg-19]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();
		expect(html).toMatch(/<div[^>]*role="radiogroup"[^>]*id="plan"/);
		expect(html).toMatch(/<button[^>]*id="free"[^>]*aria-checked="false"/);
		expect(html).toMatch(/<button[^>]*id="pro"[^>]*aria-checked="true"/);
		const inputs = html.match(/<input[^>]*type="radio"[^>]*>/g) ?? [];
		expect(inputs).toHaveLength(2);
		expect(inputs.every((input) => input.includes('name="plan"'))).toBe(true);
		expect(inputs.map((input) => input.includes('checked=""'))).toEqual([false, true]);
		expect(inputs[1]).toContain('value="pro"');
		expect(html.match(/brnradioindicator=""/g)).toHaveLength(1);
	});
});
