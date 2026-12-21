import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

const ITEMS = Array.from({ length: 12 }, (_, index) => `Item ${index}`);
const ITEM_HEIGHT = 30;

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [alignItemWithTrigger]="false" [defaultValue]="initial()">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectList data-testid="scroller" style="height: 100px; max-height: none; overflow-y: auto; padding: 0">
					@for (item of items; track item) {
						<div
							brnSelectItem
							[value]="item"
							[attr.data-testid]="item"
							style="height: 30px; box-sizing: border-box; margin: 0"
						>
							<span brnSelectItemText>{{ item }}</span>
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ScrollHost {
	public readonly items = ITEMS;
	public readonly initial = signal<string | null>(null);
}

type Fixture = ComponentFixture<ScrollHost>;

function item(index: number): HTMLElement {
	return get(`Item ${index}`);
}

function highlighted(): number {
	return ITEMS.findIndex((_, index) => item(index).hasAttribute('data-highlighted'));
}

function fullyVisible(element: HTMLElement): boolean {
	const box = element.getBoundingClientRect();
	const scroller = get('scroller').getBoundingClientRect();
	return box.top >= scroller.top - 1 && box.bottom <= scroller.bottom + 1;
}

async function render(initial: string | null = null): Promise<Fixture> {
	const fixture = TestBed.createComponent(ScrollHost);
	fixture.componentInstance.initial.set(initial);
	await settle(fixture);
	return fixture;
}

async function opened(fixture: Fixture): Promise<void> {
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(item(0).checkVisibility()).toBe(true);
	});
	await settle(fixture);
}

async function openWithKeyboard(fixture: Fixture): Promise<number> {
	get('trigger').focus();
	await userEvent.keyboard('{ArrowDown}');
	await opened(fixture);
	await until(fixture, () => {
		expect(highlighted()).not.toBe(-1);
	});
	return highlighted();
}

async function navigateTo(fixture: Fixture, from: number, to: number): Promise<void> {
	const key = to > from ? '{ArrowDown}' : '{ArrowUp}';
	for (let step = 0; step < Math.abs(to - from); step += 1) await userEvent.keyboard(key);
	await until(fixture, () => {
		expect(highlighted()).toBe(to);
	});
}

describe('popupListConformanceTests: select scrolling', () => {
	it('does not scroll the list when hovering a partially visible item at either edge [sel-470]', async () => {
		const fixture = await render();
		await userEvent.click(get('trigger'));
		await opened(fixture);
		const scroller = get('scroller');
		expect(scroller.scrollTop).toBe(0);

		await userEvent.hover(item(3), { position: { x: 10, y: 5 } });
		await until(fixture, () => {
			expect(highlighted()).toBe(3);
		});
		await settle(fixture);
		expect(scroller.scrollTop).toBe(0);

		scroller.scrollTop = 45;
		await settle(fixture);
		await userEvent.hover(item(1), { position: { x: 10, y: 25 } });
		await until(fixture, () => {
			expect(highlighted()).toBe(1);
		});
		await settle(fixture);
		expect(scroller.scrollTop).toBe(45);
	});

	it('reveals and highlights the selected item when opening [sel-480]', async () => {
		const fixture = await render('Item 8');
		await userEvent.click(get('trigger'));
		await opened(fixture);

		await until(fixture, () => {
			expect(fullyVisible(item(8))).toBe(true);
		});
		await until(fixture, () => {
			expect(highlighted()).toBe(8);
		});
	});

	it('scrolls the last and first items into view with End and Home [sel-487]', async () => {
		const fixture = await render();
		await openWithKeyboard(fixture);

		await userEvent.keyboard('{End}');
		await until(fixture, () => {
			expect(fullyVisible(item(ITEMS.length - 1))).toBe(true);
		});

		await userEvent.keyboard('{Home}');
		await until(fixture, () => {
			expect(fullyVisible(item(0))).toBe(true);
		});
	});

	it('scrolls the highlighted item into view in both directions, only as far as needed [sel-489]', async () => {
		const fixture = await render();
		const start = await openWithKeyboard(fixture);
		const scroller = get('scroller');

		await navigateTo(fixture, start, 8);
		await until(fixture, () => {
			expect(fullyVisible(item(8))).toBe(true);
		});

		const scrollTop = scroller.scrollTop;
		await navigateTo(fixture, 8, 7);
		await settle(fixture);
		expect(scroller.scrollTop).toBe(scrollTop);

		await navigateTo(fixture, 7, 9);
		await until(fixture, () => {
			expect(fullyVisible(item(9))).toBe(true);
		});
		expect(scroller.scrollTop - scrollTop).toBeLessThanOrEqual(ITEM_HEIGHT + 1);

		await navigateTo(fixture, 9, 2);
		await until(fixture, () => {
			expect(fullyVisible(item(2))).toBe(true);
		});
	});

	it('reveals an item reached by typing its label [sel-490]', async () => {
		const fixture = await render();
		await openWithKeyboard(fixture);

		await userEvent.keyboard('Item 9');

		await until(fixture, () => {
			expect(highlighted()).toBe(9);
		});
		await until(fixture, () => {
			expect(fullyVisible(item(9))).toBe(true);
		});
	});
});
