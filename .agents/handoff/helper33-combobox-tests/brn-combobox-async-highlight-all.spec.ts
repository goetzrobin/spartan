import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverOpenChangeDetails } from '@spartan-ng/brain/popover-next';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import type { BrnComboboxHighlightDetails } from './brn-combobox-options';
import { get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[autoHighlight]="autoHighlight()"
			[filter]="filtered() ? undefined : null"
			[items]="source() === 'items' ? items() : undefined"
			[open]="open()"
			[inputValue]="cleared() ? '' : undefined"
			(openChangeDetails)="changed($event)"
			(inputValueChange)="query.set($event)"
			(itemHighlighted)="highlights.push($event)"
			(valueChange)="values.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div brnComboboxPopup *brnComboboxPortal class="combobox-async-test" data-testid="popup">
				<div brnComboboxEmpty>No matches</div>
				<div brnComboboxList>
					@for (item of rendered(); track item) {
						<div brnComboboxItem [value]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class AsyncHost {
	public readonly items = signal<readonly string[]>([]);
	public readonly source = signal<'items' | 'rendered'>('items');
	public readonly filtered = signal(false);
	public readonly narrows = signal(false);
	public readonly query = signal('');
	public readonly autoHighlight = signal(true);
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly cleared = signal(false);
	public readonly refuses = signal(false);
	public readonly rendered = computed(() =>
		this.narrows() ? this.items().filter((item) => item.includes(this.query())) : this.items(),
	);
	public readonly highlights: BrnComboboxHighlightDetails[] = [];
	public readonly values: unknown[] = [];
	public readonly changes: string[] = [];

	public changed(details: BrnPopoverOpenChangeDetails): void {
		this.changes.push(`${details.open} ${details.reason}`);
		if (this.refuses() && details.open && details.reason === 'input-change') details.cancel();
	}
}

describe('ComboboxRoot.test.tsx › prop: autoHighlight › asynchronous items', () => {
	const style = document.createElement('style');
	let fixture: ComponentFixture<AsyncHost>;

	afterEach(() => {
		style.remove();
		fixture.destroy();
	});

	async function mount(setup: (host: AsyncHost) => void = () => undefined): Promise<AsyncHost> {
		fixture = TestBed.createComponent(AsyncHost);
		setup(fixture.componentInstance);
		await settle(fixture);
		return fixture.componentInstance;
	}

	async function set(change: (host: AsyncHost) => void): Promise<void> {
		change(fixture.componentInstance);
		await settle(fixture);
	}

	async function type(text: string): Promise<void> {
		await userEvent.type(input(), text);
		await settle(fixture);
	}

	async function listed(...names: readonly string[]): Promise<void> {
		await until(fixture, () => {
			expect(visibleOptions().map((option) => option.textContent.trim())).toEqual(names);
		});
	}

	function highlighted(): string | null {
		const option = visibleOptions().find((element) => element.hasAttribute('data-highlighted'));
		expect(input().getAttribute('aria-activedescendant')).toBe(option?.id ?? null);
		return option?.textContent.trim() ?? null;
	}

	it.each(['items', 'rendered'] as const)(
		'highlights a candidate arriving after typing with %s [cbx-510]',
		async (source) => {
			const host = await mount((setup) => setup.source.set(source));
			await type('32');
			host.highlights.length = 0;
			await set(() => host.items.set(['32', '320']));
			await listed('32', '320');
			expect(highlighted()).toBe('32');
			expect(host.highlights).toHaveLength(1);
			expect(host.highlights[0]).toMatchObject({ value: '32', index: 0, reason: 'none' });
			await userEvent.keyboard('{Enter}');
			await settle(fixture);
			expect(host.values).toEqual(['32']);
		},
	);

	it('waits for a controlled popup to open [cbx-511]', async () => {
		const host = await mount((setup) => {
			setup.items.set(['32']);
			setup.open.set(false);
		});
		await type('32');
		expect(visibleOptions()).toEqual([]);
		await set(() => host.open.set(true));
		await listed('32');
		expect(highlighted()).toBe('32');
	});

	it('discards the request when a rejected typed open is followed by a controlled open [cbx-512]', async () => {
		const host = await mount((setup) => {
			setup.items.set(['32']);
			setup.open.set(false);
			setup.refuses.set(true);
		});
		await type('32');
		await set(() => host.open.set(true));
		await listed('32');
		expect(highlighted()).toBeNull();
	});

	it('keeps a hovered item highlighted when individually rendered items arrive [cbx-513]', async () => {
		const host = await mount((setup) => {
			setup.source.set('rendered');
			setup.filtered.set(true);
		});
		await type('a');
		await set(() => host.items.set(['a1', 'a2', 'a3']));
		await listed('a1', 'a2', 'a3');
		await userEvent.hover(visibleOptions()[2]!);
		await settle(fixture);
		expect(highlighted()).toBe('a3');
	});

	it('highlights the first result when typing filters out individually rendered items [cbx-514]', async () => {
		await mount((setup) => {
			setup.source.set('rendered');
			setup.filtered.set(true);
			setup.narrows.set(true);
			setup.items.set(['apple', 'banana', 'blackberry', 'blueberry']);
		});
		await type('b');
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(highlighted()).toBe('blackberry');
		await type('l');
		await listed('blackberry', 'blueberry');
		expect(highlighted()).toBe('blackberry');
	});

	it('discards the request when an ignored typed open is followed by another open [cbx-515]', async () => {
		const host = await mount((setup) => {
			setup.items.set(['32']);
			setup.open.set(false);
		});
		await type('32');
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(host.changes.at(-1)).toBe('true trigger-press');
		});
		await set(() => host.open.set(true));
		await listed('32');
		expect(highlighted()).toBeNull();
	});

	it.each(['Trigger', 'ArrowDown'] as const)(
		'discards the request when a rejected typed open is followed by opening with %s [cbx-516]',
		async (method) => {
			await mount((setup) => {
				setup.items.set(['32', '320']);
				setup.refuses.set(true);
			});
			input().focus();
			await userEvent.keyboard('32');
			await settle(fixture);
			expect(visibleOptions()).toEqual([]);
			if (method === 'Trigger') await userEvent.click(get('trigger'));
			else await userEvent.keyboard('{ArrowDown}');
			await listed('32', '320');
			expect(highlighted()).toBeNull();
		},
	);

	it('discards the request when the controlled input is cleared [cbx-517]', async () => {
		const host = await mount();
		await type('32');
		await set(() => host.cleared.set(true));
		await set(() => host.items.set(['32']));
		await listed('32');
		expect(input().value).toBe('');
		expect(highlighted()).toBeNull();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(host.values).toEqual([]);
	});

	it('discards the request when a controlled close is interrupted [cbx-518]', async () => {
		style.textContent = `
			@keyframes combobox-async-test { to { opacity: 0; } }
			.combobox-async-test[data-ending-style] { animation: combobox-async-test 10s linear !important; }
		`;
		document.head.append(style);
		const host = await mount((setup) => setup.open.set(true));
		await type('32');
		await set(() => {
			host.open.set(false);
			host.items.set(['32']);
		});
		expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
		await set(() => host.open.set(true));
		await listed('32');
		expect(input().value).toBe('32');
		expect(highlighted()).toBeNull();
	});

	it('does not reset keyboard navigation when candidates change [cbx-519]', async () => {
		const host = await mount();
		await type('32');
		await set(() => host.items.set(['32', '320']));
		await listed('32', '320');
		await userEvent.keyboard('{ArrowDown}');
		await settle(fixture);
		expect(highlighted()).toBe('320');
		await set(() => host.items.set(['321', '320']));
		await listed('321', '320');
		expect(highlighted()).toBe('320');
	});

	it('discards the request when autoHighlight is disabled [cbx-520]', async () => {
		const host = await mount();
		await type('32');
		await set(() => host.autoHighlight.set(false));
		await set(() => {
			host.autoHighlight.set(true);
			host.items.set(['32']);
		});
		await listed('32');
		expect(highlighted()).toBeNull();
	});
});
