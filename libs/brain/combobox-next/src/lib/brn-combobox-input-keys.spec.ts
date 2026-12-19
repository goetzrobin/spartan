import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[defaultValue]="defaultValue()"
			[defaultOpen]="defaultOpen()"
			[defaultInputValue]="defaultInputValue()"
			[openOnInputClick]="openOnInputClick()"
			[filter]="filter()"
			[inputValue]="inputValue()"
			(inputValueChange)="inputChanged($event)"
			(valueChange)="values.push($event)"
		>
			<input brnComboboxInput data-testid="input" [style.width.px]="width()" [style.font-size.px]="fontSize()" />
			<button brnComboboxClear data-testid="clear">clear</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList data-testid="list">
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="'option-' + item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class InputHost {
	public readonly defaultValue = signal<string | null>(null);
	public readonly defaultOpen = signal(false);
	public readonly defaultInputValue = signal<string | undefined>(undefined);
	public readonly openOnInputClick = signal<boolean | undefined>(undefined);
	public readonly filter = signal<null | undefined>(undefined);
	public readonly inputValue = signal<string | undefined>(undefined);
	public readonly controlled = signal(false);
	public readonly width = signal<number | null>(null);
	public readonly fontSize = signal<number | null>(null);
	public readonly items = signal<readonly string[]>(['apple', 'banana']);
	public readonly values: unknown[] = [];

	public inputChanged(value: string): void {
		if (this.controlled()) this.inputValue.set(value);
	}
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [defaultValue]="['apple', 'banana']" (valueChange)="values.push($event)">
			<span>+2 selected</span>
			<input brnComboboxInput data-testid="input" />
		</div>
	`,
})
class MultipleWithoutChipsHost {
	public readonly values: unknown[] = [];
}

function listbox(): HTMLElement | null {
	return document.querySelector<HTMLElement>('[role="listbox"]');
}

function composeEmpty(element: HTMLInputElement): void {
	element.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
	element.value = '';
	element.dispatchEvent(
		new InputEvent('input', { bubbles: true, isComposing: true, inputType: 'deleteCompositionText' }),
	);
}

describe('BrnCombobox input interaction', () => {
	let fixture: ComponentFixture<InputHost>;

	async function create(setup: (host: InputHost) => void = () => undefined): Promise<InputHost> {
		fixture = TestBed.createComponent(InputHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	afterEach(() => {
		fixture.destroy();
	});

	it('clears selected value when input text is cleared (single selection) [cbx-108]', async () => {
		await create((host) => host.defaultValue.set('apple'));
		expect(input().value).toBe('apple');
		await userEvent.clear(input());
		expect(input().value).toBe('');
		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		for (const option of document.querySelectorAll('[role="option"]')) {
			expect(option.getAttribute('aria-selected')).not.toBe('true');
		}
	});

	it('should open popup on typing when enabled [cbx-109]', async () => {
		await create();
		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
	});

	it('should move focus to clear button when pressing Escape and popup is closed [cbx-112]', async () => {
		await create((host) => host.defaultValue.set('apple'));
		input().focus();
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(input().value).toBe('');
		});
		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.click(get('option-apple'));
		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(input().value).toBe('apple');
			expect(listbox()).toBeNull();
		});
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(input().value).toBe('');
		});
	});

	it('pressing Home moves caret to start [cbx-113]', async () => {
		await create();
		input().focus();
		await userEvent.type(input(), 'banana');
		expect(input().value).toBe('banana');
		await userEvent.keyboard('{Home}');
		expect(input().selectionStart).toBe(0);
		expect(input().selectionEnd).toBe(0);
	});

	it('pressing End moves caret to end [cbx-114]', async () => {
		await create();
		input().focus();
		await userEvent.type(input(), 'apple');
		expect(input().value).toBe('apple');
		await userEvent.keyboard('{End}');
		expect(input().selectionStart).toBe(input().value.length);
		expect(input().selectionEnd).toBe(input().value.length);
	});

	it('scrolls to the start and end when pressing Home/End on overflowing input [cbx-115]', async () => {
		await create((host) => {
			host.width.set(64);
			host.fontSize.set(20);
		});
		const field = input();
		field.focus();
		await userEvent.type(field, 'this is a very long combobox value');
		expect(field.scrollWidth).toBeGreaterThan(field.clientWidth);
		const expectedScroll = field.scrollWidth - field.clientWidth;
		expect(expectedScroll).toBeGreaterThan(0);
		field.scrollLeft = expectedScroll;
		field.setSelectionRange(field.value.length, field.value.length);
		await userEvent.keyboard('{Home}');
		expect(field.selectionStart).toBe(0);
		expect(field.selectionEnd).toBe(0);
		expect(field.scrollLeft).toBe(0);
		await userEvent.keyboard('{End}');
		expect(field.selectionStart).toBe(field.value.length);
		expect(field.selectionEnd).toBe(field.value.length);
		expect(Math.abs(field.scrollLeft - expectedScroll)).toBeLessThanOrEqual(2);
	});

	it('preserves caret position when controlled and inserting in the middle [cbx-116]', async () => {
		await create((host) => {
			host.controlled.set(true);
			host.inputValue.set('');
		});
		await userEvent.type(input(), 'abcd');
		await settle(fixture);
		expect(input().value).toBe('abcd');
		await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
		expect(input().selectionStart).toBe(2);
		expect(input().selectionEnd).toBe(2);
		await userEvent.keyboard('xxx');
		await settle(fixture);
		expect(input().value).toBe('abxxxcd');
		expect(input().selectionStart).toBe(5);
		expect(input().selectionEnd).toBe(5);
		await userEvent.keyboard('y');
		await settle(fixture);
		expect(input().value).toBe('abxxxycd');
		expect(input().selectionStart).toBe(6);
		expect(input().selectionEnd).toBe(6);
	});

	it('keeps the popup open after modified keyboard navigation [cbx-122]', async () => {
		await create((host) => {
			host.defaultOpen.set(true);
			host.items.set(['apple']);
		});
		input().focus();
		await userEvent.keyboard('{Control>}{ArrowDown}{/Control}');
		await settle(fixture);
		expect(listbox()).not.toBeNull();
	});

	it('ignores Space in an empty input without a highlighted item [cbx-124]', async () => {
		const host = await create((setup) => {
			setup.defaultOpen.set(true);
			setup.items.set(['apple']);
		});
		await userEvent.click(input());
		expect(get('option-apple').hasAttribute('data-highlighted')).toBe(false);
		await userEvent.keyboard(' ');
		await settle(fixture);
		expect(input().value).toBe('');
		expect(host.values).toEqual([]);
		expect(listbox()).not.toBeNull();
	});

	it('types Space into a non-empty input with a highlighted item [cbx-125]', async () => {
		const host = await create((setup) => {
			setup.defaultOpen.set(true);
			setup.items.set(['apple']);
		});
		await userEvent.click(input());
		await userEvent.keyboard('a{ArrowDown}');
		await until(fixture, () => {
			expect(get('option-apple').hasAttribute('data-highlighted')).toBe(true);
		});
		await userEvent.keyboard(' ');
		await settle(fixture);
		expect(input().value).toBe('a ');
		expect(host.values).toEqual([]);
	});

	it('does not select an item for an IME keydown without a highlight [cbx-126]', async () => {
		const host = await create((setup) => {
			setup.defaultOpen.set(true);
			setup.items.set(['apple']);
		});
		input().focus();
		input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, which: 229, bubbles: true }));
		await settle(fixture);
		expect(host.values).toEqual([]);
	});

	it('closes on an empty composition update when input clicks do not open the popup [cbx-131]', async () => {
		await create((host) => {
			host.defaultOpen.set(true);
			host.defaultInputValue.set('x');
			host.openOnInputClick.set(false);
			host.filter.set(null);
			host.items.set(['apple']);
		});
		expect(listbox()).not.toBeNull();
		composeEmpty(input());
		await until(fixture, () => {
			expect(listbox()).toBeNull();
		});
	});

	it('clears the highlight on an empty composition update while staying open [cbx-132]', async () => {
		await create((host) => {
			host.defaultOpen.set(true);
			host.defaultInputValue.set('x');
			host.filter.set(null);
			host.items.set(['apple']);
		});
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(input().hasAttribute('aria-activedescendant')).toBe(true);
		});
		composeEmpty(input());
		await settle(fixture);
		expect(listbox()).not.toBeNull();
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
	});

	it('toggles data-list-empty when the filtered list is empty [cbx-139]', async () => {
		await create();
		await userEvent.click(input());
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		expect(input().hasAttribute('data-list-empty')).toBe(false);
		await userEvent.type(input(), 'zzz');
		await settle(fixture);
		expect(input().hasAttribute('data-list-empty')).toBe(true);
		await userEvent.clear(input());
		await settle(fixture);
		expect(input().hasAttribute('data-list-empty')).toBe(false);
	});
});

describe('BrnCombobox multiple input without chips', () => {
	it('removes the last selected value when no chips are rendered [cbx-136]', async () => {
		const fixture = TestBed.createComponent(MultipleWithoutChipsHost);
		await settle(fixture);
		await userEvent.click(input());
		await userEvent.keyboard('{Backspace}');
		await settle(fixture);
		expect(fixture.componentInstance.values.length).toBe(1);
		expect(fixture.componentInstance.values[0]).toEqual(['apple']);
		fixture.destroy();
	});
});
