import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { HlmComboboxImports } from '../index';

@Component({
	imports: [HlmComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmCombobox multiple [defaultValue]="['Apple', 'Banana']" (valueChange)="changed($event)">
			<div hlmComboboxChips>
				@for (chip of chips(); track chip) {
					<div hlmComboboxChip [attr.data-testid]="'chip-' + chip">
						{{ chip }}
						<button hlmComboboxChipRemove [attr.data-testid]="'remove-' + chip" aria-label="Remove">x</button>
					</div>
				}
				<input hlmComboboxInput data-testid="input" aria-label="Fruits" />
			</div>
		</div>
	`,
})
class ChipsHost {
	public readonly chips = signal<readonly string[]>(['Apple', 'Banana']);
	public readonly values: unknown[] = [];

	public changed(value: unknown): void {
		this.values.push(value);
		if (Array.isArray(value)) this.chips.set(value.map(String));
	}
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

describe('HlmComboboxChip (next)', () => {
	let fixture: ComponentFixture<ChipsHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ChipsHost);
		await stable(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('removes the chip whose remove button is pressed', async () => {
		await userEvent.click(get('remove-Apple'));
		await stable(fixture);
		expect(fixture.componentInstance.values).toEqual([['Banana']]);
	});

	it('moves between chips and back to the input with the arrow keys', async () => {
		get('input').focus();
		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip-Banana'));
		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement).toBe(get('chip-Apple'));
		await userEvent.keyboard('{ArrowRight}{ArrowRight}');
		expect(document.activeElement).toBe(get('input'));
	});
});
