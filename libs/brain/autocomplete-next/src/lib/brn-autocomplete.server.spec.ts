import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnAutocompleteImports } from '../index';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete defaultValue="Ban" defaultOpen>
			<input brnAutocompleteInput id="fruit" />
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList>
					<div brnAutocompleteItem value="Apple">Apple</div>
					<div brnAutocompleteItem value="Banana">Banana</div>
				</div>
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

describe('BrnAutocomplete on the server', () => {
	it('renders on the server without touching the DOM [acng-17]', async () => {
		const errors = vi.spyOn(console, 'error');
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();
		expect(html).toMatch(/<input[^>]*role="combobox"[^>]*value="Ban"[^>]*>/);
		expect(errors).not.toHaveBeenCalled();
		errors.mockRestore();
	});
});
