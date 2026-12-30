import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until } from './brn-select-testing.test';

const ITEMS = Array.from({ length: 30 }, (_, index) => `Item ${index}`);

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [style]="place()">
			<div brnSelect [defaultValue]="value()">
				<button brnSelectTrigger data-testid="trigger" style="height: 30px"><brn-select-value /></button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup" [style.max-height.px]="height()">
					@for (item of _items; track item) {
						<div brnSelectItem [value]="item" style="height: 30px" [attr.data-testid]="item">
							<span brnSelectItemText>{{ item }}</span>
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
class EdgesHost {
	public readonly place = input.required<string>();
	public readonly value = input.required<string>();
	public readonly height = input.required<number>();
	protected readonly _items = ITEMS;
}

function positioner(): HTMLElement {
	const element = get('popup').closest<HTMLElement>('[data-brn-popover-positioner]');
	if (element === null) throw new Error('the popup has no positioner');
	return element;
}

async function highlighted(fixture: ComponentFixture<unknown>, item: string): Promise<void> {
	await until(fixture, () => {
		expect(get(item)).toHaveAttribute('data-highlighted');
	});
	await settle(fixture);
}

async function shown(place: string, value: string, height: number): Promise<ComponentFixture<EdgesHost>> {
	const fixture = TestBed.createComponent(EdgesHost);
	fixture.componentRef.setInput('place', place);
	fixture.componentRef.setInput('value', value);
	fixture.componentRef.setInput('height', height);
	await settle(fixture);
	return fixture;
}

describe('item-aligned popup interaction', () => {
	it('does not move the popup or its list when hovering items at its edges [sel-349]', async () => {
		const fixture = await shown('padding-top: 240px', 'Item 15', 200);
		await userEvent.click(get('trigger'));
		await highlighted(fixture, 'Item 15');
		expect(positioner()).toHaveAttribute('data-side', 'none');

		const popup = get('popup');
		const geometry = () => {
			const { top, height } = popup.getBoundingClientRect();
			return { top, height, scrollTop: popup.scrollTop };
		};
		const before = geometry();
		const edge = popup.getBoundingClientRect();
		const visible = ITEMS.filter((item) => {
			const box = get(item).getBoundingClientRect();
			return box.bottom > edge.top && box.top < edge.bottom;
		});
		const [first = ''] = visible;
		const last = visible.at(-1) ?? '';
		expect(visible.length).toBeGreaterThan(2);
		expect(before.scrollTop).toBeGreaterThan(0);

		for (const item of [last, first]) {
			const box = get(item).getBoundingClientRect();
			const y = (Math.max(box.top, edge.top) + Math.min(box.bottom, edge.bottom)) / 2 - box.top;
			await userEvent.hover(get(item), { position: { x: box.width / 2, y }, force: true });
			await highlighted(fixture, item);
			expect(geometry()).toEqual(before);
		}
	});

	it('keeps the highlighted item visible while keyboard navigation grows the popup [sel-350]', async () => {
		const fixture = await shown('position: fixed; left: 20px; bottom: 160px', 'Item 1', 400);
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await highlighted(fixture, 'Item 1');
		expect(positioner()).toHaveAttribute('data-side', 'none');
		const initial = positioner().getBoundingClientRect().height;
		const inside = (item: string): boolean => {
			const popup = get('popup').getBoundingClientRect();
			const box = get(item).getBoundingClientRect();
			return box.top >= popup.top - 1 && box.bottom <= popup.bottom + 1;
		};
		const navigate = async (from: number, to: number): Promise<void> => {
			await userEvent.keyboard('{ArrowDown}'.repeat(to - from));
			await highlighted(fixture, `Item ${to}`);
		};

		await navigate(1, 9);
		expect(positioner().getBoundingClientRect().height).toBeGreaterThan(initial);
		expect(inside('Item 0')).toBe(true);
		expect(inside('Item 9')).toBe(true);

		await navigate(9, 25);
		expect(positioner().getBoundingClientRect().height).toBeGreaterThan(initial + 100);
		expect(inside('Item 25')).toBe(true);
	});
});
