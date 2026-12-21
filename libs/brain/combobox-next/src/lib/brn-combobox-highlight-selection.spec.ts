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
		<div brnCombobox [multiple]="multiple()" [autoHighlight]="autoHighlight()" [defaultValue]="initial()">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (item of items(); track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class HighlightSelectionHost {
	public readonly items = signal<string[]>([]);
	public readonly multiple = signal(false);
	public readonly autoHighlight = signal(false);
	public readonly initial = signal<unknown>(null);
}

describe('ComboboxRoot.test.tsx highlight with selection on the rewrite', () => {
	let fixture: ComponentFixture<HighlightSelectionHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(options: {
		items: string[];
		multiple?: boolean;
		autoHighlight?: boolean;
		initial?: unknown;
	}): Promise<void> {
		fixture = TestBed.createComponent(HighlightSelectionHost);
		const host = fixture.componentInstance;
		host.items.set(options.items);
		host.multiple.set(options.multiple ?? false);
		host.autoHighlight.set(options.autoHighlight ?? false);
		host.initial.set(options.initial ?? (options.multiple ? [] : null));
		await settle(fixture);
	}

	function listShown(): boolean {
		return shownOnPage(find('list'));
	}

	async function opened(): Promise<void> {
		await userEvent.click(input());
		await until(fixture, () => {
			expect(listShown()).toBe(true);
		});
	}

	async function active(item: string | null): Promise<void> {
		await until(fixture, () => {
			expect(input().getAttribute('aria-activedescendant')).toBe(item === null ? null : get(item).id);
		});
	}

	it('keeps the active item highlighted after clearing the last selected value [cbx-532]', async () => {
		await mount({ items: ['JavaScript', 'TypeScript', 'Python', 'Ruby'], multiple: true });
		await opened();
		await userEvent.click(get('JavaScript'));
		await userEvent.click(get('TypeScript'));
		await userEvent.type(input(), 'pyth');
		await userEvent.click(get('Python'));
		await until(fixture, () => {
			expect(listShown()).toBe(false);
		});
		input().focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(listShown()).toBe(true);
		});
		for (const item of ['JavaScript', 'TypeScript', 'Python']) {
			await userEvent.hover(get(item));
			await userEvent.click(get(item));
		}
		await active('Python');
		await userEvent.keyboard('{ArrowDown}');
		await active('Ruby');
	});

	it('does not shift highlight to the previous selected item on Enter deselect [cbx-533]', async () => {
		await mount({
			items: ['JavaScript', 'TypeScript', 'Python'],
			multiple: true,
			initial: ['JavaScript', 'TypeScript'],
		});
		await opened();
		await userEvent.hover(get('TypeScript'));
		await active('TypeScript');
		expect(get('TypeScript').getAttribute('aria-selected')).toBe('true');
		await userEvent.keyboard('{Enter}');
		await until(fixture, () => {
			expect(get('TypeScript').getAttribute('aria-selected')).toBe('false');
		});
		await active('TypeScript');
	});

	it('continues ArrowDown navigation from the Enter-selected item (multiple mode) [cbx-534]', async () => {
		await mount({ items: ['JavaScript', 'TypeScript', 'Python'], multiple: true });
		await opened();
		await userEvent.hover(get('TypeScript'));
		await active('TypeScript');
		await userEvent.keyboard('{Enter}');
		await active('TypeScript');
		await userEvent.keyboard('{ArrowDown}');
		await active('Python');
	});

	it('keeps highlight in sync after selecting then backspacing to a single match [cbx-536]', async () => {
		await mount({ items: ['alpha', 'beta', 'gamma', 'delta', 'epsilon'], autoHighlight: true });
		await opened();
		await userEvent.click(get('epsilon'));
		await until(fixture, () => {
			expect(listShown()).toBe(false);
		});
		await opened();
		await userEvent.keyboard('{Backspace}');
		await active('epsilon');
	});

	it('navigates on first ArrowDown after editing selection to a new matching query [cbx-537]', async () => {
		await mount({ items: ['Apple', 'Grape', 'Grapefruit'], autoHighlight: true });
		await opened();
		await userEvent.click(get('Apple'));
		await userEvent.click(input());
		await userEvent.clear(input());
		await userEvent.type(input(), 'Ape');
		await until(fixture, () => {
			expect(listShown()).toBe(true);
		});
		await active('Grape');
		await userEvent.keyboard('{ArrowDown}');
		await active('Grapefruit');
	});
});
