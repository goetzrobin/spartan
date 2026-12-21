import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[autoHighlight]="true"
			[items]="items()"
			[multiple]="multiple()"
			[defaultOpen]="open()"
			[defaultValue]="initial()"
			[openOnInputClick]="openOnInputClick()"
		>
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
class AutoHighlightHost {
	public readonly items = signal<readonly string[]>(['apple', 'banana', 'cherry']);
	public readonly multiple = signal(false);
	public readonly open = signal(false);
	public readonly initial = signal<unknown>(null);
	public readonly openOnInputClick = signal(true);
}

interface Mount {
	readonly items?: readonly string[];
	readonly multiple?: boolean;
	readonly open?: boolean;
	readonly initial?: unknown;
	readonly openOnInputClick?: boolean;
}

describe('ComboboxRoot.test.tsx › prop: autoHighlight on the rewrite', () => {
	let fixture: ComponentFixture<AutoHighlightHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(options: Mount = {}): Promise<void> {
		fixture = TestBed.createComponent(AutoHighlightHost);
		const host = fixture.componentInstance;
		if (options.items !== undefined) host.items.set(options.items);
		host.multiple.set(options.multiple ?? false);
		host.open.set(options.open ?? false);
		host.initial.set(options.initial ?? (options.multiple ? [] : null));
		host.openOnInputClick.set(options.openOnInputClick ?? true);
		await settle(fixture);
	}

	function active(): string | null {
		return input().getAttribute('aria-activedescendant');
	}

	it('does not auto-highlight on initial open when no selection [cbx-521]', async () => {
		await mount({ open: true });
		expect(find('list')).not.toBeNull();
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
	});

	it('highlights the first matching item after typing (single mode) [cbx-523]', async () => {
		await mount();
		await userEvent.type(input(), 'ch');
		await until(fixture, () => {
			expect(active()).toBe(get('cherry').id);
		});
	});

	it('highlights the first matching item after IME composition [cbx-524]', async () => {
		await mount({ openOnInputClick: false });
		const field = input();
		field.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
		field.value = 'ch';
		field.dispatchEvent(
			new InputEvent('input', { bubbles: true, isComposing: true, inputType: 'insertCompositionText', data: 'ch' }),
		);
		field.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'ch' }));
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
			expect(active()).toBe(get('cherry').id);
		});
	});

	it('highlights the first matching item for a static list without the items prop [cbx-525]', async () => {
		await mount({ items: ['alpha', 'alphabet', 'beta'] });
		await userEvent.type(input(), 'al');
		await until(fixture, () => {
			expect(get('alpha').hasAttribute('data-highlighted')).toBe(true);
		});
		expect(active()).toBe(get('alpha').id);
		await userEvent.type(input(), ' ');
		await settle(fixture);
		expect(get('alpha').hasAttribute('data-highlighted')).toBe(true);
		expect(active()).toBe(get('alpha').id);
	});

	it('retains highlight when query is cleared back to empty [cbx-528]', async () => {
		await mount();
		await userEvent.type(input(), 'a');
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
			expect(active()).not.toBeNull();
		});
		await userEvent.clear(input());
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
			expect(active()).not.toBeNull();
		});
	});

	it('retains highlight when clearing the query with input-change behavior [cbx-529]', async () => {
		await mount();
		await userEvent.click(input());
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
		});
		await userEvent.type(input(), 'ban');
		await until(fixture, () => {
			expect(find('banana')).not.toBeNull();
			expect(active()).not.toBeNull();
		});
		await userEvent.clear(input());
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
			expect(active()).not.toBeNull();
		});
	});

	it('highlights the first matching item after typing (multiple mode) [cbx-530]', async () => {
		await mount({ multiple: true });
		await userEvent.type(input(), 'ba');
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
			expect(active()).not.toBeNull();
		});
		expect(document.getElementById(active() ?? '')?.textContent?.trim()).toBe('banana');
	});
});
