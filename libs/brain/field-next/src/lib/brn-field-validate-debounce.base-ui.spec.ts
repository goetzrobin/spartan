import type { ComponentFixture } from '@angular/core/testing';
import { BrnCheckboxImports } from '@spartan-ng/brain/checkbox-next';
import { BrnRadioGroupImports } from '@spartan-ng/brain/radio-group-next';
import { BrnSwitchImports } from '@spartan-ng/brain/switch-next';
import { fireEvent, render, screen } from '@testing-library/angular';
import { BrnFieldImports } from '../index';

const imports = [...BrnFieldImports, ...BrnCheckboxImports, ...BrnRadioGroupImports, ...BrnSwitchImports];

function change(control: HTMLElement, value: string): void {
	fireEvent.input(control, { target: { value } });
}

function fakeTimers(): void {
	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
}

function tick(fixture: ComponentFixture<unknown>, ms: number): void {
	vi.advanceTimersByTime(ms);
	fixture.detectChanges();
}

async function microtasks(fixture: ComponentFixture<unknown>): Promise<void> {
	await Promise.resolve();
	await Promise.resolve();
	await Promise.resolve();
	fixture.detectChanges();
}

describe('BrnField, Base UI FieldRoot: prop validationDebounceTime', () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it('should debounce validation [fld-137]', async () => {
		const validate = (value: unknown) => (String(value).length < 3 ? 'error' : null);
		const { fixture } = await render(
			`<div brnField [validationDebounceTime]="100" validationMode="onChange" [validate]="validate">
				<input brnFieldControl />
				<div brnFieldError data-testid="error"></div>
			</div>`,
			{ imports, componentProperties: { validate } },
		);
		fakeTimers();
		const control = screen.getByRole<HTMLInputElement>('textbox');
		const error = screen.getByTestId('error');
		expect(error).toHaveAttribute('hidden');

		change(control, 't');
		expect(control).not.toHaveAttribute('aria-invalid');

		tick(fixture, 99);
		change(control, 'te');
		tick(fixture, 99);
		expect(control).not.toHaveAttribute('aria-invalid');

		tick(fixture, 1);
		expect(control).toHaveAttribute('aria-invalid', 'true');
		expect(error).not.toHaveAttribute('hidden');
		expect(error).toHaveTextContent('error');
	});

	it('should debounce validation for field-aware controls [fld-138]', async () => {
		const validate = vi.fn((value: unknown) => (value === true ? 'error' : null));
		const { fixture } = await render(
			`<div brnField [validationDebounceTime]="100" validationMode="onChange" [validate]="validate">
				<brn-checkbox />
				<div brnFieldError data-testid="error"></div>
			</div>`,
			{ imports, componentProperties: { validate } },
		);
		fakeTimers();
		const control = screen.getByRole('checkbox');

		fireEvent.click(control);
		expect(control).toHaveAttribute('aria-checked', 'true');
		expect(validate).not.toHaveBeenCalled();
		expect(control).not.toHaveAttribute('aria-invalid');

		tick(fixture, 99);
		expect(validate).not.toHaveBeenCalled();
		expect(control).not.toHaveAttribute('aria-invalid');

		tick(fixture, 1);
		expect(validate).toHaveBeenCalledTimes(1);
		expect(control).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('error');
	});

	it('should debounce validation for radio groups [fld-139]', async () => {
		const validate = vi.fn((value: unknown) => (value === 'b' ? 'error' : null));
		const { fixture } = await render(
			`<div brnField [validationDebounceTime]="100" validationMode="onChange" [validate]="validate">
				<div brnRadioGroup>
					<brn-radio value="a" />
					<brn-radio value="b" />
				</div>
				<div brnFieldError data-testid="error"></div>
			</div>`,
			{ imports, componentProperties: { validate } },
		);
		fakeTimers();
		const control = screen.getByRole('radiogroup');

		const second = screen.getAllByRole('radio')[1] as HTMLElement;
		fireEvent.click(second);
		expect(second).toHaveAttribute('aria-checked', 'true');
		expect(validate).not.toHaveBeenCalled();
		expect(control).not.toHaveAttribute('aria-invalid');

		tick(fixture, 99);
		expect(validate).not.toHaveBeenCalled();
		expect(control).not.toHaveAttribute('aria-invalid');

		tick(fixture, 1);
		expect(validate).toHaveBeenCalledTimes(1);
		expect(validate.mock.lastCall?.[0]).toBe('b');
		expect(control).toHaveAttribute('aria-invalid', 'true');
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('error');
	});

	it('drops a pending debounced validation when the control unmounts [fld-140]', async () => {
		const validate = vi.fn(() => 'error');
		const { fixture } = await render(
			`<div brnField data-testid="root" [validationDebounceTime]="100" validationMode="onChange" [validate]="validate">
				@if (mounted) {
					<input brnFieldControl data-testid="control" />
				}
				<div brnFieldError data-testid="error"></div>
			</div>
			<button type="button" (click)="mounted = false">unmount</button>`,
			{ imports, componentProperties: { validate, mounted: true } },
		);
		fakeTimers();

		change(screen.getByTestId('control'), 'abc');
		tick(fixture, 99);

		fireEvent.click(screen.getByText('unmount'));
		fixture.detectChanges();
		expect(screen.queryByTestId('control')).toBeNull();

		tick(fixture, 100);

		expect(validate).not.toHaveBeenCalled();
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
		expect(screen.getByTestId('root')).not.toHaveAttribute('data-invalid');
	});

	it('ignores async validation results superseded during debounce [fld-141]', async () => {
		const resolvers: Record<string, (value: string | null) => void> = {};
		const validate = vi.fn(
			(value: unknown) =>
				new Promise<string | null>((resolve) => {
					resolvers[String(value)] = resolve;
				}),
		);
		const { fixture } = await render(
			`<div brnField [validationDebounceTime]="100" validationMode="onChange" [validate]="validate">
				<input brnFieldControl />
				<div brnFieldError data-testid="error"></div>
			</div>`,
			{ imports, componentProperties: { validate } },
		);
		fakeTimers();
		const control = screen.getByRole<HTMLInputElement>('textbox');
		const error = screen.getByTestId('error');

		change(control, 'old');
		tick(fixture, 100);
		expect(validate.mock.lastCall?.[0]).toBe('old');

		change(control, 'new');
		expect(resolvers['old']).toBeDefined();
		resolvers['old']?.('old error');
		await microtasks(fixture);

		expect(error).toHaveAttribute('hidden');
		expect(error).not.toHaveTextContent('old error');
		expect(control).not.toHaveAttribute('aria-invalid');

		tick(fixture, 100);
		expect(validate.mock.lastCall?.[0]).toBe('new');
		expect(resolvers['new']).toBeDefined();
		resolvers['new']?.(null);
		await microtasks(fixture);

		expect(error).toHaveAttribute('hidden');
		expect(error).not.toHaveTextContent('old error');
		expect(control).not.toHaveAttribute('aria-invalid');
	});

	it('drops a pending validation when another field-aware control takes ownership [fld-144]', async () => {
		const validate = vi.fn(() => 'error');
		const { fixture } = await render(
			`<div brnField data-testid="root" [validationDebounceTime]="100" validationMode="onChange" [validate]="validate">
				<input brnFieldControl data-testid="control" />
				@if (showSwitch) {
					<brn-switch />
				}
				<div brnFieldError data-testid="error"></div>
			</div>
			<button type="button" (click)="showSwitch = true">add switch</button>`,
			{ imports, componentProperties: { validate, showSwitch: false } },
		);
		fakeTimers();

		change(screen.getByTestId('control'), 'abc');
		tick(fixture, 99);

		fireEvent.click(screen.getByText('add switch'));
		fixture.detectChanges();
		expect(screen.getByRole('switch')).toBeInTheDocument();

		tick(fixture, 100);

		expect(validate).not.toHaveBeenCalled();
		expect(screen.getByTestId('error')).toHaveAttribute('hidden');
		expect(screen.getByTestId('root')).not.toHaveAttribute('data-invalid');
	});

	it('keeps a pending debounce armed across the first registration [fld-145]', async () => {
		const validate = vi.fn(() => 'error');
		const { fixture } = await render(
			`<div brnField data-testid="root" [validationDebounceTime]="100" validationMode="onChange" [validate]="validate">
				<input brnFieldControl data-testid="control" />
				<div brnFieldError data-testid="error"></div>
			</div>`,
			{ imports, componentProperties: { validate } },
		);
		fakeTimers();

		change(screen.getByTestId('control'), 'abc');
		expect(validate).not.toHaveBeenCalled();
		tick(fixture, 100);

		expect(validate).toHaveBeenCalledTimes(1);
		expect(screen.getByTestId('error')).not.toHaveAttribute('hidden');
		expect(screen.getByTestId('error')).toHaveTextContent('error');
	});
});

describe('BrnField, a negative validationDebounceTime', () => {
	it('validates at once instead of throwing', async () => {
		const validate = vi.fn(() => 'error');
		await render(
			`<div brnField validationMode="onChange" validationDebounceTime="-50" [validate]="validate">
				<input brnFieldControl />
				<div brnFieldError data-testid="error"></div>
			</div>`,
			{ imports, componentProperties: { validate } },
		);

		change(screen.getByRole('textbox'), 'a');

		expect(validate).toHaveBeenCalled();
		expect(screen.getByTestId('error')).toHaveTextContent('error');
	});
});
