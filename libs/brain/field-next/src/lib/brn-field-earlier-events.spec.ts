import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { vi } from 'vitest';
import { BrnFieldImports } from '../index';

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form brnForm [errors]="{ to: 'Taken' }">
			<div brnField data-testid="field" validationMode="onChange" [validate]="check">
				<input brnFieldControl name="from" data-testid="from" />
				<input brnFieldControl name="to" required data-testid="to" />
				<div brnFieldError data-testid="error"></div>
			</div>
		</form>
	`,
})
class RangeHost {
	public readonly check = vi.fn((_value: unknown) => null);
}

async function typedInFrom() {
	const view = await render(RangeHost, { autoDetectChanges: true });
	await view.fixture.whenStable();
	const from = screen.getByTestId<HTMLInputElement>('from');
	fireEvent.focus(from);
	fireEvent.input(from, { target: { value: 'x' } });
	await view.fixture.whenStable();
	fireEvent.input(from, { target: { value: '' } });
	await view.fixture.whenStable();
	fireEvent.blur(from);
	await view.fixture.whenStable();
	return view.fixture.componentInstance;
}

describe('a field whose earlier control is typed in', () => {
	it('keeps the form error of the current control', async () => {
		await typedInFrom();
		expect(screen.getByTestId('error')).toHaveTextContent('Taken');
	});

	it('does not enforce the required of the current control', async () => {
		await typedInFrom();
		expect(screen.getByTestId('error').textContent.trim()).toBe('Taken');
		expect(screen.getByTestId<HTMLInputElement>('to').validity.valueMissing).toBe(true);
	});

	it('does not run the validator on the value of the earlier control', async () => {
		const host = await typedInFrom();
		expect(host.check).not.toHaveBeenCalledWith('x');
		expect(host.check.mock.calls.every(([value]) => value === '')).toBe(true);
	});

	it('becomes touched when the earlier control loses the focus', async () => {
		await typedInFrom();
		expect(screen.getByTestId('field')).toHaveAttribute('data-touched');
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
	});
});

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field" validationMode="onBlur" [validate]="check">
			<input brnFieldControl name="from" data-testid="from" />
			<input brnFieldControl name="to" data-testid="to" />
		</div>
	`,
})
class BlurHost {
	public readonly check = vi.fn((_value: unknown) => null);
}

describe('a field validated on blur whose earlier control loses the focus', () => {
	it('becomes touched without validating the value of the earlier control', async () => {
		const view = await render(BlurHost, { autoDetectChanges: true });
		await view.fixture.whenStable();
		const from = screen.getByTestId<HTMLInputElement>('from');
		fireEvent.focus(from);
		fireEvent.input(from, { target: { value: 'y' } });
		fireEvent.blur(from);
		await view.fixture.whenStable();
		expect(view.fixture.componentInstance.check).not.toHaveBeenCalled();
		expect(screen.getByTestId('field')).toHaveAttribute('data-touched');
	});
});

@Component({
	imports: [BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField data-testid="field">
			<input
				brnFieldControl
				#from
				data-testid="from"
				[disabled]="lockFrom()"
				(input)="lock.set(from.value.length > 3)"
			/>
			<input brnFieldControl data-testid="to" [disabled]="lock()" />
		</div>
	`,
})
class LockHost {
	public readonly lock = signal(false);
	public readonly lockFrom = signal(false);
}

describe('a field whose focused control is an earlier one', () => {
	it('stays focused when typing in it disables the current control', async () => {
		const view = await render(LockHost, { autoDetectChanges: true });
		await view.fixture.whenStable();
		const from = screen.getByTestId<HTMLInputElement>('from');
		from.focus();
		fireEvent.focus(from);
		await view.fixture.whenStable();
		expect(screen.getByTestId('field')).toHaveAttribute('data-focused');
		fireEvent.input(from, { target: { value: 'abcd' } });
		await view.fixture.whenStable();
		expect(screen.getByTestId<HTMLInputElement>('to').disabled).toBe(true);
		expect(screen.getByTestId('field')).toHaveAttribute('data-focused');
	});

	it('loses the focus when that earlier control is disabled', async () => {
		const view = await render(LockHost, { autoDetectChanges: true });
		await view.fixture.whenStable();
		const from = screen.getByTestId<HTMLInputElement>('from');
		from.focus();
		fireEvent.focus(from);
		await view.fixture.whenStable();
		view.fixture.componentInstance.lockFrom.set(true);
		await view.fixture.whenStable();
		expect(from.disabled).toBe(true);
		expect(screen.getByTestId('field')).not.toHaveAttribute('data-focused');
	});
});
