import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [formControl]="control" [(inputValue)]="text">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="Apple" data-testid="Apple">Apple</div>
				</div>
			</div>
		</div>
	`,
})
class BoundTextHost {
	public readonly control = new FormControl<string | null>(null);
	public readonly text = signal('');
}

describe('BrnCombobox with a bound inputValue when its form throws', () => {
	let fixture: ComponentFixture<BoundTextHost>;

	afterEach(() => {
		fixture.destroy();
	});

	it('known gap: a pick whose form throws leaves the bound text at what was typed, although the value is taken', async () => {
		fixture = TestBed.createComponent(BoundTextHost);
		const { control, text } = fixture.componentInstance;
		control.setValidators(({ value }) => {
			if (value === 'Apple') throw new Error('validator failed');
			return null;
		});
		await settle(fixture);
		await userEvent.click(input());
		await userEvent.keyboard('Ap');
		await until(fixture, () => {
			expect(get('Apple')).toBeVisible();
		});
		const errors: string[] = [];
		const failed = (event: ErrorEvent): void => {
			event.preventDefault();
			event.stopImmediatePropagation();
			errors.push(event.message);
		};
		window.addEventListener('error', failed, { capture: true });
		try {
			await userEvent.click(get('Apple'));
			await settle(fixture);
		} finally {
			window.removeEventListener('error', failed, { capture: true });
		}

		expect([...new Set(errors)]).toEqual([expect.stringContaining('validator failed')]);
		expect(control.value).toBe('Apple');
		expect(text()).toBe('Ap');
		expect(input().value).toBe('Ap');
	});
});
