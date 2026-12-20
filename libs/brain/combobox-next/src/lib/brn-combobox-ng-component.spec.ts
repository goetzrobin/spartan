import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, settle, shownOnPage, until, visibleOptions } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [disabled]="disabled()">
			<input brnComboboxInput placeholder="Pick a fruit" />
			<button brnComboboxTrigger data-testid="combobox-button">Toggle</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxEmpty data-testid="empty-message">No fruit</div>
				<div brnComboboxList>
					@for (option of options; track option) {
						<div brnComboboxItem [value]="option">{{ option }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class FruitHost {
	public readonly options = ['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry'];
	public readonly disabled = signal(false);
}

function combobox(): HTMLInputElement {
	const element = document.querySelector('[role="combobox"]');
	if (!(element instanceof HTMLInputElement)) throw new Error('no input with role combobox');
	return element;
}

function listbox(): HTMLElement | null {
	return document.querySelector<HTMLElement>('[role="listbox"]');
}

function names(): readonly string[] {
	return visibleOptions().map((option) => option.textContent?.trim() ?? '');
}

function option(name: string): HTMLElement {
	const found = visibleOptions().find((element) => element.textContent?.trim() === name);
	if (found === undefined) throw new Error(`no visible option "${name}"`);
	return found;
}

describe('BrnCombobox, ported from the ng-primitives combobox component suite', () => {
	let fixture: ComponentFixture<FruitHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(disabled = false): Promise<void> {
		fixture = TestBed.createComponent(FruitHost);
		fixture.componentInstance.disabled.set(disabled);
		await settle(fixture);
	}

	it('renders the input with role combobox [ngcbx-47]', async () => {
		await mount();
		expect(document.querySelectorAll('[role="combobox"]')).toHaveLength(1);
		expect(combobox().tagName).toBe('INPUT');
	});

	it('opens the dropdown when the toggle button is clicked [ngcbx-48]', async () => {
		await mount();
		await userEvent.click(get('combobox-button'));
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		expect(names()).toContain('Apple');
		expect(names()).toContain('Elderberry');
	});

	it('selects an option on click and closes the dropdown [ngcbx-49]', async () => {
		await mount();
		await userEvent.click(get('combobox-button'));
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
		await userEvent.click(option('Cherry'));
		await until(fixture, () => {
			expect(combobox().value).toBe('Cherry');
		});
		await until(fixture, () => {
			expect(shownOnPage(listbox())).toBe(false);
		});
	});

	it('filters the visible options as the user types [ngcbx-50]', async () => {
		await mount();
		await userEvent.type(combobox(), 'an');
		await settle(fixture);
		expect(names()).toContain('Banana');
		expect(names()).not.toContain('Apple');
		expect(names()).not.toContain('Cherry');
	});

	it('shows the empty message when no options match the filter [ngcbx-51]', async () => {
		await mount();
		await userEvent.type(combobox(), 'zzz');
		await settle(fixture);
		expect(find('empty-message')?.hidden).toBe(false);
	});

	it('supports keyboard selection with arrow keys and Enter [ngcbx-52]', async () => {
		await mount();
		combobox().focus();
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
		await until(fixture, () => {
			expect(combobox().value).toBe('Banana');
		});
	});

	it('does not open the dropdown when disabled [ngcbx-53]', async () => {
		await mount(true);
		expect(combobox().disabled).toBe(true);
		get('combobox-button').click();
		await settle(fixture);
		expect(listbox()).toBeNull();
	});

	it('renders the placeholder on the input [ngcbx-54]', async () => {
		await mount();
		expect(combobox().getAttribute('placeholder')).toBe('Pick a fruit');
	});
});
