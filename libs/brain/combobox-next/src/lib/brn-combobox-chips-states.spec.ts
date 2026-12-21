import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BRN_COMBOBOX_CHIP_REMOVE_OUTSIDE_CHIP, BrnComboboxImports } from '../index';
import { get, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple>
			<div brnComboboxChips>
				<button brnComboboxChipRemove>×</button>
			</div>
		</div>
	`,
})
class RemoveOutsideChipHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			multiple
			[defaultValue]="initial()"
			[disabled]="disabled()"
			[readOnly]="readOnly()"
			(valueChange)="values.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxChips data-testid="chips">
				@for (chip of initial(); track chip) {
					<div brnComboboxChip [attr.data-testid]="'chip-' + chip">
						{{ chip }}
						<button brnComboboxChipRemove [attr.data-testid]="'remove-' + chip">×</button>
					</div>
				}
			</div>
		</div>
	`,
})
class ChipStatesHost {
	public readonly initial = signal<string[]>([]);
	public readonly disabled = signal(false);
	public readonly readOnly = signal(false);
	public readonly values: unknown[] = [];
}

describe('BrnComboboxChips, BrnComboboxChip and BrnComboboxChipRemove states', () => {
	let fixture: ComponentFixture<ChipStatesHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(values: string[], options: { disabled?: boolean; readOnly?: boolean } = {}) {
		fixture = TestBed.createComponent(ChipStatesHost);
		const host = fixture.componentInstance;
		host.initial.set(values);
		host.disabled.set(options.disabled ?? false);
		host.readOnly.set(options.readOnly ?? false);
		await settle(fixture);
	}

	it('should render disabled attribute when disabled [cbx-2]', async () => {
		await mount(['apple'], { disabled: true });
		expect(get('remove-apple').getAttribute('aria-disabled')).toBe('true');
	});

	it('should not remove chip when disabled [cbx-3]', async () => {
		await mount(['apple', 'banana'], { disabled: true });
		get('remove-apple').click();
		await settle(fixture);
		expect(fixture.componentInstance.values).toEqual([]);
		expect(get('chip-apple')).not.toBeNull();
	});

	it('should not remove chip when readOnly [cbx-4]', async () => {
		await mount(['apple', 'banana'], { readOnly: true });
		get('remove-apple').click();
		await settle(fixture);
		expect(fixture.componentInstance.values).toEqual([]);
		expect(get('chip-apple')).not.toBeNull();
	});

	it('should be focusable but not functional when readOnly [cbx-5]', async () => {
		await mount(['apple'], { readOnly: true });
		const remove = get('remove-apple');
		remove.focus();
		expect(document.activeElement).toBe(remove);
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(fixture.componentInstance.values).toEqual([]);
		expect(get('remove-apple')).not.toBeNull();
	});

	it('removes a chip with Space, while ArrowDown removes nothing and the chip handles it [cbx-13]', async () => {
		await mount(['apple', 'banana']);
		const remove = get('remove-apple');
		remove.focus();
		const arrow = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
		remove.dispatchEvent(arrow);
		await settle(fixture);
		expect(fixture.componentInstance.values).toEqual([]);
		expect(arrow.defaultPrevented).toBe(true);
		const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
		remove.dispatchEvent(space);
		expect(space.defaultPrevented).toBe(true);
		await until(fixture, () => {
			expect(fixture.componentInstance.values).toEqual([['banana']]);
		});
	});

	it('should handle keyboard activation [cbx-17]', async () => {
		await mount(['apple', 'banana']);
		get('remove-apple').focus();
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(fixture.componentInstance.values).toEqual([['banana']]);
		});
		await settle(fixture);
		expect(fixture.componentInstance.values).toHaveLength(1);
	});

	it('removes one chip only for a real Space press on the remove button', async () => {
		await mount(['apple', 'banana']);
		get('remove-apple').focus();
		await userEvent.keyboard(' ');
		await until(fixture, () => {
			expect(fixture.componentInstance.values).toEqual([['banana']]);
		});
		await settle(fixture);
		expect(fixture.componentInstance.values).toEqual([['banana']]);
	});

	it('should have proper tab index [cbx-18]', async () => {
		await mount(['apple']);
		expect(get('remove-apple').getAttribute('tabindex')).toBe('-1');
	});

	it('should render aria-disabled attribute when disabled [cbx-19]', async () => {
		await mount(['apple'], { disabled: true });
		expect(get('chip-apple').getAttribute('aria-disabled')).toBe('true');
	});

	it('does not set aria-readonly on the chip when readOnly [cbx-847]', async () => {
		await mount(['apple'], { readOnly: true });
		expect(get('chip-apple').hasAttribute('aria-readonly')).toBe(false);
		expect(get('input').getAttribute('aria-readonly')).toBe('true');
	});

	it('has data-readonly only while the combobox is readOnly [cbx-846]', async () => {
		await mount(['apple'], { readOnly: true });
		const chip = get('chip-apple');
		expect(chip.getAttribute('data-readonly')).toBe('');
		fixture.componentInstance.readOnly.set(false);
		await settle(fixture);
		expect(chip.hasAttribute('data-readonly')).toBe(false);
	});

	it('does not set role="toolbar" when there are no chips [cbx-40]', async () => {
		await mount([]);
		expect(get('chips').hasAttribute('role')).toBe(false);
	});

	it('sets role="toolbar" when there is at least one chip [cbx-41]', async () => {
		await mount(['apple']);
		expect(get('chips').getAttribute('role')).toBe('toolbar');
	});
});

describe('BrnComboboxChipRemove outside a chip', () => {
	it('throws a descriptive error when rendered outside <Combobox.Chip> [cbx-1]', async () => {
		expect(() => TestBed.createComponent(RemoveOutsideChipHost)).toThrow(BRN_COMBOBOX_CHIP_REMOVE_OUTSIDE_CHIP);
	});
});
