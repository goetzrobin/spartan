import { ChangeDetectionStrategy, Component } from '@angular/core';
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
		<div brnCombobox [formControl]="control" (valueChange)="changes.push($event)">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Toggle</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="Apple" data-testid="Apple">Apple</div>
					<div brnComboboxItem value="Banana" data-testid="Banana">Banana</div>
				</div>
			</div>
		</div>
	`,
})
class FailingHost {
	public readonly control = new FormControl<string | null>(null);
	public readonly changes: unknown[] = [];
}

describe('BrnCombobox when its form throws', () => {
	let fixture: ComponentFixture<FailingHost>;

	async function pick(name: string): Promise<void> {
		await until(fixture, () => {
			expect(get(name)).toBeVisible();
		});
		await userEvent.click(get(name));
		await settle(fixture);
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('shows the value the form has, stays open, and takes the next change', async () => {
		const errors: string[] = [];
		const failed = (event: ErrorEvent): void => {
			event.preventDefault();
			event.stopImmediatePropagation();
			errors.push(event.message);
		};
		fixture = TestBed.createComponent(FailingHost);
		const { control, changes } = fixture.componentInstance;
		control.setValidators(({ value }) => {
			if (value === 'Apple') throw new Error('validator failed');
			return null;
		});
		await settle(fixture);
		window.addEventListener('error', failed, { capture: true });
		try {
			await userEvent.click(get('trigger'));
			await pick('Apple');
		} finally {
			window.removeEventListener('error', failed, { capture: true });
		}
		expect([...new Set(errors)]).toEqual([expect.stringContaining('validator failed')]);
		expect(input().value).toBe('Apple');
		expect(changes).toEqual([]);

		await pick('Banana');
		expect(input().value).toBe('Banana');
		expect(changes).toEqual(['Banana']);
		expect(control.value).toBe('Banana');
	});
});
