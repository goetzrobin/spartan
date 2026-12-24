import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, type Type } from '@angular/core';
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

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form>
			<div brnAutocomplete defaultValue="Ban">
				<input brnAutocompleteInput />
				<button brnAutocompleteClear>x</button>
				<button brnAutocompleteTrigger>v</button>
			</div>
		</form>
	`,
})
class ServerButtons {}

function renderOnServer(app: Type<unknown> = ServerApp): Promise<string> {
	return renderApplication(
		(context) =>
			bootstrapApplication(app, { providers: [provideServerRendering(), provideZonelessChangeDetection()] }, context),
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

	it('renders the clear button and the trigger with the type button, so that a press before hydration submits nothing', async () => {
		const html = await renderOnServer(ServerButtons);

		expect(html).toMatch(/<button(?=[^>]*brnautocompleteclear)[^>]* type="button"/);
		expect(html).toMatch(/<button(?=[^>]*brnautocompletetrigger)[^>]* type="button"/);
	});
});
