import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnAutocompleteImports } from '../index';
import { find, get, listbox, settle, until, wait } from './brn-autocomplete-testing.test';

@Component({
	imports: [BrnAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAutocomplete [keepMounted]="keepMounted()" (touched)="touched = touched + 1">
			<button brnAutocompleteTrigger data-testid="trigger">Open</button>
			<div brnAutocompletePopup *brnAutocompletePortal aria-label="Fruits">
				<input brnAutocompleteInput data-testid="input" />
				<div brnAutocompleteList><div brnAutocompleteItem value="One" data-testid="item">One</div></div>
			</div>
		</div>
	`,
})
class InPopupHost {
	public readonly keepMounted = signal(false);
	public touched = 0;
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

	async function press(pointerType: Pointer, detail = 1): Promise<Event> {
		const trigger = get('trigger');
		const init = { bubbles: true, cancelable: true, composed: true, button: 0 };
		const down = new MouseEvent('mousedown', { ...init, detail: 1 });
		trigger.dispatchEvent(new PointerEvent('pointerdown', { ...init, pointerType }));
		if (trigger.dispatchEvent(down)) trigger.focus();
		trigger.dispatchEvent(new PointerEvent('pointerup', { ...init, pointerType }));
		trigger.dispatchEvent(new MouseEvent('mouseup', init));
		trigger.dispatchEvent(new PointerEvent('click', { ...init, detail, pointerType }));
		await settle(fixture);
		return down;
	}

	async function pressed(pointerType: Pointer, detail = 1): Promise<Event> {
		const down = await press(pointerType, detail);
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await wait(AFTER_ANY_FOCUS_MS);
		await settle(fixture);
		return down;
	}

	function popup(): HTMLElement {
		const element = document.querySelector<HTMLElement>('[role="dialog"]');
		if (element === null) throw new Error('no popup');
		return element;
	}

	async function closed(): Promise<void> {
		await until(fixture, () => {
			expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
			expect(document.activeElement).toBe(get('trigger'));
		});
		await wait(AFTER_ANY_FOCUS_MS);
		await settle(fixture);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
	}

	async function inPopup(keepMounted: boolean): Promise<InPopupHost> {
		const created = TestBed.createComponent(InPopupHost);
		fixture = created;
		created.componentInstance.keepMounted.set(keepMounted);
		await settle(created);
		expect(find('input') !== null).toBe(keepMounted);
		return created.componentInstance;
	}

	async function outside(): Promise<void> {
		fixture = TestBed.createComponent(OutsideHost);
		await settle(fixture);
	}

	describe.each([false, true])('with the input inside the popup, keepMounted=%s', (keepMounted) => {
		it('focuses the popup and not the input, so that no keyboard comes up', async () => {
			await inPopup(keepMounted);
			await pressed('touch');
			expect(document.activeElement).toBe(popup());
		});

		it.each(['mouse', 'pen'] as const)('focuses the input for a press with the %s', async (pointerType) => {
			await inPopup(keepMounted);
			await pressed(pointerType);
			expect(document.activeElement).toBe(get('input'));
		});

		it('focuses the input for a click of a screen reader after an earlier touch', async () => {
			await inPopup(keepMounted);
			await pressed('touch', 0);
			expect(document.activeElement).toBe(get('input'));
		});

		it('closes on a second tap and returns the focus to the trigger', async () => {
			await inPopup(keepMounted);
			await pressed('touch');
			await press('touch');
			await closed();
		});

		it('returns the focus to the trigger after Escape', async () => {
			await inPopup(keepMounted);
			await pressed('touch');
			await userEvent.keyboard('{Escape}');
			await closed();
		});

		it('does not mark the control as touched when the focus moves into the popup', async () => {
			const host = await inPopup(keepMounted);
			await pressed('touch');
			expect(host.touched).toBe(0);
			await userEvent.keyboard('{Escape}');
			await closed();
			await pressed('touch');
			expect(document.activeElement).toBe(popup());
			expect(host.touched).toBe(0);
		});

		it('hands the focus of the popup or the list on to the input, but not after a tap', async () => {
			await inPopup(keepMounted);
			await pressed('mouse');
			popup().focus();
			await settle(fixture);
			expect(document.activeElement).toBe(get('input'));
			get('item').focus();
			await settle(fixture);
			expect(document.activeElement).toBe(get('input'));
			await userEvent.keyboard('{Escape}');
			await closed();
			await pressed('touch');
			popup().focus();
			await settle(fixture);
			expect(document.activeElement).toBe(popup());
			get('item').focus();
			await settle(fixture);
			expect(document.activeElement).toBe(get('item'));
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
