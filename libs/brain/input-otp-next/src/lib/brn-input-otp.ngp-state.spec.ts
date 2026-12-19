import { By } from '@angular/platform-browser';
import { BrnFormControl } from '@spartan-ng/brain/form-control-next';
import { fireEvent } from '@testing-library/angular';
import { BrnInputOtpRoot } from './brn-input-otp-root';
import { ngpHidden, renderNgp } from './testing/brn-input-otp-ngp.test';

async function renderWithState(count: number, attrs = '') {
	const view = await renderNgp(count, attrs);
	const injector = view.fixture.debugElement.query(By.directive(BrnInputOtpRoot)).injector;
	const valueChange = vi.fn();
	const complete = vi.fn();
	injector.get(BrnFormControl).valueChange.subscribe(valueChange);
	injector.get(BrnInputOtpRoot).valueComplete.subscribe(complete);
	return { valueChange, complete };
}

describe('BrnInputOtp, ng-primitives NgpInputOtp: the outputs read through the injector', () => {
	it('emits valueChange as the value changes [ngotp-59]', async () => {
		const { valueChange } = await renderWithState(3);
		const input = ngpHidden();
		fireEvent.focus(input);
		fireEvent.input(input, { target: { value: '1' } });
		fireEvent.input(input, { target: { value: '12' } });
		expect(valueChange).toHaveBeenNthCalledWith(1, '1');
		expect(valueChange).toHaveBeenNthCalledWith(2, '12');
	});

	it('does not emit valueChange when the value is unchanged [ngotp-60]', async () => {
		const { valueChange } = await renderWithState(2, `[value]="'12'"`);
		const input = ngpHidden();
		fireEvent.focus(input);
		fireEvent.input(input, { target: { value: '12' } });
		expect(valueChange).not.toHaveBeenCalled();
	});

	it('emits valueComplete only once the OTP reaches its length [ngotp-61]', async () => {
		const { complete } = await renderWithState(3);
		const input = ngpHidden();
		fireEvent.focus(input);
		fireEvent.input(input, { target: { value: '12' } });
		expect(complete).not.toHaveBeenCalled();
		fireEvent.input(input, { target: { value: '123' } });
		expect(complete).toHaveBeenCalledWith('123');
		expect(complete).toHaveBeenCalledTimes(1);
	});
});
