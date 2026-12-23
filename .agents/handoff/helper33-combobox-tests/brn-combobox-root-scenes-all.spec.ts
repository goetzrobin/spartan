import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
	type BrnComboboxHighlightDetails,
	BrnComboboxImports,
	type BrnComboboxInputValueChangeDetails,
} from '../index';
import { get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

const MANY = Array.from({ length: 200 }, (_, index) => `item-${String(index).padStart(3, '0')}`);

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[multiple]="multiple()"
			[value]="value()"
			(valueChange)="valueChanged($event)"
			(inputValueChangeDetails)="texts.push($event)"
		>
			<div style="padding: 10px">
				<span data-testid="pad">padding</span>
				<input brnComboboxInput data-testid="input" />
				<button brnComboboxTrigger data-testid="trigger">Open</button>
			</div>
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class BesideHost {
	public readonly items = signal<readonly unknown[]>(['apple', 'banana']);
	public readonly multiple = signal(false);
	public readonly value = signal<unknown>(undefined);
	public readonly remaps = signal(false);
	public readonly texts: BrnComboboxInputValueChangeDetails[] = [];

	public valueChanged(next: unknown): void {
		if (this.remaps()) this.value.set(next === 'Banana' ? 'Cherry' : next);
	}
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList>
					@for (item of items; track item.value) {
						<div brnComboboxItem [value]="item">{{ item.label }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ObjectHost {
	public readonly items = [
		{ label: 'Apple ', value: 'apple' },
		{ label: 'Banana', value: 'banana' },
		{ label: 'Cherry', value: 'cherry' },
	];
}

@Component({
	imports: [BrnComboboxImports, BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			#combobox="brnCombobox"
			[multiple]="multiple()"
			[autoHighlight]="autoHighlight()"
			[defaultValue]="initial()"
			(inputValueChange)="text.set($event)"
			(itemHighlighted)="highlights.push($event)"
		>
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<input brnComboboxInput data-testid="input" />
				<div brnPopover>
					<button brnPopoverTrigger data-testid="nested-trigger">Open nested popover</button>
					<div brnPopoverContent *brnPopoverPortal>
						<button data-testid="nested-content">Nested focusable content</button>
					</div>
				</div>
				<button data-testid="remove" (click)="withSelected.set(false)">Remove selected item</button>
				<div brnComboboxList data-testid="list" style="max-height: 100px; overflow: auto">
					@for (item of rendered(); track item) {
						<div brnComboboxItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class InsideHost {
	public readonly items = signal<readonly string[]>(['apple', 'apricot', 'banana']);
	public readonly multiple = signal(false);
	public readonly autoHighlight = signal(false);
	public readonly initial = signal<unknown>(undefined);
	public readonly text = signal('');
	public readonly withSelected = signal(true);
	public readonly rendered = computed(() =>
		this.withSelected() ? this.items() : this.items().filter((item) => item !== 'banana'),
	);
	public readonly highlights: BrnComboboxHighlightDetails[] = [];
}

function option(name: string): HTMLElement {
	const found = visibleOptions().find((element) => element.textContent.trim() === name);
	if (found === undefined) throw new Error(`no visible option "${name}"`);
	return found;
}

describe('ComboboxRoot.test.tsx scenes on the rewrite', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function beside(setup: (host: BesideHost) => void = () => undefined): Promise<BesideHost> {
		const created = TestBed.createComponent(BesideHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		return created.componentInstance;
	}

	async function inside(setup: (host: InsideHost) => void = () => undefined): Promise<InsideHost> {
		const created = TestBed.createComponent(InsideHost);
		fixture = created;
		setup(created.componentInstance);
		await settle(created);
		await openInside();
		return created.componentInstance;
	}

	async function openInside(): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(document.activeElement).toBe(input());
			expect(visibleOptions().length).toBeGreaterThan(0);
		});
	}

	async function closed(): Promise<void> {
		await until(fixture, () => {
			expect(visibleOptions()).toEqual([]);
		});
	}

	it('dismisses the popup when clicking a plain wrapper around the input [cbx-300]', async () => {
		await beside();
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(2);
		});
		await userEvent.click(get('pad'));
		await closed();
	});

	it('does not dismiss when pressing portalled content inside the popup but outside the list [cbx-301]', async () => {
		await inside();
		const portalled = document.createElement('div');
		portalled.textContent = 'Portalled content';
		get('popup').append(portalled);
		document.body.append(portalled);
		await settle(fixture);
		await userEvent.click(portalled);
		await settle(fixture);
		portalled.remove();
		expect(visibleOptions()).toHaveLength(3);
	});

	it('does not dismiss when pressing content inside a nested popover [cbx-303]', async () => {
		await inside();
		await userEvent.click(get('nested-trigger'));
		await until(fixture, () => {
			expect(get('nested-content').checkVisibility()).toBe(true);
		});
		await userEvent.click(get('nested-content'));
		await settle(fixture);
		expect(visibleOptions()).toHaveLength(3);
	});

	it('scrolls to programmatic highlights after the filtered list changes [cbx-335]', async () => {
		await inside((host) => {
			host.items.set(MANY);
			host.initial.set('item-180');
			host.autoHighlight.set(true);
		});
		const list = get('list');
		list.scrollTop = list.scrollHeight;
		await userEvent.type(input(), '9');
		await until(fixture, () => {
			expect(option('item-009').hasAttribute('data-highlighted')).toBe(true);
			expect(list.scrollTop).toBe(0);
		});
		list.scrollTop = list.scrollHeight;
		await userEvent.clear(input());
		await until(fixture, () => {
			const selected = option('item-180');
			expect(selected.hasAttribute('data-highlighted')).toBe(true);
			const [around, own] = [list.getBoundingClientRect(), selected.getBoundingClientRect()];
			expect(own.top).toBeGreaterThanOrEqual(around.top);
			expect(own.bottom).toBeLessThanOrEqual(around.bottom);
		});
	});

	it('consumes a query-clear restore when the selected item is absent [cbx-339]', async () => {
		const host = await inside((setup) => {
			setup.initial.set('banana');
			setup.autoHighlight.set(true);
		});
		await userEvent.type(input(), 'ap');
		await until(fixture, () => {
			expect(option('apple').hasAttribute('data-highlighted')).toBe(true);
		});
		host.withSelected.set(false);
		await settle(fixture);
		host.highlights.length = 0;
		await userEvent.clear(input());
		await settle(fixture);
		expect(visibleOptions()).toHaveLength(2);
		expect(visibleOptions().some((element) => element.hasAttribute('data-highlighted'))).toBe(false);
		expect(host.highlights.map(({ value }) => value)).not.toContain('banana');
	});

	it('shows all options on reopen after selecting an object item whose label has surrounding spaces [cbx-852]', async () => {
		fixture = TestBed.createComponent(ObjectHost);
		await settle(fixture);
		await userEvent.click(input());
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(3);
		});
		await userEvent.click(option('Apple'));
		await closed();
		expect(input().value).toBe('Apple ');
		await userEvent.click(input());
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(3);
		});
	});

	it('reports a single input value change when the selection is remapped [cbx-443]', async () => {
		const host = await beside((setup) => {
			setup.items.set(['Apple', 'Banana', 'Cherry']);
			setup.value.set('Apple');
			setup.remaps.set(true);
		});
		await userEvent.click(input());
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(3);
		});
		await userEvent.click(option('Banana'));
		await closed();
		expect(input().value).toBe('Cherry');
		expect(host.texts.map(({ value, reason }) => [value, reason])).toEqual([
			['Banana', 'item-press'],
			['Cherry', 'none'],
		]);
	});

	it('marks the close-path clear as an item press only when an item press closed the popup (input outside popup) [cbx-473]', async () => {
		const host = await beside((setup) => {
			setup.multiple.set(true);
			setup.items.set(['apple', 'apricot', 'banana']);
		});
		await userEvent.type(input(), 'app');
		await until(fixture, () => {
			expect(visibleOptions()).toHaveLength(1);
		});
		host.texts.length = 0;
		await userEvent.click(option('apple'));
		await settle(fixture);
		expect(input().value).toBe('');
		expect(host.texts.map(({ value, reason }) => [value, reason])).toEqual([['', 'item-press']]);
		await userEvent.type(input(), 'app');
		await settle(fixture);
		host.texts.length = 0;
		await userEvent.keyboard('{Escape}');
		await closed();
		await settle(fixture);
		expect(input().value).toBe('');
		expect(host.texts.map(({ value, reason }) => [value, reason])).toEqual([['', 'input-clear']]);
	});

	it('keeps the popup input focused through keyboard selection and restores the last selection [cbx-483]', async () => {
		await inside((host) => host.multiple.set(true));
		await userEvent.type(input(), 'ban');
		await settle(fixture);
		await userEvent.keyboard('{ArrowDown}{Enter}');
		await settle(fixture);
		expect(document.activeElement).toBe(input());
		expect(input().value).toBe('');
		expect(option('banana').getAttribute('aria-selected')).toBe('true');
		await userEvent.keyboard('{Escape}');
		await closed();
		await until(fixture, () => {
			expect(document.activeElement).toBe(get('trigger'));
		});
		await openInside();
		expect(input().value).toBe('');
		expect(option('banana').getAttribute('aria-selected')).toBe('true');
		await until(fixture, () => {
			expect(option('banana').hasAttribute('data-highlighted')).toBe(true);
		});
	});
});
