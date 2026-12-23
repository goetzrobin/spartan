import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrnPopover } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnCombobox, BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox (touched)="touches = touches + 1">
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal aria-label="Fruits">
				<input brnComboboxInput data-testid="input" />
				<button type="button" data-testid="inside">inside</button>
				<div brnComboboxList>
					<div brnComboboxItem value="1">Option 1</div>
				</div>
			</div>
		</div>
		<button type="button" data-testid="after">after</button>
	`,
})
class PopupTouchedHost {
	public touches = 0;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox>
			<input brnComboboxInput data-testid="input" />
			@if (clear()) {
				<button brnComboboxClear data-testid="clear">Clear</button>
			}
		</div>
	`,
})
class ClearTriggerHost {
	public readonly clear = signal(true);
}

describe('BrnCombobox touched with the input inside the popup', () => {
	let fixture: ComponentFixture<unknown> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	it('reports touched once, when focus leaves the popup and not when it moves inside it', async () => {
		const created = TestBed.createComponent(PopupTouchedHost);
		fixture = created;
		await settle(created);
		await userEvent.click(get('trigger'));
		await until(created, () => {
			expect(find('input')).not.toBeNull();
			expect(document.activeElement).toBe(input());
		});
		get('inside').focus();
		await settle(created);
		input().focus();
		await settle(created);
		expect(created.componentInstance.touches).toBe(0);
		get('after').focus();
		await settle(created);
		expect(document.activeElement).toBe(get('after'));
		expect(created.componentInstance.touches).toBe(1);
	});
});

describe('BrnComboboxClear as a popover trigger cell', () => {
	let fixture: ComponentFixture<ClearTriggerHost> | null = null;

	afterEach(() => {
		fixture?.destroy();
		fixture = null;
	});

	it('leaves the popover without a sole trigger while a clear button is rendered', async () => {
		const created = TestBed.createComponent(ClearTriggerHost);
		fixture = created;
		await settle(created);
		const popover = created.debugElement.query(By.directive(BrnCombobox)).injector.get(BrnPopover);
		expect(popover.parts.soleTrigger()).toBeUndefined();
		created.componentInstance.clear.set(false);
		await settle(created);
		expect(popover.parts.soleTrigger()).toBeDefined();
	});
});
