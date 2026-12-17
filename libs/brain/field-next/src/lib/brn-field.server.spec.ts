import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnFieldImports } from '../index';

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnFieldImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm>
			<fieldset brnFieldset>
				<legend brnFieldsetLegend id="legend">Account</legend>
				<div brnField name="email" id="field">
					<label brnFieldLabel id="label">Email</label>
					<input brnFieldControl id="email" required value="ada@x.co" />
					<p brnFieldDescription id="hint">We never share it</p>
					<div brnFieldError id="error">Required</div>
				</div>
				<div brnField>
					<input brnFieldControl aria-label="Name" [formControl]="name" />
				</div>
			</fieldset>
		</form>
	`,
})
class ServerApp {
	public readonly name = new FormControl('', [Validators.required]);
}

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

describe('BrnField on the server', () => {
	it('renders the parts and their associations on the server without reading the DOM', async () => {
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();
		expect(html).toMatch(/<form[^>]*novalidate/);
		expect(html).toMatch(/<fieldset[^>]*aria-labelledby="legend"/);
		expect(html).toMatch(/<label[^>]*for="email"/);
		expect(html).toMatch(/<input[^>]*aria-labelledby="label"/);
		expect(html).toMatch(/<input[^>]*aria-describedby="hint"/);
		expect(html).toMatch(/<div[^>]*id="field"[^>]*data-filled=""/);
		expect(html).toMatch(/<div[^>]*id="error"[^>]*hidden=""/);
		expect(html).not.toMatch(/data-invalid/);
	});
});
