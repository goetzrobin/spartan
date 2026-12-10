import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { Subject } from 'rxjs';
import { BrnComboboxContent } from './brn-combobox-content';
import { BrnComboboxInput } from './brn-combobox-input';
import { BrnComboboxBaseToken } from './brn-combobox.token';

type SimpleValue = string | number | boolean | null | undefined;

interface PartialControlState {
	invalid?: boolean;
	spartanInvalid?: boolean;
	touched?: boolean;
	dirty?: boolean;
}

/** Minimal stand-in for the CDK ActiveDescendantKeyManager used by BrnComboboxInput. */
function keyManagerStub() {
	return {
		change: new Subject<void>(),
		activeItem: undefined,
		activeItemIndex: -1,
		onKeydown: vi.fn(),
	};
}

function comboboxStub(initialValue: SimpleValue = null, state: PartialControlState | null = null) {
	const value = signal<SimpleValue>(initialValue);
	return {
		value,
		search: signal(''),
		isExpanded: signal(false),
		disabledState: signal(false),
		itemToString: signal(undefined),
		mode: signal('combobox'),
		listId: signal<string | undefined>(undefined),
		hasValue: computed(() => value() !== undefined && value() !== null && value() !== ''),
		keyManager: keyManagerStub(),
		controlState: signal(
			state !== null
				? { dirty: false, errors: null, invalid: false, spartanInvalid: false, touched: false, ...state }
				: null,
		),
	};
}

