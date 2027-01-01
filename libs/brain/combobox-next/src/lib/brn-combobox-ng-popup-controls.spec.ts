import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [filter]="null" [value]="value()" (valueChange)="value.set($event)">
			<button brnComboboxTrigger data-testid="trigger">Fruit</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="dropdown">
				<input brnComboboxInput aria-label="Filter" data-testid="input" (keydown.enter)="onEnter($event)" />
				<input aria-label="Amount" type="number" value="5" data-testid="Amount" />
				<input aria-label="Padded role filter" role=" textbox " data-testid="Padded role filter" />
				<input aria-label="Fallback role filter" role="searchbox extra" data-testid="Fallback role filter" />
				<input aria-label="Volume" type="range" min="0" max="100" value="0" data-testid="Volume" />
				<textarea aria-label="Note" data-testid="Note"></textarea>
				<select aria-label="Sort" data-testid="Sort">
					<option>Name</option>
					<option>Date</option>
				</select>
				<div aria-label="Comment" role="textbox" contenteditable="true" data-testid="Comment">
					<b data-testid="bold">bold</b>
				</div>
				<div data-testid="shadow-field" style="display: inline-block"></div>
				<div aria-label="Zoom" aria-valuenow="1" role="slider" tabindex="0" data-testid="Zoom">
					<span data-testid="thumb">Thumb</span>
				</div>
				<a href="#help" data-testid="help" (click)="$event.preventDefault()">Help</a>
				<video aria-label="Clip" controls data-testid="video"></video>
				<div brnComboboxList data-testid="list">
					@for (fruit of fruits; track fruit) {
						<div brnComboboxItem [value]="fruit" [attr.data-testid]="fruit">{{ fruit }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class NgPopupControlsHost {
	public readonly fruits = ['Apple', 'Banana', 'Cherry'];
	public readonly value = signal<unknown>(undefined);
	public readonly preventEnter = signal(false);

	protected onEnter(event: Event): void {
		if (this.preventEnter()) event.preventDefault();
	}
}

function highlighted(id: string): boolean {
	return get(id).hasAttribute('data-highlighted');
}

function shadowInput(): HTMLInputElement {
	const field = get('shadow-field').shadowRoot?.querySelector('input') ?? null;
	if (field === null) throw new Error('the shadow field has no input');
	return field;
}

describe('BrnCombobox, ported from ng-primitives combobox-list.test.ts: controls in a dropdown rendered inside a combobox without an input', () => {
	let fixture: ComponentFixture<NgPopupControlsHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function openControls(): Promise<NgPopupControlsHost> {
		fixture = TestBed.createComponent(NgPopupControlsHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(shownOnPage(find('dropdown'))).toBe(true);
			expect(document.activeElement).toBe(input());
		});
		get('shadow-field').attachShadow({ mode: 'open' }).innerHTML = '<input aria-label="Shadow filter" />';
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(highlighted('Apple')).toBe(true);
		});
		return fixture.componentInstance;
	}

	async function real(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	it('should navigate and select options inside the list from a text field [ngcbx-27]', async () => {
		const host = await openControls();
		await real('{ArrowDown}');
		expect(highlighted('Banana')).toBe(true);
		await real('{Enter}');
		await until(fixture, () => {
			expect(host.value()).toBe('Banana');
		});
	});

	it('should move the active option back on ArrowUp from a text field [ngcbx-28]', async () => {
		await openControls();
		await real('{ArrowDown}');
		expect(highlighted('Banana')).toBe(true);
		await real('{ArrowUp}');
		expect(highlighted('Apple')).toBe(true);
		expect(highlighted('Banana')).toBe(false);
	});

	it('should close the dropdown on Escape from a text field [ngcbx-29]', async () => {
		await openControls();
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(shownOnPage(find('dropdown'))).toBe(false);
		});
	});

	it.each<[string, KeyboardEventInit]>([
		['Alt+ArrowDown', { key: 'ArrowDown', altKey: true }],
		['Shift+ArrowDown', { key: 'ArrowDown', shiftKey: true }],
		['Shift+Enter', { key: 'Enter', shiftKey: true }],
		['Control+Enter', { key: 'Enter', ctrlKey: true }],
		['Meta+Enter', { key: 'Enter', metaKey: true }],
		['Enter that commits a composition', { key: 'Enter', isComposing: true }],
		['Enter with the key code of a composition', { key: 'Enter', keyCode: 229 }],
	])('should leave %s to a text field [ngcbx-30]', async (_, init) => {
		const host = await openControls();
		const keydown = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
		input().dispatchEvent(keydown);
		await settle(fixture);
		expect(keydown.defaultPrevented).toBe(false);
		expect(highlighted('Apple')).toBe(true);
		expect(highlighted('Banana')).toBe(false);
		expect(host.value()).toBeUndefined();
	});

	it('should select the active option on Enter from a text field that prevents it [ngcbx-31]', async () => {
		const host = await openControls();
		host.preventEnter.set(true);
		await settle(fixture);
		await real('{Enter}');
		await until(fixture, () => {
			expect(host.value()).toBe('Apple');
		});
	});

	it.each([
		[' textbox ', 'Padded role filter'],
		['searchbox extra', 'Fallback role filter'],
	])(
		'should move the active option on ArrowDown from a text field with the role "%s" [ngcbx-32]',
		async (role, name) => {
			const host = await openControls();
			const field = input(name);
			expect(field.getAttribute('role')).toBe(role);
			field.focus();
			await real('{ArrowDown}');
			expect(highlighted('Apple')).toBe(true);
			expect(highlighted('Banana')).toBe(false);
			await real('{Enter}');
			expect(host.value()).toBeUndefined();
			expect(shownOnPage(find('dropdown'))).toBe(true);
		},
	);

	it('should step a spin button on ArrowDown and not move the active option [ngcbx-33]', async () => {
		await openControls();
		const amount = input('Amount');
		amount.focus();
		await real('{ArrowDown}');
		expect(amount.value).toBe('4');
		expect(highlighted('Apple')).toBe(true);
		expect(highlighted('Banana')).toBe(false);
	});

	it('should leave Enter to a spin button and not select the active option [ngcbx-34]', async () => {
		const host = await openControls();
		input('Amount').focus();
		await real('{Enter}');
		expect(host.value()).toBeUndefined();
		expect(highlighted('Apple')).toBe(true);
		expect(shownOnPage(find('dropdown'))).toBe(true);
	});

	it('should type a space into a text field and stay open [ngcbx-35]', async () => {
		await openControls();
		await userEvent.click(input());
		await real('red apple');
		expect(input().value).toBe('red apple');
		expect(shownOnPage(find('dropdown'))).toBe(true);
	});

	it('should leave Home and End to the caret of a text field [ngcbx-36]', async () => {
		const host = await openControls();
		await userEvent.click(input());
		await real('abc{Home}x{End}y');
		expect(input().value).toBe('xabcy');
		expect(host.value()).toBeUndefined();
		expect(shownOnPage(find('Apple'))).toBe(true);
	});

	it.each([
		['a number field', 'Amount', 'ArrowDown'],
		['a range slider', 'Volume', 'ArrowDown'],
		['a textarea', 'Note', 'ArrowDown'],
		['a textarea', 'Note', 'Enter'],
		['a select', 'Sort', 'ArrowDown'],
		['editable content', 'Comment', 'Enter'],
	])('should leave the keys of %s alone (%s, %s) [ngcbx-37]', async (_, label, key) => {
		const host = await openControls();
		const control = get(label);
		control.focus();
		expect(document.activeElement).toBe(control);
		const keydown = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
		control.dispatchEvent(keydown);
		await settle(fixture);
		expect(keydown.defaultPrevented).toBe(false);
		expect(highlighted('Apple')).toBe(true);
		expect(host.value()).toBeUndefined();
	});

	it('should leave the keys of a field inside a web component alone [ngcbx-38]', async () => {
		const host = await openControls();
		const field = shadowInput();
		field.focus();
		const keydown = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, composed: true });
		field.dispatchEvent(keydown);
		await settle(fixture);
		expect(keydown.defaultPrevented).toBe(false);
		expect(highlighted('Apple')).toBe(true);
		expect(host.value()).toBeUndefined();
	});

	it('should let a pressed field inside a web component take focus [ngcbx-39]', async () => {
		await openControls();
		await userEvent.click(get('shadow-field'));
		expect(get('shadow-field').shadowRoot?.activeElement).toBe(shadowInput());
		expect(shownOnPage(find('dropdown'))).toBe(true);
	});

	it('should let a pressed select take focus [ngcbx-40]', async () => {
		await openControls();
		await userEvent.click(get('Sort'));
		expect(document.activeElement).toBe(get('Sort'));
	});

	it('should let editable content take focus when a child of it is pressed [ngcbx-41]', async () => {
		await openControls();
		await userEvent.click(get('bold'));
		expect(document.activeElement).toBe(get('Comment'));
	});

	it('should let a custom widget take focus when a child of it is pressed [ngcbx-42]', async () => {
		await openControls();
		await userEvent.click(get('thumb'));
		expect(document.activeElement).toBe(get('Zoom'));
	});

	it('should let a pressed link take focus [ngcbx-43]', async () => {
		await openControls();
		await userEvent.click(get('help'));
		expect(document.activeElement).toBe(get('help'));
	});

	it('should let a pressed video with controls take focus [ngcbx-44]', async () => {
		await openControls();
		await userEvent.click(get('video'));
		expect(document.activeElement).toBe(get('video'));
	});

	it('should move a range slider on a press [ngcbx-45]', async () => {
		await openControls();
		await userEvent.click(get('Volume'));
		expect(input('Volume').valueAsNumber).toBeGreaterThan(0);
		expect(shownOnPage(find('dropdown'))).toBe(true);
	});
});
