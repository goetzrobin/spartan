import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { BrnAutocompleteImports } from '../index';
import { find, get, listbox, settle, until, wait } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [keepMounted]="keepMounted()">
			<button brnAutocompleteTrigger data-testid="trigger">Open</button>
			<div brnAutocompletePopup *brnAutocompletePortal aria-label="Fruits">
				<input brnAutocompleteInput data-testid="input" />
				<div brnAutocompleteList><div brnAutocompleteItem value="One">One</div></div>
			</div>
		</div>
	`,
})
class InPopupHost {
	public readonly keepMounted = signal(false);
}

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete>
			<input brnAutocompleteInput data-testid="input" />
			<button brnAutocompleteTrigger data-testid="trigger">Open</button>
			<div brnAutocompletePopup *brnAutocompletePortal>
				<div brnAutocompleteList><div brnAutocompleteItem value="One">One</div></div>
			</div>
		</div>
	`,
})
class OutsideHost {}

type Pointer = 'mouse' | 'pen' | 'touch';

const AFTER_ANY_FOCUS_MS = 100;

describe('a tap on the trigger, ComboboxTrigger.tsx onMouseDown', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function pressed(pointerType: Pointer): Promise<Event> {
		const trigger = get('trigger');
		const init = { bubbles: true, cancelable: true, composed: true, button: 0 };
		const down = new MouseEvent('mousedown', { ...init, detail: 1 });
		trigger.dispatchEvent(new PointerEvent('pointerdown', { ...init, pointerType }));
		trigger.dispatchEvent(down);
		trigger.dispatchEvent(new PointerEvent('pointerup', { ...init, pointerType }));
		trigger.dispatchEvent(new MouseEvent('mouseup', init));
		trigger.dispatchEvent(new PointerEvent('click', { ...init, detail: 1, pointerType }));
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await wait(AFTER_ANY_FOCUS_MS);
		await settle(fixture);
		return down;
	}

	async function inPopup(keepMounted: boolean): Promise<void> {
		const created = TestBed.createComponent(InPopupHost);
		fixture = created;
		created.componentInstance.keepMounted.set(keepMounted);
		await settle(created);
		expect(find('input') !== null).toBe(keepMounted);
	}

	async function outside(): Promise<void> {
		fixture = TestBed.createComponent(OutsideHost);
		await settle(fixture);
	}

	describe.each([false, true])('with the input inside the popup, keepMounted=%s', (keepMounted) => {
		it('focuses the popup and not the input, so that no keyboard comes up', async () => {
			await inPopup(keepMounted);
			await pressed('touch');
			expect(document.activeElement).toBe(document.querySelector('[role="dialog"]'));
		});

		it.each(['mouse', 'pen'] as const)('focuses the input for a press with the %s', async (pointerType) => {
			await inPopup(keepMounted);
			await pressed(pointerType);
			expect(document.activeElement).toBe(get('input'));
		});
	});

	it('opens and does not focus an input beside it', async () => {
		await outside();
		const down = await pressed('touch');
		expect(document.activeElement).not.toBe(get('input'));
		expect(down.defaultPrevented).toBe(false);
	});

	it('focuses an input beside it for a press with the mouse, and keeps the focus there', async () => {
		await outside();
		const down = await pressed('mouse');
		expect(document.activeElement).toBe(get('input'));
		expect(down.defaultPrevented).toBe(true);
	});
});