@Component({
	selector: 'brn-combobox-input-host',
	imports: [BrnComboboxInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<input aria-label="Test" brnComboboxInput />
	`,
})
class ComboboxInputHost {}

const renderInput = async (combobox: ReturnType<typeof comboboxStub>) =>
	render(ComboboxInputHost, {
		providers: [{ provide: BrnComboboxBaseToken, useValue: combobox }],
	});

/** Renders the input in popup mode by faking the presence of BrnComboboxContent via DI. */
const renderInputInPopup = async (combobox: ReturnType<typeof comboboxStub>) =>
	render(ComboboxInputHost, {
		providers: [
			{ provide: BrnComboboxBaseToken, useValue: combobox },
			{ provide: BrnComboboxContent, useValue: {} },
		],
	});

function keyboardComboboxStub(options: { expanded?: boolean } = {}) {
	const value = signal<SimpleValue>(null);
	const isExpanded = signal(options.expanded ?? false);
	const selectActiveItem = vi.fn(() => {
		if (isExpanded()) {
			isExpanded.set(false);
		}
	});
	return {
		value,
		search: signal(''),
		isExpanded,
		disabledState: signal(false),
		itemToString: signal(undefined),
		mode: signal('combobox'),
		listId: signal<string | undefined>(undefined),
		hasValue: computed(() => value() !== undefined && value() !== null && value() !== ''),
		controlState: signal(null),
		keyManager: keyManagerStub(),
		selectActiveItem,
		close: vi.fn(() => isExpanded.set(false)),
		open: vi.fn(() => isExpanded.set(true)),
		resetValue: vi.fn(),
		registerComboboxInput: vi.fn(),
	};
}

describe('BrnComboboxInput', () => {
	describe('value display', () => {
		it('displays the label of a string value [cbng-10]', async () => {
			const combobox = comboboxStub('angular');
			await renderInput(combobox);
			const input = screen.getByLabelText('Test') as HTMLInputElement;
			expect(input.value).toBe('angular');
		});

		it('displays the label of a numeric value (including 0) [cbng-10]', async () => {
			const combobox = comboboxStub(0);
			await renderInput(combobox);
			const input = screen.getByLabelText('Test') as HTMLInputElement;
			expect(input.value).toBe('0');
		});

		it('displays the label of a boolean false value [cbng-10]', async () => {
			const combobox = comboboxStub(false);
			await renderInput(combobox);
			const input = screen.getByLabelText('Test') as HTMLInputElement;
			expect(input.value).toBe('false');
		});

		it('does not display a label for null value [cbng-10]', async () => {
			const combobox = comboboxStub(null);
			await renderInput(combobox);
			const input = screen.getByLabelText('Test') as HTMLInputElement;
			expect(input.value).toBe('');
		});

		it('does not display a label for undefined value [cbng-10]', async () => {
			const combobox = comboboxStub(undefined);
			await renderInput(combobox);
			const input = screen.getByLabelText('Test') as HTMLInputElement;
			expect(input.value).toBe('');
		});
	});

	describe('form-state attributes in combobox mode', () => {
		it('sets only data-invalid while the error state matcher does not report the error [cbx-608, ngcbx-185]', async () => {
			await renderInput(comboboxStub(null, { invalid: true, spartanInvalid: false }));
			const input = screen.getByLabelText('Test');
			expect(input).not.toHaveAttribute('aria-invalid');
			expect(input).toHaveAttribute('data-invalid', 'true');
		});

		it('sets aria-invalid once the error state matcher reports the error [cbng-4]', async () => {
			await renderInput(comboboxStub(null, { invalid: true, spartanInvalid: true }));
			const input = screen.getByLabelText('Test');
			expect(input).toHaveAttribute('aria-invalid', 'true');
			expect(input).toHaveAttribute('data-invalid', 'true');
		});

		it('omits aria-invalid and data-invalid when the control is valid [cbng-4]', async () => {
			await renderInput(comboboxStub(null, { invalid: false }));
			const input = screen.getByLabelText('Test');
			expect(input).not.toHaveAttribute('aria-invalid');
			expect(input).not.toHaveAttribute('data-invalid');
		});

		it('sets data-matches-spartan-invalid when spartanInvalid is true [cbng-4]', async () => {
			await renderInput(comboboxStub(null, { spartanInvalid: true }));
			expect(screen.getByLabelText('Test')).toHaveAttribute('data-matches-spartan-invalid', 'true');
		});

		it('omits data-matches-spartan-invalid when spartanInvalid is false [cbng-4]', async () => {
			await renderInput(comboboxStub(null, { spartanInvalid: false }));
			expect(screen.getByLabelText('Test')).not.toHaveAttribute('data-matches-spartan-invalid');
		});

		it('sets data-touched when the control is touched [cbx-594]', async () => {
			await renderInput(comboboxStub(null, { touched: true }));
			expect(screen.getByLabelText('Test')).toHaveAttribute('data-touched', 'true');
		});

		it('omits data-touched when the control is not touched [cbng-4]', async () => {
			await renderInput(comboboxStub(null, { touched: false }));
			expect(screen.getByLabelText('Test')).not.toHaveAttribute('data-touched');
		});

		it('sets data-dirty when the control is dirty [cbx-595]', async () => {
			await renderInput(comboboxStub(null, { dirty: true }));
			expect(screen.getByLabelText('Test')).toHaveAttribute('data-dirty', 'true');
		});

		it('omits data-dirty when the control is not dirty [cbng-4]', async () => {
			await renderInput(comboboxStub(null, { dirty: false }));
			expect(screen.getByLabelText('Test')).not.toHaveAttribute('data-dirty');
		});

		it('omits all form-state attributes when controlState is null [cbng-4]', async () => {
			await renderInput(comboboxStub(null, null));
			const input = screen.getByLabelText('Test');
			expect(input).not.toHaveAttribute('aria-invalid');
			expect(input).not.toHaveAttribute('data-invalid');
			expect(input).not.toHaveAttribute('data-matches-spartan-invalid');
			expect(input).not.toHaveAttribute('data-touched');
			expect(input).not.toHaveAttribute('data-dirty');
		});
	});

	describe('form-state attributes suppressed in popup mode (inside BrnComboboxContent)', () => {
		it('does not set aria-invalid or data-invalid even when the control is invalid [cbx-591]', async () => {
			await renderInputInPopup(comboboxStub(null, { invalid: true }));
			const input = screen.getByLabelText('Test');
			expect(input).not.toHaveAttribute('aria-invalid');
			expect(input).not.toHaveAttribute('data-invalid');
		});

		it('does not set data-matches-spartan-invalid even when spartanInvalid is true [cbng-8]', async () => {
			await renderInputInPopup(comboboxStub(null, { spartanInvalid: true }));
			expect(screen.getByLabelText('Test')).not.toHaveAttribute('data-matches-spartan-invalid');
		});

		it('does not set data-touched even when the control is touched [cbng-8]', async () => {
			await renderInputInPopup(comboboxStub(null, { touched: true }));
			expect(screen.getByLabelText('Test')).not.toHaveAttribute('data-touched');
		});

		it('does not set data-dirty even when the control is dirty [cbng-8]', async () => {
			await renderInputInPopup(comboboxStub(null, { dirty: true }));
			expect(screen.getByLabelText('Test')).not.toHaveAttribute('data-dirty');
		});
	});

	describe('keyboard selection', () => {
		it('does not re-open the popover on the Enter that selects and closes an item [cbng-11]', async () => {
			const combobox = keyboardComboboxStub({ expanded: true });
			await renderInputInPopup(combobox);
			const input = screen.getByLabelText('Test');

			fireEvent.keyDown(input, { key: 'Enter' });

			expect(combobox.selectActiveItem).toHaveBeenCalledTimes(1);
			expect(combobox.open).not.toHaveBeenCalled();
			expect(combobox.isExpanded()).toBe(false);
		});

		it('opens a collapsed combobox on Enter [cbng-18]', async () => {
			const combobox = keyboardComboboxStub({ expanded: false });
			await renderInputInPopup(combobox);
			const input = screen.getByLabelText('Test');

			fireEvent.keyDown(input, { key: 'Enter' });

			expect(combobox.open).toHaveBeenCalledTimes(1);
			expect(combobox.isExpanded()).toBe(true);
		});

		it('closes without selecting on Tab [cbx-137]', async () => {
			const combobox = keyboardComboboxStub({ expanded: true });
			await renderInput(combobox);
			const input = screen.getByLabelText('Test');

			const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
			input.dispatchEvent(event);

			expect(combobox.selectActiveItem).not.toHaveBeenCalled();
			expect(combobox.close).toHaveBeenCalledTimes(1);
			expect(combobox.isExpanded()).toBe(false);
			// inline mode lets the browser move focus on
			expect(event.defaultPrevented).toBe(false);
		});

		it('closes without selecting and prevents default on Tab in popup mode [cbng-19]', async () => {
			const combobox = keyboardComboboxStub({ expanded: true });
			await renderInputInPopup(combobox);
			const input = screen.getByLabelText('Test');

			const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
			input.dispatchEvent(event);

			expect(combobox.selectActiveItem).not.toHaveBeenCalled();
			expect(combobox.close).toHaveBeenCalledTimes(1);
			expect(combobox.isExpanded()).toBe(false);
			// the input is inside the overlay, so Tab must be intercepted
			expect(event.defaultPrevented).toBe(true);
		});

		it('clears the value and prevents default on Escape when collapsed', async () => {
			const combobox = keyboardComboboxStub();
			combobox.value.set('angular');
			await renderInput(combobox);
			const input = screen.getByLabelText('Test');

			const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
			input.dispatchEvent(event);

			expect(combobox.resetValue).toHaveBeenCalledTimes(1);
			expect(event.defaultPrevented).toBe(true);
		});

		it('leaves Escape to outer handlers when there is nothing to clear [cbng-12]', async () => {
			const combobox = keyboardComboboxStub();
			await renderInput(combobox);
			const input = screen.getByLabelText('Test');

			const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
			input.dispatchEvent(event);

			expect(combobox.resetValue).not.toHaveBeenCalled();
			expect(event.defaultPrevented).toBe(false);
		});
	});
});
