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
		<div brnCombobox [items]="items" [loopFocus]="loopFocus()" [highlightItemOnHover]="hover()">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal>
				<div brnComboboxList data-testid="list">
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class LoopHoverHost {
	public readonly items = ['apple', 'banana', 'cherry'];
	public readonly loopFocus = signal(true);
	public readonly hover = signal(true);
}

describe('ComboboxRoot.test.tsx › prop: loopFocus and prop: highlightItemOnHover on the rewrite', () => {
	let fixture: ComponentFixture<LoopHoverHost>;

	afterEach(() => {
		fixture.destroy();
	});

	async function mount(setup: (host: LoopHoverHost) => void = () => undefined): Promise<void> {
		fixture = TestBed.createComponent(LoopHoverHost);
		setup(fixture.componentInstance);
		await settle(fixture);
	}

	function active(): string | null {
		return input().getAttribute('aria-activedescendant');
	}

	async function opened(key: '{ArrowDown}' | '{ArrowUp}', item: string): Promise<void> {
		input().focus();
		await userEvent.keyboard(key);
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
			expect(active()).toBe(get(item).id);
		});
	}

	async function pressed(key: '{ArrowDown}' | '{ArrowUp}', expected: string | null): Promise<void> {
		await userEvent.keyboard(key);
		await until(fixture, () => {
			expect(active()).toBe(expected === null ? null : get(expected).id);
		});
	}

	it('loops focus from last to first item with ArrowDown by default [cbx-628]', async () => {
		await mount();
		await opened('{ArrowUp}', 'cherry');
		await pressed('{ArrowDown}', null);
		await pressed('{ArrowDown}', 'apple');
	});

	it('loops focus from first to last item with ArrowUp by default [cbx-629]', async () => {
		await mount();
		await opened('{ArrowDown}', 'apple');
		await pressed('{ArrowUp}', null);
		await pressed('{ArrowUp}', 'cherry');
	});

	it('does not loop focus from last to first with ArrowDown when loopFocus={false} [cbx-630]', async () => {
		await mount((host) => host.loopFocus.set(false));
		await opened('{ArrowUp}', 'cherry');
		await pressed('{ArrowDown}', 'cherry');
	});

	it('does not loop focus from first to last with ArrowUp when loopFocus={false} [cbx-631]', async () => {
		await mount((host) => host.loopFocus.set(false));
		await opened('{ArrowDown}', 'apple');
		await pressed('{ArrowUp}', 'apple');
	});

	it('highlights an item on mouse move by default [cbx-626]', async () => {
		await mount();
		await userEvent.click(input());
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
		});
		await userEvent.hover(get('banana'));
		await until(fixture, () => {
			expect(get('banana').hasAttribute('data-highlighted')).toBe(true);
		});
		expect(active()).toBe(get('banana').id);
	});

	it('does not highlight items from mouse movement when disabled [cbx-627]', async () => {
		await mount((host) => host.hover.set(false));
		await userEvent.click(input());
		await until(fixture, () => {
			expect(find('list')).not.toBeNull();
		});
		await userEvent.hover(get('banana'));
		await settle(fixture);
		expect(input().hasAttribute('aria-activedescendant')).toBe(false);
		expect(get('banana').hasAttribute('data-highlighted')).toBe(false);
	});
});
