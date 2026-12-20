import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnComboboxImports } from '../index';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox defaultValue="Banana">
			<input brnComboboxInput id="fruit" />
			<button brnComboboxClear id="clear">clear</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="Apple">Apple</div>
					<div brnComboboxItem value="Banana">Banana</div>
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

describe('BrnCombobox on the server', () => {
	it('renders a closed combobox input with its value label and is torn down without errors', async () => {
		const errors = vi.spyOn(console, 'error');
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();
		expect(html).toMatch(/<input[^>]*role="combobox"[^>]*value="Banana"[^>]*>/);
		expect(html).toMatch(/<input[^>]*aria-expanded="false"[^>]*>/);
		expect(html).toMatch(/<button[^>]*id="clear"(?![^>]*hidden)[^>]*>/);
		expect(html).not.toContain('role="listbox"');
		expect(errors).not.toHaveBeenCalled();
		errors.mockRestore();
	});
});
