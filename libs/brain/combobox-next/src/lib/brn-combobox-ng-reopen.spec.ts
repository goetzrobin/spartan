import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, input, settle, until } from './brn-combobox-testing.test';

const CLOSE_STYLE = `
	@keyframes combobox-ng-close { to { opacity: 0; } }
	.combobox-ng-close[data-ending-style] { animation: combobox-ng-close 2s linear !important; }
`;

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [open]="open()" (openChange)="openChanged($event)">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup" class="combobox-ng-close">
				<div brnComboboxList>
					@for (option of options; track option) {
						<div brnComboboxItem [value]="option">{{ option }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ReopenHost {
	public readonly options = ['Apple', 'Apricot', 'Banana'];
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly refusesFirstClose = signal(false);
	public readonly changes: boolean[] = [];

	public openChanged(open: boolean): void {
		this.changes.push(open);
		if (this.open() === undefined) return;
		if (!open && this.refusesFirstClose()) {
			this.refusesFirstClose.set(false);
			return;
		}
		this.open.set(open);
	}
}

describe('BrnCombobox, ported from ng-primitives combobox-primitive.test.ts › open / close › reopening while the dropdown is closing', () => {
	let fixture: ComponentFixture<ReopenHost>;
	let style: HTMLStyleElement;

	afterEach(() => {
		fixture.destroy();
		style.remove();
	});

	async function openWithArrowDown(controlled = false): Promise<HTMLElement> {
		style = document.createElement('style');
		style.textContent = CLOSE_STYLE;
		document.head.append(style);
		fixture = TestBed.createComponent(ReopenHost);
		if (controlled) {
			fixture.componentInstance.open.set(false);
			fixture.componentInstance.refusesFirstClose.set(true);
		}
		await settle(fixture);
		await userEvent.click(input());
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(find('popup')).not.toBeNull());
		return get('popup');
	}

	async function closing(popup: HTMLElement): Promise<void> {
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(popup.hasAttribute('data-ending-style')).toBe(true));
		expect(input().getAttribute('aria-expanded')).toBe('false');
	}

	it('should stay open when an openChange(false) handler reopens it [ngcbx-104]', async () => {
		const popup = await openWithArrowDown(true);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(popup.hasAttribute('data-ending-style')).toBe(false);
		expect(get('popup')).toBe(popup);
		expect(input().getAttribute('aria-expanded')).toBe('true');
		expect(fixture.componentInstance.changes).toEqual([true, false]);
	});

	it('should reopen the dropdown when a character is typed during the exit animation [ngcbx-106]', async () => {
		const popup = await openWithArrowDown();
		await closing(popup);
		await userEvent.keyboard('a');
		await until(fixture, () => {
			expect(get('popup')).toBe(popup);
			expect(popup.hasAttribute('data-ending-style')).toBe(false);
			expect(input().getAttribute('aria-expanded')).toBe('true');
		});
		expect(fixture.componentInstance.changes).toEqual([true, false, true]);
		expect(input().value).toBe('a');
	});

	it('should reopen the dropdown when ArrowDown is pressed during the exit animation [ngcbx-107]', async () => {
		const popup = await openWithArrowDown();
		await closing(popup);
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => {
			expect(get('popup')).toBe(popup);
			expect(popup.hasAttribute('data-ending-style')).toBe(false);
			expect(input().getAttribute('aria-expanded')).toBe('true');
		});
		expect(fixture.componentInstance.changes).toEqual([true, false, true]);
	});
});
