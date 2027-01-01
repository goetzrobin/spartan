import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until, wait } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [value]="value()" (valueChange)="value.set($event)" defaultInputValue="Apple" data-testid="root">
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="button">Toggle</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<input data-testid="dropdown-search" />
				<div brnComboboxList data-testid="list">
					@for (option of options; track option) {
						<div brnComboboxItem [value]="option">{{ option }}</div>
					}
				</div>
			</div>
		</div>
		<button data-testid="outside">Outside</button>
	`,
})
class InputHost {
	public readonly value = signal<unknown>(null);
	public readonly options = ['Apple', 'Banana', 'Cherry'];
}

function listbox(): HTMLElement | null {
	return document.querySelector<HTMLElement>('[role="listbox"]');
}

describe('BrnCombobox, ported from the ng-primitives combobox composition suite › NgpComboboxInput and NgpComboboxButton', () => {
	let fixture: ComponentFixture<InputHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(): Promise<InputHost> {
		fixture = TestBed.createComponent(InputHost);
		await settle(fixture);
		return fixture.componentInstance;
	}

	it('keeps the root and the button out of the tab order when an input is present [ngcbx-67]', async () => {
		await mount();
		const button = get('button');
		expect(get('root').tabIndex).toBe(-1);
		expect(get('root').hasAttribute('tabindex')).toBe(false);
		expect(button.getAttribute('tabindex')).toBe('-1');
		expect(button.getAttribute('type')).toBe('button');
		expect(button.getAttribute('aria-haspopup')).toBe('listbox');
	});

	it('focuses the input after the button toggles the dropdown [ngcbx-68]', async () => {
		await mount();
		const button = get('button');
		await userEvent.click(button);
		await until(fixture, () => {
			expect(button.getAttribute('aria-expanded')).toBe('true');
		});
		expect(button.getAttribute('aria-controls')).toBe(get('list').id);
		expect(document.activeElement).toBe(input());
	});

	it('opens the dropdown on Backspace when the input has text [ngcbx-70]', async () => {
		await mount();
		input().focus();
		await userEvent.keyboard('{End}{Backspace}');
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('true');
		});
		expect(input().value).toBe('Appl');
	});

	it('stays open when focus moves from the input into the dropdown [ngcbx-72]', async () => {
		await mount();
		await userEvent.click(get('button'));
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('true');
		});
		await userEvent.click(get('dropdown-search'));
		await wait(50);
		await settle(fixture);
		expect(document.activeElement).toBe(get('dropdown-search'));
		expect(input().getAttribute('aria-expanded')).toBe('true');
		expect(listbox()).not.toBeNull();
	});
});
