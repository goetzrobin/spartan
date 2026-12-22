import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [formControl]="control" (valueChange)="changes.push($event)">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value placeholder="Pick" /></button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="Apple" data-testid="Apple">Apple</div>
				<div brnSelectItem value="Banana" data-testid="Banana">Banana</div>
			</div>
		</div>
	`,
})
class FailingHost {
	public readonly control = new FormControl<string | null>(null);
	public readonly changes: unknown[] = [];
}

describe('BrnSelect when its form throws', () => {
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
		expect(get('trigger').textContent?.trim()).toBe('Apple');
		expect(changes).toEqual([]);

		await pick('Banana');
		expect(get('trigger').textContent?.trim()).toBe('Banana');
		expect(changes).toEqual(['Banana']);
		expect(control.value).toBe('Banana');
	});
});
