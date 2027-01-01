import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { HlmComboboxImports } from '../index';

@Component({
	imports: [HlmComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmCombobox multiple [value]="value()" (valueChange)="value.set($event)">
			<input hlmComboboxInput aria-label="Fruits" />
			<button hlmComboboxTrigger data-testid="trigger" aria-label="Open">v</button>
			<div hlmComboboxContent *hlmComboboxPortal>
				<div hlmComboboxList>
					<div hlmComboboxSelectAll data-testid="all">
						Select all
						<span hlmComboboxSelectAllIndicator data-testid="mark">x</span>
					</div>
					<div hlmComboboxItem value="Apple">Apple</div>
					<div hlmComboboxItem value="Banana">Banana</div>
				</div>
			</div>
		</div>
	`,
})
class SelectAllHost {
	public readonly value = signal<unknown>([]);
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function stable(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
	}
}

describe('HlmComboboxSelectAll (next)', () => {
	let fixture: ComponentFixture<SelectAllHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SelectAllHost);
		await stable(fixture);
		await userEvent.click(get('trigger'));
		await stable(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('styles the row as an item and its mark as an item indicator', () => {
		expect(get('all').getAttribute('data-slot')).toBe('combobox-select-all');
		expect(get('all').classList).toContain('spartan-combobox-item');
		expect(get('mark').getAttribute('data-slot')).toBe('combobox-select-all-indicator');
		expect(get('mark').classList).toContain('spartan-combobox-item-indicator');
	});

	it('selects every item on a press and clears them on the next', async () => {
		await userEvent.click(get('all'));
		await stable(fixture);
		expect(fixture.componentInstance.value()).toEqual(['Apple', 'Banana']);
		expect(get('all').getAttribute('aria-selected')).toBe('true');
		await userEvent.click(get('all'));
		await stable(fixture);
		expect(fixture.componentInstance.value()).toEqual([]);
	});
});
