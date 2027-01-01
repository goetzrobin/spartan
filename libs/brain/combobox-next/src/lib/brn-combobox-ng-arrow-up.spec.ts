import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [defaultValue]="initial()">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList data-testid="list">
					@for (option of options(); track option) {
						<div brnComboboxItem [value]="option" [disabled]="disabled()" [attr.data-testid]="option">
							{{ option }}
						</div>
					} @empty {
						<div data-testid="empty">No options</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ArrowUpHost {
	public readonly options = signal<readonly string[]>(['Apple', 'Banana', 'Cherry', 'Dragon Fruit', 'Elderberry']);
	public readonly initial = signal<string | null>(null);
	public readonly disabled = signal(false);
}

interface Mount {
	readonly options?: readonly string[];
	readonly initial?: string;
	readonly disabled?: boolean;
}

describe('BrnCombobox, ported from ng-primitives combobox-primitive.test.ts › ArrowUp open options and scrolling', () => {
	let fixture: ComponentFixture<ArrowUpHost>;

	afterEach(() => {
		vi.restoreAllMocks();
		fixture.destroy();
	});

	async function arrowUpFromInput(options: Mount = {}): Promise<void> {
		fixture = TestBed.createComponent(ArrowUpHost);
		const host = fixture.componentInstance;
		if (options.options) host.options.set(options.options);
		host.initial.set(options.initial ?? null);
		host.disabled.set(options.disabled ?? false);
		await settle(fixture);
		input().focus();
		await userEvent.keyboard('{ArrowUp}');
		await until(fixture, () => expect(find('popup')).not.toBeNull());
	}

	function highlighted(): readonly string[] {
		return Array.from(document.querySelectorAll('[brnComboboxItem][data-highlighted]'), (item) =>
			(item.textContent ?? '').trim(),
		);
	}

	it('ArrowUp opens dropdown and activates last option (input) [ngcbx-189]', async () => {
		await arrowUpFromInput();
		await until(fixture, () => {
			expect(highlighted()).toEqual(['Elderberry']);
			expect(input().getAttribute('aria-activedescendant')).toBe(get('Elderberry').id);
		});
	});

	it('ArrowUp opens dropdown and preserves selected option (input) [ngcbx-190]', async () => {
		await arrowUpFromInput({ initial: 'Banana' });
		await until(fixture, () => expect(highlighted()).toEqual(['Banana']));
		expect(get('Elderberry').hasAttribute('data-highlighted')).toBe(false);
	});

	it('ArrowUp scrolls last option into view [ngcbx-191]', async () => {
		const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
		await arrowUpFromInput({ options: ['Apple', 'Banana', 'Cherry'] });
		await until(fixture, () => expect(scrollIntoView.mock.contexts).toContain(get('Cherry')));
		expect(scrollIntoView.mock.contexts.at(-1)).toBe(get('Cherry'));
	});

	it('ArrowUp scrolls last option into view only once [ngcbx-192]', async () => {
		const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
		await arrowUpFromInput({ options: ['Apple', 'Banana', 'Cherry'] });
		await until(fixture, () => expect(scrollIntoView).toHaveBeenCalledTimes(1));
		await settle(fixture);
		await settle(fixture);
		expect(scrollIntoView.mock.contexts).toEqual([get('Cherry')]);
	});

	it('Preselected option scrolls into view only once [ngcbx-193]', async () => {
		const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
		await arrowUpFromInput({ options: ['Apple', 'Banana', 'Cherry'], initial: 'Banana' });
		await until(fixture, () => expect(scrollIntoView).toHaveBeenCalledTimes(1));
		await settle(fixture);
		await settle(fixture);
		expect(scrollIntoView.mock.contexts).toEqual([get('Banana')]);
	});

	it('ArrowUp on empty dropdown does not scroll or activate [ngcbx-194]', async () => {
		const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
		await arrowUpFromInput({ options: [] });
		await until(fixture, () => expect(find('empty')).not.toBeNull());
		await settle(fixture);
		expect(scrollIntoView).not.toHaveBeenCalled();
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
	});

	it('ArrowUp on all-disabled options does not scroll or activate [ngcbx-195]', async () => {
		const scrollIntoView = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
		await arrowUpFromInput({ options: ['Apple', 'Banana'], disabled: true });
		await until(fixture, () => expect(find('list')).not.toBeNull());
		await settle(fixture);
		expect(scrollIntoView).not.toHaveBeenCalled();
		expect(highlighted()).toEqual([]);
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
	});
});
