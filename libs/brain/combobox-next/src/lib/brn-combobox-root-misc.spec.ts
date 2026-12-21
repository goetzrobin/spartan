import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple disabled [defaultValue]="['a', 'b']">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxChips>
				@for (chip of ['a', 'b']; track chip) {
					<div brnComboboxChip [attr.data-testid]="'chip-' + chip">
						<button brnComboboxChipRemove [attr.data-testid]="'remove-' + chip"></button>
					</div>
				}
			</div>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					<div brnComboboxItem value="a">a</div>
					<div brnComboboxItem value="b">b</div>
					<div brnComboboxItem value="c">c</div>
				</div>
			</div>
		</div>
	`,
})
class DisabledChipsHost {}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div (keydown)="outer($event)">
			<div brnCombobox defaultOpen [items]="[]">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
					<div brnComboboxList></div>
				</div>
			</div>
		</div>
	`,
})
class EmptyEscapeHost {
	public readonly escapes: KeyboardEvent[] = [];

	public outer(event: KeyboardEvent): void {
		if (event.key === 'Escape') this.escapes.push(event);
	}
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [items]="items">
			<input brnComboboxInput data-testid="input" />
		</div>
	`,
})
class MultipleInitialHost {
	public readonly items = [
		{ value: 'a', label: 'A' },
		{ value: 'b', label: 'B' },
	];
}

describe('ComboboxRoot.test.tsx root cases on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	it('should handle disabled state with chips [cbx-369]', async () => {
		fixture = TestBed.createComponent(DisabledChipsHost);
		await settle(fixture);
		expect(get('chip-a').getAttribute('aria-disabled')).toBe('true');
		expect(get('remove-a').getAttribute('aria-disabled')).toBe('true');
		await userEvent.click(get('remove-a'), { force: true });
		await settle(fixture);
		expect(find('chip-a')).not.toBeNull();
	});

	it('bubbles Escape key when list is empty and popup hidden with CSS [cbx-378]', async () => {
		const created = TestBed.createComponent(EmptyEscapeHost);
		fixture = created;
		await settle(fixture);
		const positioner = get('popup').parentElement;
		if (positioner !== null) positioner.style.display = 'none';
		await userEvent.click(input());
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(created.componentInstance.escapes.length).toBe(1);
	});

	it('multiple mode initial input remains empty [cbx-435]', async () => {
		fixture = TestBed.createComponent(MultipleInitialHost);
		await settle(fixture);
		expect(input().value).toBe('');
	});
});
