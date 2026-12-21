import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, shownOnPage, until } from './brn-combobox-testing.test';

const CLOSE_STYLE = `
	@keyframes combobox-close-test { to { opacity: 0; } }
	.combobox-close-test[data-ending-style] { animation: combobox-close-test 10s linear !important; }
`;

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox multiple [items]="items">
			<button brnComboboxTrigger data-testid="trigger">Open</button>
			<div
				brnComboboxPopup
				*brnComboboxPortal
				data-testid="popup"
				aria-label="Fruits"
				[class.combobox-close-test]="true"
			>
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxEmpty data-testid="empty">No matches</div>
				<div brnComboboxList data-testid="list">
					@for (item of items; track item) {
						<div brnComboboxItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class PopupInputMultipleHost {
	public readonly items = ['apple', 'apricot', 'banana'];
}

function shown(id: string): boolean {
	return shownOnPage(find(id));
}

describe('ComboboxRoot.test.tsx › prop: multiple with the input inside the popup on the rewrite', () => {
	let fixture: ComponentFixture<PopupInputMultipleHost>;
	let style: HTMLStyleElement | null = null;

	afterEach(() => {
		fixture.destroy();
		style?.remove();
		style = null;
	});

	async function mount(animated: boolean): Promise<void> {
		if (animated) {
			style = document.createElement('style');
			style.textContent = CLOSE_STYLE;
			document.head.append(style);
		}
		fixture = TestBed.createComponent(PopupInputMultipleHost);
		await settle(fixture);
	}

	async function openedFromTrigger(): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => {
			expect(find('input')).not.toBeNull();
			expect(document.activeElement).toBe(input());
		});
	}

	it('does not close popup when filtering with input inside popup in multiple mode [cbx-482]', async () => {
		await mount(false);
		await openedFromTrigger();
		await userEvent.type(input(), 'app');
		await until(fixture, () => {
			expect(shown('banana')).toBe(false);
		});
		await userEvent.click(get('apple'));
		await until(fixture, () => {
			expect(shown('list')).toBe(true);
		});
		expect(input().value).toBe('');
	});

	it('keeps filtered popup content stable while closing with input inside popup [cbx-484]', async () => {
		await mount(true);
		await openedFromTrigger();
		await userEvent.type(input(), 'zz');
		await until(fixture, () => {
			expect(get('empty').textContent).toContain('No matches');
			expect(shown('empty')).toBe(true);
		});
		expect(shown('apple')).toBe(false);
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
		});
		expect(shown('empty')).toBe(true);
		expect(shown('apple')).toBe(false);
		for (const animation of get('popup').getAnimations()) animation.finish();
		await until(fixture, () => {
			expect(shown('popup')).toBe(false);
		});
		await openedFromTrigger();
		expect(input().value).toBe('');
		expect(shown('apple')).toBe(true);
	});

	it('keeps filtered popup content stable when input changes during the close animation [cbx-485]', async () => {
		await mount(true);
		await openedFromTrigger();
		await userEvent.type(input(), 'ap');
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-ending-style')).toBe(true);
		});
		await userEvent.clear(input());
		await settle(fixture);
		expect(shown('apple')).toBe(true);
		expect(shown('apricot')).toBe(true);
		expect(shown('banana')).toBe(false);
	});
});
