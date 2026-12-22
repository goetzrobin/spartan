import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

const NAMES: Record<string, string> = { US: 'United States', CA: 'Canada' };

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [name]="name()" [items]="items()" [defaultValue]="initial()">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item">{{ named() ? names[item] : item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class AutofillItemsHost {
	public readonly names = NAMES;
	public readonly name = signal('country');
	public readonly items = signal<string[]>(['US', 'CA']);
	public readonly initial = signal<string | null>(null);
	public readonly named = signal(false);
}

function hidden(name: string): HTMLInputElement {
	const element = document.querySelector<HTMLInputElement>(`input[name="${name}"]`);
	if (element === null) throw new Error(`no input named ${name}`);
	return element;
}

function autofill(element: HTMLInputElement, value: string, inputType = ''): void {
	element.value = value;
	element.dispatchEvent(new InputEvent('input', { bubbles: true, inputType }));
}

function option(label: string): HTMLElement | null {
	return (
		[...document.querySelectorAll<HTMLElement>('[role="option"]')].find(
			(element) => element.textContent.trim() === label,
		) ?? null
	);
}

describe('ComboboxRoot.test.tsx browser autofill with the items prop on the rewrite', () => {
	let fixture: ComponentFixture<AutofillItemsHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(setup: (host: AutofillItemsHost) => void): Promise<void> {
		fixture = TestBed.createComponent(AutofillItemsHost);
		setup(fixture.componentInstance);
		await settle(fixture);
	}

	it('does not open or filter the popup on browser autofill with insertReplacementText [cbx-392]', async () => {
		await mount((host) => {
			host.name.set('test');
			host.items.set(['a', 'b', 'c']);
			host.initial.set('b');
		});
		autofill(input(), 'B', 'insertReplacementText');
		await settle(fixture);
		expect(input().value).toBe('B');
		expect(shownOnPage(find('list'))).toBe(false);
		await userEvent.click(input());
		await until(fixture, () => {
			expect(shownOnPage(find('list'))).toBe(true);
		});
		for (const label of ['a', 'b', 'c']) expect(option(label)).not.toBeNull();
	});

	it('matches browser autofill against an item rendered label when using the items prop [cbx-398]', async () => {
		await mount((host) => host.named.set(true));
		autofill(hidden('country'), 'Canada');
		await settle(fixture);
		await userEvent.click(input());
		await until(fixture, () => {
			expect(option('Canada')?.getAttribute('aria-selected')).toBe('true');
		});
	});

	it('does not force-mount the list when autofill matches a serialized value with the items prop [cbx-399]', async () => {
		await mount(() => undefined);
		autofill(hidden('country'), 'CA');
		await settle(fixture);
		expect(document.querySelector('[role="listbox"]')).toBeNull();
		await userEvent.click(input());
		await until(fixture, () => {
			expect(option('CA')?.getAttribute('aria-selected')).toBe('true');
		});
	});
});
