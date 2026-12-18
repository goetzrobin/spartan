import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnSliderImports } from '../index';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnSliderImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSliderRoot id="single" [defaultValue]="30">
			<output brnSliderValue></output>
			<div brnSliderControl><div brnSliderThumb id="single-thumb"></div></div>
		</div>
		<div brnSliderRoot id="range" [defaultValue]="[30, 40]">
			<output brnSliderValue></output>
			<div brnSliderControl>
				<div brnSliderThumb id="low"></div>
				<div brnSliderThumb id="high"></div>
			</div>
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

function thumbTag(html: string, id: string): string {
	return new RegExp(`<div[^>]*id="${id}"[^>]*>`).exec(html)?.[0] ?? '';
}

describe('BrnSlider on the server', () => {
	it('single thumb on the server [sld-209]', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();
		expect(thumbTag(html, 'single-thumb')).toContain('inset-inline-start: 30%');
		expect(html).toMatch(/<input[^>]*type="range"[^>]*aria-valuenow="30"/);
	});

	it('multiple thumbs on the server [sld-212]', async () => {
		const html = await renderOnServer();
		expect(thumbTag(html, 'low')).toContain('inset-inline-start: 30%');
		expect(thumbTag(html, 'high')).toContain('inset-inline-start: 40%');
	});
});
