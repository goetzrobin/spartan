import { ChangeDetectionStrategy, Component, inject, provideZonelessChangeDetection } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import { BRN_FORM_CONTROL, BrnFormControl, type BrnFormControlRef, provideBrnFormControl } from '../index';

@Component({
	selector: 'brn-test-server-choice',
	providers: [
		provideBrnFormControl<string>({
			idPrefix: 'brn-test-server-choice-',
			equalProposal: 'refused',
			empty: '',
			parse: (raw) => (typeof raw === 'string' ? raw : ''),
			equal: (a, b) => a === b,
		}),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnFormControl, inputs: ['id', 'disabled'] }],
	host: { '[attr.data-disabled]': 'control.disabled() ? "" : null' },
	template: `
		<button type="button" [id]="control.controlId()">{{ control.value() }}</button>
	`,
})
class TestServerChoice {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
}

@Component({
	selector: 'brn-test-server-app',
	imports: [BrnFieldImports, ReactiveFormsModule, TestServerChoice],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField id="field">
			<label brnFieldLabel id="label">Plan</label>
			<brn-test-server-choice id="plan" [formControl]="plan" />
		</div>
		<label for="loose">Loose</label>
		<brn-test-server-choice id="loose" disabled />
	`,
})
class ServerApp {
	public readonly plan = new FormControl('basic');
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

describe('BrnFormControl on the server', () => {
	it('renders inside a field and is torn down without errors', async () => {
		const errors = vi.spyOn(console, 'error');
		expect(typeof globalThis.window).toBe('undefined');
		const html = await renderOnServer();
		expect(html).toMatch(/<label[^>]*id="label"[^>]*for="plan"/);
		expect(html).toMatch(/<brn-test-server-choice[^>]*id="loose"[^>]*data-disabled=""/);
		expect(html).toContain('basic');
		expect(errors).not.toHaveBeenCalled();
		errors.mockRestore();
	});
});
