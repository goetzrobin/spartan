import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until, visibleOptions } from './brn-combobox-testing.test';

const CLOSE_STYLE = `
	@keyframes combobox-close-test { to { opacity: 0; } }
	.combobox-close-test[data-ending-style] { animation: combobox-close-test 2s linear !important; }
`;

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[items]="items()"
			[defaultOpen]="open()"
			[defaultValue]="initial()"
			(valueChange)="values.push($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup" [class.combobox-close-test]="true">
				<div brnComboboxList data-testid="list">
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item" [disabled]="item === disabledItem()" [attr.data-testid]="item">
							{{ item }}
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ReopenHost {
	public readonly items = signal<readonly string[]>(['apple', 'banana']);
	public readonly open = signal(false);
	public readonly initial = signal<string | null>(null);
	public readonly disabledItem = signal<string | null>(null);
	public readonly values: unknown[] = [];
}

interface Mount {
	readonly items?: readonly string[];
	readonly open?: boolean;
	readonly initial?: string;
	readonly disabledItem?: string;
	readonly animated?: boolean;
}

describe('ComboboxRoot.test.tsx › reopening and listbox details on the rewrite', () => {
	let fixture: ComponentFixture<ReopenHost>;
	let style: HTMLStyleElement | null = null;

	afterEach(() => {
		fixture.destroy();
		style?.remove();
		style = null;
	});

	async function mount(options: Mount = {}): Promise<ReopenHost> {
		if (options.animated) {
			style = document.createElement('style');
			style.textContent = CLOSE_STYLE;
			document.head.append(style);
		}
		fixture = TestBed.createComponent(ReopenHost);
		const host = fixture.componentInstance;
		if (options.items !== undefined) host.items.set(options.items);
		host.open.set(options.open ?? false);
		host.initial.set(options.initial ?? null);
		host.disabledItem.set(options.disabledItem ?? null);
		await settle(fixture);
		return host;
	}

	function active(): string | null {
		return input().getAttribute('aria-activedescendant');
	}

	it('does not render aria-orientation on the listbox role [cbx-456]', async () => {
		await mount({ open: true });
		expect(get('list').getAttribute('role')).toBe('listbox');
		expect(get('list').hasAttribute('aria-orientation')).toBe(false);
	});

	it('highlights the first item when ArrowDown reopens the popup [cbx-854]', async () => {
		await mount({ open: true, animated: true });
		await userEvent.click(input());
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
		});
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(false);
			expect(get('apple').hasAttribute('data-highlighted')).toBe(true);
		});
		expect(active()).toBe(get('apple').id);
	});

	it('selects the first enabled item after Enter closes and ArrowDown reopens the popup [cbx-855]', async () => {
		await mount({ items: ['apple', 'banana', 'cherry'], open: true, disabledItem: 'apple', animated: true });
		await userEvent.click(input());
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
		});
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(false);
			expect(get('banana').hasAttribute('data-highlighted')).toBe(true);
		});
		expect(active()).toBe(get('banana').id);
	});

	it('selects the item highlighted by opening with ArrowUp after it moves [cbx-850]', async () => {
		const host = await mount({ items: ['Apple', 'Banana', 'Cherry'] });
		input().focus();
		expect(find('list')).toBeNull();
		await userEvent.keyboard('{ArrowUp}');
		await until(fixture, () => {
			expect(get('Cherry').hasAttribute('data-highlighted')).toBe(true);
		});
		host.items.set(['Cherry', 'Apple', 'Banana']);
		await settle(fixture);
		expect(get('Cherry').hasAttribute('data-highlighted')).toBe(true);
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(host.values.at(-1)).toBe('Cherry');
		});
	});

	for (const [name, selected] of [
		['trailing space', 'Apple '],
		['leading space', ' Apple'],
		['leading and trailing spaces', '  Apple  '],
	] as const) {
		it(`shows all options on open when the selected label has ${name} [cbx-851]`, async () => {
			await mount({ items: [selected, 'Banana', 'Cherry'], initial: selected });
			expect(input().value).toBe(selected);
			await userEvent.click(input());
			await until(fixture, () => {
				expect(find('list')).not.toBeNull();
			});
			expect(visibleOptions()).toHaveLength(3);
			expect(input().value).toBe(selected);
			await userEvent.clear(input());
			await userEvent.type(input(), 'Ban');
			await until(fixture, () => {
				expect(visibleOptions()).toHaveLength(1);
			});
			expect(visibleOptions()[0]?.textContent?.trim()).toBe('Banana');
		});
	}
});
