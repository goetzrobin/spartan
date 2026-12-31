import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

interface Fruit {
	readonly id: number;
	readonly label: string;
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[multiple]="multiple()"
			[value]="value()"
			[isItemEqualToValue]="byId"
			[itemToStringLabel]="labelOf"
			(valueChange)="value.set($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="button">Toggle</button>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (option of options; track option.id) {
						<div brnComboboxItem [value]="option" [disabled]="disabledId() === option.id">{{ option.label }}</div>
					}
				</div>
			</div>
		</div>
		<button data-testid="outside">Outside</button>
	`,
})
class ComposedHost {
	public readonly options: readonly Fruit[] = [
		{ id: 1, label: 'One' },
		{ id: 2, label: 'Two' },
		{ id: 3, label: 'Three' },
	];
	public readonly multiple = signal(false);
	public readonly value = signal<unknown>(undefined);
	public readonly disabledId = signal<number | null>(null);
	public readonly byId = (item: Fruit, value: Fruit) => item.id === value.id;
	public readonly labelOf = (item: Fruit) => item.label;
}

function option(name: string): HTMLElement {
	const found = visibleOptions().find((element) => element.textContent?.trim() === name);
	if (found === undefined) throw new Error(`no visible option "${name}"`);
	return found;
}

function listbox(): HTMLElement | null {
	return document.querySelector<HTMLElement>('[role="listbox"]');
}

describe('BrnCombobox, ported from the ng-primitives combobox composition suite', () => {
	let fixture: ComponentFixture<ComposedHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(setup: (host: ComposedHost) => void): Promise<ComposedHost> {
		fixture = TestBed.createComponent(ComposedHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	async function opened(): Promise<void> {
		await userEvent.click(get('button'));
		await until(fixture, () => {
			expect(listbox()).not.toBeNull();
		});
	}

	it('deselects by comparator in multiple mode [ngcbx-57]', async () => {
		const host = await mount((setup) => {
			setup.multiple.set(true);
			setup.value.set([
				{ id: 1, label: 'One' },
				{ id: 3, label: 'Three' },
			]);
		});
		await opened();
		await userEvent.click(option('One'));
		await until(fixture, () => {
			expect(host.value()).toEqual([{ id: 3, label: 'Three' }]);
		});
		expect(option('One').hasAttribute('data-selected')).toBe(false);
	});

	it('does not select or emit activated when a disabled option is clicked [ngcbx-58]', async () => {
		const host = await mount((setup) => setup.disabledId.set(2));
		await opened();
		expect(option('Two').hasAttribute('data-disabled')).toBe(true);
		await userEvent.click(option('Two'), { force: true });
		await settle(fixture);
		expect(host.value()).toBeUndefined();
		expect(listbox()).not.toBeNull();
	});

	it('closes when focus leaves the input for an element outside the combobox [ngcbx-73]', async () => {
		await mount(() => undefined);
		await opened();
		expect(input().getAttribute('aria-expanded')).toBe('true');
		await userEvent.tab();
		await until(fixture, () => {
			expect(input().getAttribute('aria-expanded')).toBe('false');
		});
		expect(document.activeElement).toBe(get('outside'));
	});

	it('marks an option selected when the value is an equal but distinct object [ngcbx-56]', async () => {
		await mount((setup) => setup.value.set({ id: 2, label: 'Two' }));
		await opened();
		await until(fixture, () => {
			expect(option('Two').getAttribute('aria-selected')).toBe('true');
			expect(option('Two').hasAttribute('data-selected')).toBe(true);
			expect(option('Two').hasAttribute('data-highlighted')).toBe(true);
		});
		expect(option('One').hasAttribute('data-selected')).toBe(false);
	});

	it('stops on a disabled option during keyboard navigation, unlike ng-primitives [ngcbx-59]', async () => {
		await mount((setup) => setup.disabledId.set(2));
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(option('One').hasAttribute('data-highlighted')).toBe(true);
		});
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(option('Two').hasAttribute('data-highlighted')).toBe(true);
		});
		expect(option('Two').getAttribute('aria-disabled')).toBe('true');
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(option('Three').hasAttribute('data-highlighted')).toBe(true);
		});
	});

	it('activates on pointerenter and clears the active option on pointerleave [ngcbx-64]', async () => {
		await mount(() => undefined);
		await opened();
		await userEvent.hover(option('Two'));
		await until(fixture, () => {
			expect(option('Two').hasAttribute('data-highlighted')).toBe(true);
		});
		await userEvent.hover(get('outside'));
		await until(fixture, () => {
			expect(option('Two').hasAttribute('data-highlighted')).toBe(false);
		});
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
	});
});
