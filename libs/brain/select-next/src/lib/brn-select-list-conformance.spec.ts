import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { find, get, settle, until } from './brn-select-testing.test';

const ITEMS = Array.from({ length: 12 }, (_, index) => `Item ${index}`);

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [defaultValue]="initial()" (valueChange)="changes.push($event)">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup" style="max-height: 100px; overflow-y: auto">
				@for (item of items(); track item) {
					<div
						brnSelectItem
						[value]="item"
						[disabled]="disabledItems().includes(item)"
						style="height: 30px"
						(click)="activated.push(item)"
					>
						<span brnSelectItemText>{{ item }}</span>
					</div>
				}
			</div>
		</div>
		<button data-testid="after" style="position: fixed; top: 300px; left: 200px">after</button>
	`,
})
class ListHost {
	public readonly initial = signal<string | null>(null);
	public readonly items = signal(ITEMS);
	public readonly disabledItems = signal<readonly string[]>([]);
	public readonly changes: unknown[] = [];
	public readonly activated: string[] = [];
}

type Fixture = ComponentFixture<ListHost>;

function options(): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
}

function highlightedIndex(): number {
	const highlighted = options().filter((item) => item.hasAttribute('data-highlighted'));
	if (highlighted.length > 1) {
		throw new Error(`Popup list conformance: ${highlighted.length} items are highlighted.`);
	}
	const first = highlighted[0];
	return first === undefined ? -1 : options().indexOf(first);
}

function focusOwner(): string {
	const active = document.activeElement;
	if (active === get('trigger')) return 'trigger';
	if (active === find('popup')) return 'popup';
	return active?.getAttribute('role') === 'option' ? 'item' : 'elsewhere';
}

function render(setup: (host: ListHost) => void = () => undefined): Fixture {
	const fixture = TestBed.createComponent(ListHost);
	setup(fixture.componentInstance);
	fixture.detectChanges();
	return fixture;
}

async function waitForOpen(fixture: Fixture): Promise<void> {
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
		expect(options().length).toBeGreaterThan(0);
	});
	await settle(fixture);
}

async function waitForClosed(fixture: Fixture): Promise<void> {
	await until(fixture, () => {
		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
	});
}

async function openWithMouse(fixture: Fixture): Promise<void> {
	await userEvent.click(get('trigger'));
	await waitForOpen(fixture);
}

async function openWithKeyboard(fixture: Fixture): Promise<number> {
	get('trigger').focus();
	await userEvent.keyboard('{ArrowDown}');
	await waitForOpen(fixture);
	await until(fixture, () => {
		expect(highlightedIndex()).not.toBe(-1);
	});
	return highlightedIndex();
}

async function expectHighlight(fixture: Fixture, index: number): Promise<void> {
	await until(fixture, () => {
		expect(highlightedIndex()).toBe(index);
	});
}

async function expectFocusOnItem(fixture: Fixture, index: number): Promise<void> {
	await until(fixture, () => {
		expect(document.activeElement).toBe(options()[index]);
	});
}

describe('popupListConformanceTests: select', () => {
	describe('pointer', () => {
		it('highlights and focuses the hovered item [sel-459]', async () => {
			const fixture = render();
			await openWithMouse(fixture);

			await userEvent.hover(options()[2] as HTMLElement);

			await expectHighlight(fixture, 2);
			await expectFocusOnItem(fixture, 2);
		});

		it('clears the highlight when the pointer leaves the list without leaving focus on an item [sel-460]', async () => {
			const fixture = render();
			await openWithMouse(fixture);
			await userEvent.hover(options()[1] as HTMLElement);
			await expectHighlight(fixture, 1);

			await userEvent.hover(get('after'), { force: true });

			await expectHighlight(fixture, -1);
			await until(fixture, () => {
				expect(focusOwner()).toBe('popup');
			});
			await userEvent.keyboard('{Enter}');
			await settle(fixture);
			expect(fixture.componentInstance.activated).toEqual([]);
			expect(fixture.componentInstance.changes).toEqual([]);
		});

		it('continues keyboard navigation from the hovered item [sel-461]', async () => {
			const fixture = render();
			await openWithMouse(fixture);
			await userEvent.hover(options()[4] as HTMLElement);
			await expectHighlight(fixture, 4);

			await userEvent.keyboard('{ArrowDown}');

			await expectHighlight(fixture, 5);
			await expectFocusOnItem(fixture, 5);
		});

		it('activates the hovered item with Enter [sel-462]', async () => {
			const fixture = render();
			await openWithMouse(fixture);
			await userEvent.hover(options()[6] as HTMLElement);
			await expectFocusOnItem(fixture, 6);

			await userEvent.keyboard('{Enter}');

			await waitForClosed(fixture);
			expect(fixture.componentInstance.activated).toEqual([ITEMS[6]]);
			expect(fixture.componentInstance.changes).toEqual([ITEMS[6]]);
		});

		it('keeps the highlight when a touch scroll starts on the highlighted item [sel-464]', async () => {
			const fixture = render();
			await openWithMouse(fixture);
			await userEvent.hover(options()[2] as HTMLElement);
			await expectHighlight(fixture, 2);

			const touched = options()[2] as HTMLElement;
			touched.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
			touched.dispatchEvent(new PointerEvent('pointercancel', { pointerType: 'touch', bubbles: true }));
			touched.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'touch', relatedTarget: get('after') }));
			await settle(fixture);

			expect(highlightedIndex()).toBe(2);
		});

		it('keeps the highlight when the pointer moves straight onto content inside another item [sel-465]', async () => {
			const fixture = render();
			await openWithMouse(fixture);
			await userEvent.hover(options()[1] as HTMLElement);
			await expectHighlight(fixture, 1);

			const nextItemContent = options()[2]?.firstElementChild;
			expect(nextItemContent).toBeInstanceOf(HTMLElement);
			(options()[1] as HTMLElement).dispatchEvent(
				new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: nextItemContent }),
			);
			await settle(fixture);

			expect(highlightedIndex()).toBe(1);
		});

		it('clears the highlight when the pointer leaves an item to outside the document [sel-466]', async () => {
			const fixture = render();
			await openWithMouse(fixture);
			await userEvent.hover(options()[1] as HTMLElement);
			await expectHighlight(fixture, 1);

			(options()[1] as HTMLElement).dispatchEvent(
				new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: null }),
			);
			await settle(fixture);

			expect(highlightedIndex()).toBe(-1);
		});

		it('keeps the keyboard highlight while the list scrolls under a resting pointer [sel-469]', async () => {
			const fixture = render();
			await openWithMouse(fixture);
			await userEvent.hover(options()[1] as HTMLElement);
			await expectHighlight(fixture, 1);

			for (let moved = 1; moved < 9; moved++) await userEvent.keyboard('{ArrowDown}');
			await expectHighlight(fixture, 9);
			await settle(fixture);

			expect(highlightedIndex()).toBe(9);
		});

		it('does not activate a disabled item [sel-467]', async () => {
			const fixture = render((host) => host.disabledItems.set([ITEMS[1] as string]));
			const host = fixture.componentInstance;
			await openWithMouse(fixture);
			expect(options()[1]?.getAttribute('aria-disabled')).toBe('true');

			await userEvent.hover(options()[1] as HTMLElement);
			await userEvent.keyboard('{Enter}');
			await settle(fixture);

			expect(host.activated).toEqual([]);
			expect(host.changes).toEqual([]);

			await userEvent.click(options()[1] as HTMLElement, { force: true });
			await settle(fixture);

			expect(host.activated).toEqual([]);
			expect(host.changes).toEqual([]);
			expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
			expect(options()[1]?.hasAttribute('data-selected')).toBe(false);

			await userEvent.click(options()[2] as HTMLElement);
			expect(host.activated).toEqual([ITEMS[2]]);
			expect(host.changes).toEqual([ITEMS[2]]);
		});

		it('stops the click of an item that is disabled after it rendered, and takes it again once enabled', async () => {
			const fixture = render();
			const host = fixture.componentInstance;
			await openWithMouse(fixture);
			expect(options()[1]?.hasAttribute('aria-disabled')).toBe(false);

			host.disabledItems.set([ITEMS[1] as string]);
			await settle(fixture);
			expect(options()[1]?.getAttribute('aria-disabled')).toBe('true');
			expect(options()[1]?.hasAttribute('data-disabled')).toBe(true);

			await userEvent.click(options()[1] as HTMLElement, { force: true });
			await settle(fixture);
			expect(host.activated).toEqual([]);
			expect(host.changes).toEqual([]);

			host.disabledItems.set([]);
			await settle(fixture);
			expect(options()[1]?.hasAttribute('aria-disabled')).toBe(false);

			await userEvent.click(options()[1] as HTMLElement);
			expect(host.activated).toEqual([ITEMS[1]]);
			expect(host.changes).toEqual([ITEMS[1]]);
		});
	});

	describe('opening', () => {
		it('starts without a highlight after a pointer opening [sel-471]', async () => {
			const fixture = render();
			await openWithMouse(fixture);

			await expectHighlight(fixture, -1);
			expect(focusOwner()).toBe('popup');

			await userEvent.keyboard('{ArrowDown}');
			await expectHighlight(fixture, 0);
			await expectFocusOnItem(fixture, 0);
		});

		it('opens on the first item with ArrowDown [sel-472]', async () => {
			const fixture = render();
			get('trigger').focus();

			await userEvent.keyboard('{ArrowDown}');
			await waitForOpen(fixture);

			await expectHighlight(fixture, 0);
			await expectFocusOnItem(fixture, 0);
		});

		it('opens on the last item with ArrowUp [sel-473]', async () => {
			const fixture = render();
			get('trigger').focus();

			await userEvent.keyboard('{ArrowUp}');
			await waitForOpen(fixture);

			await expectHighlight(fixture, ITEMS.length - 1);
			await expectFocusOnItem(fixture, ITEMS.length - 1);
		});

		it('scrolls the last item into view when opening with ArrowUp [sel-474]', async () => {
			const fixture = render();
			get('trigger').focus();

			await userEvent.keyboard('{ArrowUp}');
			await waitForOpen(fixture);

			await until(fixture, () => {
				const itemRect = (options()[ITEMS.length - 1] as HTMLElement).getBoundingClientRect();
				const scrollerRect = get('popup').getBoundingClientRect();
				expect(itemRect.top >= scrollerRect.top - 1 && itemRect.bottom <= scrollerRect.bottom + 1).toBe(true);
			});
		});

		it('starts fresh when reopened after Escape [sel-477]', async () => {
			const fixture = render();
			await openWithKeyboard(fixture);
			for (let moved = 0; moved < 7; moved++) await userEvent.keyboard('{ArrowDown}');
			await expectHighlight(fixture, 7);
			await userEvent.keyboard('{Escape}');
			await waitForClosed(fixture);

			await openWithMouse(fixture);

			await expectHighlight(fixture, -1);
		});

		it.each(['{ArrowDown}', '{ArrowUp}'])('opens on the selected item with %s [sel-478]', async (key) => {
			const fixture = render((host) => host.initial.set(ITEMS[8] ?? null));
			get('trigger').focus();

			await userEvent.keyboard(key);
			await waitForOpen(fixture);

			await expectHighlight(fixture, 8);
		});

		it('marks only the selected item as selected [sel-479]', async () => {
			const fixture = render((host) => host.initial.set(ITEMS[8] ?? null));
			await openWithMouse(fixture);

			expect(options()[8]?.getAttribute('aria-selected')).toBe('true');
			expect(options()[2]?.getAttribute('aria-selected')).toBe('false');
		});
	});

	describe('keyboard', () => {
		it.each(['{Enter}', ' '])('activates the highlighted item once with %s [sel-483]', async (key) => {
			const fixture = render();
			const start = await openWithKeyboard(fixture);
			await userEvent.keyboard('{ArrowDown}');
			await expectFocusOnItem(fixture, start + 1);

			await userEvent.keyboard(key);

			await waitForClosed(fixture);
			expect(fixture.componentInstance.activated).toEqual([ITEMS[start + 1]]);
			expect(fixture.componentInstance.changes).toEqual([ITEMS[start + 1]]);
			await until(fixture, () => {
				expect(document.activeElement).toBe(get('trigger'));
			});
		});

		it('moves the highlight one item at a time with the arrow keys [sel-481]', async () => {
			const fixture = render();
			const start = await openWithKeyboard(fixture);

			await userEvent.keyboard('{ArrowDown}');
			await expectHighlight(fixture, start + 1);

			await userEvent.keyboard('{ArrowUp}');
			await expectHighlight(fixture, start);
		});

		it('stops on a disabled item while navigating [sel-485]', async () => {
			const fixture = render((host) => host.disabledItems.set([ITEMS[2] ?? '']));
			const start = await openWithKeyboard(fixture);
			expect(start).toBe(0);

			await userEvent.keyboard('{ArrowDown}');
			await expectHighlight(fixture, 1);
			await userEvent.keyboard('{ArrowDown}');
			await expectHighlight(fixture, 2);

			await userEvent.keyboard('{ArrowUp}');
			await expectHighlight(fixture, 1);
		});

		it('moves the highlight to the last and first items with End and Home [sel-486]', async () => {
			const fixture = render();
			await openWithKeyboard(fixture);

			await userEvent.keyboard('{End}');
			await expectHighlight(fixture, ITEMS.length - 1);

			await userEvent.keyboard('{Home}');
			await expectHighlight(fixture, 0);
		});
	});

	describe('list boundaries', () => {
		it('stops past the first item [sel-493]', async () => {
			const fixture = render();
			const start = await openWithKeyboard(fixture);
			expect(start).toBe(0);

			await userEvent.keyboard('{ArrowUp}');

			await expectHighlight(fixture, 0);
		});

		it('stops past the last item [sel-494]', async () => {
			const fixture = render();
			get('trigger').focus();
			await userEvent.keyboard('{ArrowUp}');
			await waitForOpen(fixture);
			await expectHighlight(fixture, ITEMS.length - 1);

			await userEvent.keyboard('{ArrowDown}');
			await settle(fixture);

			await expectHighlight(fixture, ITEMS.length - 1);
		});

		it('keeps a single item reachable [sel-496]', async () => {
			const fixture = render((host) => host.items.set([ITEMS[0] ?? '']));
			await openWithKeyboard(fixture);

			await userEvent.keyboard('{ArrowDown}');
			await expectHighlight(fixture, 0);

			await userEvent.keyboard('{Enter}');
			await waitForClosed(fixture);
			expect(fixture.componentInstance.activated).toEqual([ITEMS[0]]);
		});
	});

	describe('dismissal', () => {
		it('closes on Tab without committing, and moves focus past the trigger [sel-500]', async () => {
			const fixture = render();
			const start = await openWithKeyboard(fixture);
			await userEvent.keyboard('{ArrowDown}');
			await expectHighlight(fixture, start + 1);

			await userEvent.keyboard('{Tab}');

			await waitForClosed(fixture);
			await until(fixture, () => {
				expect(document.activeElement).toBe(get('after'));
			});
			expect(fixture.componentInstance.activated).toEqual([]);
			expect(fixture.componentInstance.changes).toEqual([]);
		});

		it('closes on Shift+Tab without committing, and moves focus to the element before the popup [sel-501]', async () => {
			const fixture = render();
			const start = await openWithKeyboard(fixture);
			await userEvent.keyboard('{ArrowDown}');
			await expectHighlight(fixture, start + 1);

			await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

			await waitForClosed(fixture);
			await until(fixture, () => {
				expect(document.activeElement).toBe(get('trigger'));
			});
			expect(fixture.componentInstance.activated).toEqual([]);
			expect(fixture.componentInstance.changes).toEqual([]);
		});
	});
});
