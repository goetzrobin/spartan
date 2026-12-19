import { Directive, inject, input, type OnInit, TemplateRef, ViewContainerRef } from '@angular/core';
import { fireEvent, render } from '@testing-library/angular';
import { otpImports, otpSlots } from './testing/brn-input-otp-testing.test';

@Directive({ selector: '[brnTestShadow]' })
class TestShadow implements OnInit {
	private readonly _template = inject<TemplateRef<unknown>>(TemplateRef);
	private readonly _views = inject(ViewContainerRef);
	public readonly host = input.required<HTMLElement>({ alias: 'brnTestShadow' });

	ngOnInit(): void {
		const view = this._views.createEmbeddedView(this._template);
		view.detectChanges();
		this.host()
			.attachShadow({ mode: 'open' })
			.append(...(view.rootNodes as Node[]));
	}
}

describe('BrnInputOtp: hidden input registration', () => {
	it('submits the completed code from a hidden input inside a shadow root', async () => {
		const host = document.body.appendChild(document.createElement('div'));
		const values: (FormDataEntryValue | null)[] = [];
		const submitted = (event: SubmitEvent) => {
			event.preventDefault();
			values.push(new FormData(event.currentTarget as HTMLFormElement).get('otp'));
		};
		try {
			await render(
				`<ng-template [brnTestShadow]="host">
					<form (submit)="submitted($event)">
						<brn-input-otp length="6" name="otp" autoSubmit>${otpSlots(6)}</brn-input-otp>
					</form>
				</ng-template>`,
				{ imports: [...otpImports, TestShadow], componentProperties: { host, submitted } },
			);
			const first = host.shadowRoot?.querySelector<HTMLInputElement>('input[brnInputOtpInput]') ?? null;
			expect(first).not.toBeNull();
			if (first !== null) fireEvent.input(first, { target: { value: '123456' } });
			expect(values).toEqual(['123456']);
		} finally {
			host.remove();
		}
	});
});
