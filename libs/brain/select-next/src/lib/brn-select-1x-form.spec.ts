import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [formControl]="fruit">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value placeholder="Select a fruit" /></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectItem value="apple">Apple</div>
				<div brnSelectItem value="banana">Banana</div>
				<div brnSelectItem value="blueberry">Blueberry</div>
			</div>
		</div>
	`,
})
class ValidationHost {
	public readonly fruit = new FormControl<string | null>(null, Validators.required);
}

type Fixture = ComponentFixture<ValidationHost>;

interface Marks {
	readonly touched: string | null;
	readonly dirty: string | null;
	readonly ariaInvalid: string | null;
	readonly spartanInvalid: string | null;
}

function marks(): Marks {
	const trigger = get('trigger');
	return {
		touched: trigger.getAttribute('data-touched'),
		dirty: trigger.getAttribute('data-dirty'),
		ariaInvalid: trigger.getAttribute('aria-invalid'),
		spartanInvalid: trigger.getAttribute('data-matches-spartan-invalid'),
	};
}

const PRISTINE: Marks = { touched: null, dirty: null, ariaInvalid: null, spartanInvalid: null };

async function open(fixture: Fixture): Promise<void> {
	await userEvent.click(get('trigger'));
	await until(fixture, () => {
		expect(get('popup').checkVisibility()).toBe(true);
	});
}

async function pick(fixture: Fixture, index: number): Promise<void> {
	await open(fixture);
	const items = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
	const item = index < 0 ? items[items.length + index] : items[index];
	if (item === undefined) throw new Error(`no option at ${index}`);
	await userEvent.click(item);
	await until(fixture, () => {
		expect(get('popup').checkVisibility()).toBe(false);
	});
}

describe('1.x select.spec.ts form validation on the rewrite', () => {
	it('should have form validation classes and reflect control status [old-sel-41]', async () => {
		const fixture = TestBed.createComponent(ValidationHost);
		await settle(fixture);
		expect(marks()).toEqual(PRISTINE);

		await open(fixture);
		expect(marks()).toEqual(PRISTINE);
		await userEvent.click(document.body, { position: { x: 5, y: 500 }, force: true });

		await until(fixture, () => {
			expect(marks()).toEqual({ touched: '', dirty: null, ariaInvalid: 'true', spartanInvalid: 'true' });
		});

		await pick(fixture, 0);
		await pick(fixture, -1);
		await until(fixture, () => {
			expect(marks()).toEqual({ touched: '', dirty: '', ariaInvalid: null, spartanInvalid: null });
		});

		await pick(fixture, 0);
		await until(fixture, () => {
			expect(marks()).toEqual({ touched: '', dirty: '', ariaInvalid: null, spartanInvalid: null });
		});
	});
});
