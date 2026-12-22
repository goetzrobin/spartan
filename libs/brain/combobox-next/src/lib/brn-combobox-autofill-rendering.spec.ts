import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnComboboxImports } from '../index';
import { settle, until } from './brn-combobox-testing.test';

const LABELS: Readonly<Record<string, string>> = { a: 'b', b: 'Bob' };

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			name="person"
			[keepMounted]="keepMounted()"
			[itemToStringLabel]="label"
			(valueChange)="picked.set($event)"
		>
			<input brnComboboxInput />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (person of people(); track person) {
						<div brnComboboxItem [value]="person">{{ person }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class RenderingHost {
	public readonly people = signal<readonly string[]>(['a', 'b']);
	public readonly keepMounted = signal(false);
	public readonly picked = signal<unknown>(null);
	public readonly label = (person: string): string => LABELS[person] ?? person;
}

describe('BrnCombobox autofill while its list renders', () => {
	let fixture: ComponentFixture<RenderingHost>;

	afterEach(() => {
		fixture.destroy();
	});

	function autofill(text: string): void {
		const hidden = document.querySelector<HTMLInputElement>('input[name="person"]');
		if (hidden === null) throw new Error('no hidden input');
		hidden.value = text;
		hidden.dispatchEvent(new InputEvent('input', { bubbles: true }));
	}

	const CASES = [
		{ text: 'b', value: 'b', why: 'a later value beats an earlier label' },
		{ text: 'Bob', value: 'b', why: 'a label counts once every item has rendered' },
	];

	it.each(CASES)('picks $value for "$text" when the list mounts for it: $why', async ({ text, value }) => {
		fixture = TestBed.createComponent(RenderingHost);
		await settle(fixture);
		expect(document.querySelector('[role="option"]')).toBeNull();
		autofill(text);
		await until(fixture, () => {
			expect(fixture.componentInstance.picked()).toBe(value);
		});
	});

	it.each(CASES)('picks $value for "$text" when the items load into a rendered list: $why', async ({ text, value }) => {
		fixture = TestBed.createComponent(RenderingHost);
		fixture.componentInstance.keepMounted.set(true);
		fixture.componentInstance.people.set([]);
		await settle(fixture);
		expect(document.querySelector('[role="listbox"]')).not.toBeNull();
		autofill(text);
		await settle(fixture);
		expect(fixture.componentInstance.picked()).toBeNull();
		fixture.componentInstance.people.set(['a', 'b']);
		await until(fixture, () => {
			expect(fixture.componentInstance.picked()).toBe(value);
		});
	});
});
