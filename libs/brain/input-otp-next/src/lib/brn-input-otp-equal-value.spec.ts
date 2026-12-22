import { pasteText, renderOtp, textboxes } from './testing/brn-input-otp-testing.test';

describe('BrnInputOtp, a paste of the code it holds', () => {
	it('announces no change but completes again, as Base UI (otp-field/root/OTPFieldRoot.tsx:268-273)', async () => {
		const change = vi.fn();
		const complete = vi.fn();
		const { fixture } = await renderOtp(
			'defaultValue="123456" (valueChange)="change($event)" (valueComplete)="complete($event)"',
			{ change, complete },
		);

		pasteText(textboxes()[0], '123456');
		await fixture.whenStable();

		expect(change).not.toHaveBeenCalled();
		expect(complete.mock.calls).toEqual([['123456']]);
	});
});
