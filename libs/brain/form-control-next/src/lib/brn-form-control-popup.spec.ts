import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render, screen } from '@testing-library/angular';
import { BRN_FORM_CONTROL, BrnFormControl, type BrnFormControlRef, provideBrnFormControl } from '../index';

@Component({
	selector: 'brn-test-popup-control',
	providers: [
		provideBrnFormControl<string>({
			idPrefix: 'brn-test-popup-control-',
			equalProposal: 'refused',
			empty: '',
			parse: (raw) => (typeof raw === 'string' ? raw : ''),
			equal: (a, b) => a === b,
		}),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnFormControl, outputs: ['touched'] }],
	host: {
		'[attr.data-touched]': 'control.touched() ? "" : null',
		'[attr.data-focused]': 'control.focused() ? "" : null',
	},
	template: `
		<button type="button" data-testid="trigger">open</button>
	`,
})
class TestPopupControl {
	public readonly control = inject(BRN_FORM_CONTROL) as BrnFormControlRef<string>;
}

const template = `
	<brn-test-popup-control data-testid="host" [formControl]="form" (touched)="touched()" />
	<div data-testid="popup" tabindex="-1">popup</div>
	<button type="button" data-testid="outside">outside</button>
`;

async function setup() {
	const touched = vi.fn();
	const form = new FormControl('');
	const view = await render(template, {
		imports: [TestPopupControl, ReactiveFormsModule],
		componentProperties: { touched, form },
	});
	const control = view.debugElement.children[0]?.componentInstance as TestPopupControl;
	screen.getByTestId('trigger').focus();
	await expect.element(screen.getByTestId('host')).toHaveAttribute('data-focused', '');
	return { touched, form, control: control.control, host: screen.getByTestId('host') };
}

describe('BrnFormControl with a popup', () => {
	it('is not touched, and stays focused, when focus moves out while its popup is open', async () => {
		const { touched, form, control, host } = await setup();
		control.popupChanged({ type: 'popup-opened' });
		screen.getByTestId('popup').focus();
		await expect.element(screen.getByTestId('popup')).toHaveFocus();

		expect(host).toHaveAttribute('data-focused', '');
		expect(host).not.toHaveAttribute('data-touched');
		expect(form.touched).toBe(false);
		expect(touched).not.toHaveBeenCalled();
	});

	it.each(['outside-press', 'focus-out'] as const)('is touched when its popup closes by %s', async (reason) => {
		const { touched, form, control, host } = await setup();
		control.popupChanged({ type: 'popup-opened' });
		screen.getByTestId('popup').focus();
		expect(form.touched).toBe(false);

		control.popupChanged({ type: 'popup-closed', reason });

		await expect.element(host).toHaveAttribute('data-touched', '');
		expect(host).not.toHaveAttribute('data-focused');
		expect(form.touched).toBe(true);
		expect(touched).toHaveBeenCalledTimes(1);
	});

	it.each(['item-press', 'escape-key', 'trigger-press'] as const)(
		'is not touched when its popup closes by %s, and is touched once focus leaves it afterwards',
		async (reason) => {
			const { touched, form, control, host } = await setup();
			control.popupChanged({ type: 'popup-opened' });
			screen.getByTestId('popup').focus();
			control.popupChanged({ type: 'popup-closed', reason });
			screen.getByTestId('trigger').focus();
			await expect.element(screen.getByTestId('trigger')).toHaveFocus();

			expect(host).toHaveAttribute('data-focused', '');
			expect(host).not.toHaveAttribute('data-touched');
			expect(form.touched).toBe(false);
			expect(touched).not.toHaveBeenCalled();

			screen.getByTestId('outside').focus();
			await expect.element(host).toHaveAttribute('data-touched', '');
			expect(host).not.toHaveAttribute('data-focused');
			expect(form.touched).toBe(true);
			expect(touched).toHaveBeenCalledTimes(1);
		},
	);
});

describe('BrnFormControl with a focus region', () => {
	it('stays focused and untouched while focus moves into a registered region, and is touched when it leaves the region', async () => {
		const { touched, form, control, host } = await setup();
		const unregister = control.focusRegions.register(screen.getByTestId('popup'));
		screen.getByTestId('popup').focus();
		await expect.element(screen.getByTestId('popup')).toHaveFocus();
		expect(host).toHaveAttribute('data-focused', '');
		expect(host).not.toHaveAttribute('data-touched');

		screen.getByTestId('outside').focus();
		await expect.element(host).toHaveAttribute('data-touched', '');
		expect(host).not.toHaveAttribute('data-focused');
		expect(form.touched).toBe(true);
		expect(touched).toHaveBeenCalledTimes(1);
		unregister();
	});

	it('counts focus moving from a region back to the control as staying', async () => {
		const { touched, control, host } = await setup();
		const unregister = control.focusRegions.register(screen.getByTestId('popup'));
		screen.getByTestId('popup').focus();
		screen.getByTestId('trigger').focus();
		await expect.element(screen.getByTestId('trigger')).toHaveFocus();
		expect(host).toHaveAttribute('data-focused', '');
		expect(touched).not.toHaveBeenCalled();
		unregister();
	});

	it('treats a region as outside again once it is unregistered', async () => {
		const { touched, control, host } = await setup();
		control.focusRegions.register(screen.getByTestId('popup'))();
		screen.getByTestId('popup').focus();
		await expect.element(host).toHaveAttribute('data-touched', '');
		expect(touched).toHaveBeenCalledTimes(1);
	});
});
