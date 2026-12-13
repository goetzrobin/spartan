import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { BrnTabsImports } from '../index';
import { find, get, mount, settle, tabs } from './brn-tabs-testing.test';

const VARIABLES = ['left', 'right', 'top', 'bottom', 'width', 'height'] as const;

const STYLED_INDICATOR_CSS = `
	[data-testid="bubble"] {
		position: absolute;
		top: 0;
		left: 0;
		width: var(--active-tab-width);
		height: var(--active-tab-height);
		transform: translate(var(--active-tab-left), var(--active-tab-top));
	}
`;

const STYLED = document.createElement('style');
STYLED.textContent = STYLED_INDICATOR_CSS;

function styleIndicator(): void {
	document.head.append(STYLED);
}

function tabAt(index: number): HTMLElement {
	const tab = tabs()[index];
	if (tab === undefined) throw new Error(`no tab at ${index}`);
	return tab;
}

function selectedTab(): HTMLElement {
	const tab = tabs().find((candidate) => candidate.getAttribute('aria-selected') === 'true');
	if (tab === undefined) throw new Error('no selected tab');
	return tab;
}

function tabList(): HTMLElement {
	const list = document.querySelector<HTMLElement>('[role="tablist"]');
	if (list === null) throw new Error('no tab list');
	return list;
}

function cssDimensions(element: HTMLElement): { width: number; height: number } {
	const css = getComputedStyle(element);
	const width = Number.parseFloat(css.width) || 0;
	const height = Number.parseFloat(css.height) || 0;
	if (Math.round(width) !== element.offsetWidth || Math.round(height) !== element.offsetHeight) {
		return { width: element.offsetWidth, height: element.offsetHeight };
	}
	return { width, height };
}

function variable(bubble: HTMLElement, name: (typeof VARIABLES)[number]): string {
	return getComputedStyle(bubble).getPropertyValue(`--active-tab-${name}`);
}

function expectSize(actual: string, expected: number): void {
	expect(actual).toMatch(/px$/);
	const actualNumber = Number.parseFloat(actual);
	expect(Math.abs(actualNumber - expected)).toBeLessThanOrEqual(0.01);
}

function expectBubblePositionVariables(bubble: HTMLElement, list: HTMLElement, activeTab: HTMLElement): void {
	const tabRect = activeTab.getBoundingClientRect();
	const listRect = list.getBoundingClientRect();
	const { width: tabWidth, height: tabHeight } = cssDimensions(activeTab);
	const { width: listWidth, height: listHeight } = cssDimensions(list);
	const scaleX = listWidth > 0 ? listRect.width / listWidth : 1;
	const scaleY = listHeight > 0 ? listRect.height / listHeight : 1;

	const relativeLeft = (tabRect.left - listRect.left) / scaleX + list.scrollLeft - list.clientLeft;
	const relativeTop = (tabRect.top - listRect.top) / scaleY + list.scrollTop - list.clientTop;
	const relativeRight = list.scrollWidth - relativeLeft - tabWidth;
	const relativeBottom = list.scrollHeight - relativeTop - tabHeight;

	expectSize(variable(bubble, 'left'), relativeLeft);
	expectSize(variable(bubble, 'right'), relativeRight);
	expectSize(variable(bubble, 'top'), relativeTop);
	expectSize(variable(bubble, 'bottom'), relativeBottom);
	expectSize(variable(bubble, 'width'), tabWidth);
	expectSize(variable(bubble, 'height'), tabHeight);
}

async function eventually(fixture: ComponentFixture<unknown>, assertion: () => void): Promise<void> {
	await vi.waitFor(
		async () => {
			await settle(fixture);
			assertion();
		},
		{ timeout: 3000, interval: 20 },
	);
}

async function bubbleOverlapsActiveTab(
	fixture: ComponentFixture<unknown>,
	bubble: HTMLElement,
	activeTab: HTMLElement,
): Promise<void> {
	for (const edge of ['left', 'top', 'right', 'bottom'] as const) {
		await eventually(fixture, () => {
			const bubbleRect = bubble.getBoundingClientRect();
			const tabRect = activeTab.getBoundingClientRect();
			expect(Math.abs(bubbleRect[edge] - tabRect[edge])).toBeLessThanOrEqual(1);
		});
	}
}

function frames(count: number): Promise<void> {
	return new Promise((resolve) => {
		const step = (left: number): void => {
			if (left === 0) resolve();
			else requestAnimationFrame(() => step(left - 1));
		};
		step(count);
	});
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs value="missing" #root="brnTabs">
			<div brnTabsList>
				<button brnTabsTrigger value="one">One</button>
				<span brnTabsIndicator data-testid="bubble"></span>
			</div>
		</div>
		<output data-testid="box">{{ root.machine().box === null ? 'null' : 'measured' }}</output>
	`,
})
class Missing {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="null">
			<div brnTabsList>
				<button brnTabsTrigger [value]="1">One</button>
				<span brnTabsIndicator data-testid="bubble"></span>
			</div>
		</div>
	`,
})
class NoneActive {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="value()">
			<div brnTabsList>
				<button brnTabsTrigger [value]="1">One</button>
				<button brnTabsTrigger [value]="2">Two</button>
				<button brnTabsTrigger [value]="3">Three</button>
				<span brnTabsIndicator data-testid="bubble"></span>
			</div>
		</div>
	`,
})
class Plain {
	public readonly value = signal(2);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="1" [style.width.px]="width()">
			<div brnTabsList style="display: flex">
				<button brnTabsTrigger [value]="1" style="flex: 1 1 auto">One</button>
				<button brnTabsTrigger [value]="2" style="flex: 1 1 auto">Two</button>
				<span brnTabsIndicator data-testid="bubble"></span>
			</div>
		</div>
	`,
})
class Resized {
	public readonly width = signal(400);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="transform: scale(1.5)">
			<div brnTabs [value]="3">
				<div
					brnTabsList
					data-testid="tab-list"
					style="width: 240px; display: flex; gap: 8px; overflow-x: auto; border: 6px solid black; padding: 4px"
				>
					<button brnTabsTrigger [value]="1" style="flex: 0 0 120px">One</button>
					<button brnTabsTrigger [value]="2" style="flex: 0 0 120px">Two</button>
					<button brnTabsTrigger [value]="3" style="flex: 0 0 120px">Three</button>
					<button brnTabsTrigger [value]="4" style="flex: 0 0 120px">Four</button>
					<button brnTabsTrigger [value]="5" style="flex: 0 0 120px">Five</button>
					<span brnTabsIndicator data-testid="bubble"></span>
				</div>
			</div>
		</div>
	`,
})
class ScaledScrolled {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="3">
			<div brnTabsList style="display: flex; position: relative">
				<div data-testid="scroller" style="display: flex; width: 200px; overflow-x: auto">
					<button brnTabsTrigger [value]="1" style="width: 80px; height: 32px; flex-shrink: 0">One</button>
					<button brnTabsTrigger [value]="2" style="width: 80px; height: 32px; flex-shrink: 0">Two</button>
					<button brnTabsTrigger [value]="3" style="width: 80px; height: 32px; flex-shrink: 0">Three</button>
				</div>
				<span brnTabsIndicator data-testid="bubble"></span>
			</div>
		</div>
	`,
})
class InnerScroller {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [style]="wrapperStyle()">
			<div brnTabs [value]="3">
				<div brnTabsList [style]="listStyle()">
					<button brnTabsTrigger [value]="1" style="width: 80px; height: 32px">One</button>
					<button brnTabsTrigger [value]="2" style="width: 80px; height: 32px">Two</button>
					<button brnTabsTrigger [value]="3" [style]="'width: 80px; height: 32px;' + activeStyle()">Three</button>
					<span brnTabsIndicator data-testid="bubble"></span>
				</div>
			</div>
		</div>
	`,
})
class Transformed {
	public readonly wrapperStyle = signal('');
	public readonly listStyle = signal('display: flex; position: relative');
	public readonly activeStyle = signal('');
}

function transformed(wrapperStyle: string, listStyle?: string): Promise<ComponentFixture<Transformed>> {
	styleIndicator();
	return mount(Transformed, (host) => {
		host.wrapperStyle.set(wrapperStyle);
		if (listStyle !== undefined) host.listStyle.set(listStyle);
	});
}

function ownTransform(activeStyle: string): Promise<ComponentFixture<Transformed>> {
	styleIndicator();
	return mount(Transformed, (host) => {
		host.activeStyle.set(activeStyle);
	});
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="2">
			<div brnTabsList data-testid="tab-list" style="width: 300px; display: flex; overflow: hidden">
				<button brnTabsTrigger [value]="1" data-testid="first-tab" style="width: 100px; flex-shrink: 0">One</button>
				<button brnTabsTrigger [value]="2" style="width: 100px; flex-shrink: 0">Two</button>
				<button brnTabsTrigger [value]="3" style="width: 100px; flex-shrink: 0">Three</button>
				<span brnTabsIndicator data-testid="bubble-1"></span>
				@if (second()) {
					<span brnTabsIndicator data-testid="bubble-2"></span>
				}
			</div>
		</div>
	`,
})
class OtherResizes {
	public readonly second = signal(false);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="2">
			<div brnTabsList data-testid="tab-list" style="width: 300px; display: flex; overflow: hidden">
				@if (asAnchor()) {
					<a brnTabsTrigger [value]="1" data-testid="first-tab" href="#one" style="width: 100px; flex-shrink: 0">One</a>
				} @else {
					<button brnTabsTrigger [value]="1" data-testid="first-tab" style="width: 100px; flex-shrink: 0">One</button>
				}
				<button brnTabsTrigger [value]="2" style="width: 100px; flex-shrink: 0">Two</button>
				<span brnTabsIndicator data-testid="bubble"></span>
			</div>
		</div>
	`,
})
class Swapped {
	public readonly asAnchor = signal(false);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="transform: scale(0)">
			<div brnTabs [value]="2">
				<div
					brnTabsList
					data-testid="tab-list"
					style="position: relative; width: 300px; display: flex; overflow: hidden"
				>
					<button brnTabsTrigger [value]="1" style="width: 100px; flex-shrink: 0">One</button>
					<button brnTabsTrigger [value]="2" style="width: 100px; flex-shrink: 0">Two</button>
					<span brnTabsIndicator data-testid="bubble"></span>
				</div>
			</div>
		</div>
	`,
})
class ScaledToZero {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="2">
			<div brnTabsList data-testid="tab-list" style="width: 320px; display: flex; overflow: hidden">
				@if (insertedTabWidth() !== null) {
					<button
						brnTabsTrigger
						[value]="0"
						data-testid="inserted-tab"
						style="flex-shrink: 0"
						[style.width.px]="insertedTabWidth()"
					>
						Inserted
					</button>
				}
				<button brnTabsTrigger [value]="1" style="width: 100px; flex-shrink: 0">One</button>
				<button brnTabsTrigger [value]="2" style="width: 100px; flex-shrink: 0">Two</button>
				<button brnTabsTrigger [value]="3" style="width: 100px; flex-shrink: 0">Three</button>
				<span brnTabsIndicator data-testid="bubble"></span>
			</div>
		</div>
	`,
})
class Inserted {
	public readonly insertedTabWidth = signal<number | null>(null);
}

describe('Base UI <Tabs.Indicator />', () => {
	it('exposes null active tab state when the selected value has no matching tab [tab-2]', async () => {
		await mount(Missing);
		const bubble = get('bubble');

		expect(get('box').textContent).toBe('null');
		for (const name of VARIABLES) expect(variable(bubble, name)).toBe('');
		expect(bubble).toHaveAttribute('hidden');
	});

	describe('rendering', () => {
		afterEach(() => {
			STYLED.remove();
		});

		it('should not render when no tab is active [tab-3]', async () => {
			await mount(NoneActive);
			const bubble = find('bubble');

			expect(bubble).not.toBe(null);
			expect(bubble).toHaveAttribute('hidden');
			expect(bubble).not.toBeVisible();
			expect(bubble?.getBoundingClientRect().width).toBe(0);
			for (const name of VARIABLES) expect(bubble?.style.getPropertyValue(`--active-tab-${name}`)).toBe('');
		});

		it('should set CSS variables corresponding to the active tab [tab-4]', async () => {
			const fixture = await mount(Plain);
			const bubble = get('bubble');
			const activeTab = tabAt(1);

			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble, tabList(), activeTab);
			});
			expect(bubble).not.toHaveAttribute('hidden');
		});

		it('should update the position and movement variables when the active tab changes [tab-5]', async () => {
			const fixture = await mount(Plain);

			fixture.componentInstance.value.set(3);
			await settle(fixture);

			const bubble = get('bubble');
			expectBubblePositionVariables(bubble, tabList(), tabAt(2));
			expect(bubble).toHaveAttribute('data-activation-direction', 'right');

			fixture.componentInstance.value.set(1);
			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble, tabList(), tabAt(0));
			});
			expect(bubble).toHaveAttribute('data-activation-direction', 'left');
		});

		it('should update the position variables when the tab list is resized [tab-6]', async () => {
			const fixture = await mount(Resized);
			const bubble = get('bubble');
			const activeTab = tabAt(0);

			expectBubblePositionVariables(bubble, tabList(), activeTab);
			const before = variable(bubble, 'width');

			fixture.componentInstance.width.set(800);

			await eventually(fixture, () => {
				expect(tabList().offsetWidth).toBe(800);
				expectBubblePositionVariables(bubble, tabList(), activeTab);
			});
			expect(variable(bubble, 'width')).not.toBe(before);
		});

		it('should account for scroll and border when the tab list is transformed [tab-7]', async () => {
			const fixture = await mount(ScaledScrolled);
			const bubble = get('bubble');
			const list = get('tab-list');
			const activeTab = tabAt(2);

			list.scrollLeft = 80;

			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble, list, activeTab);
			});
			expect(list.scrollLeft).toBe(80);
			expectSize(variable(bubble, 'left'), 260);
		});

		it('accounts for a scrolled container between the tab list and the active tab [tab-8]', async () => {
			styleIndicator();
			const fixture = await mount(InnerScroller);
			const scroller = get('scroller');
			const bubble = get('bubble');
			const activeTab = tabAt(2);

			scroller.scrollLeft = 40;
			activeTab.style.width = '84px';

			await eventually(fixture, () => {
				expectSize(variable(bubble, 'width'), 84);
			});
			expect(scroller.scrollLeft).toBeGreaterThan(0);
			await bubbleOverlapsActiveTab(fixture, bubble, activeTab);
		});

		it('overlays the active tab when an ancestor has a 2D rotation [tab-9]', async () => {
			const fixture = await transformed('transform: rotate(40deg)');
			const bubble = get('bubble');

			await bubbleOverlapsActiveTab(fixture, bubble, tabAt(2));
			expect(bubble).not.toHaveAttribute('hidden');
		});

		it('overlays the active tab when an ancestor has a size-preserving flip [tab-10]', async () => {
			const fixture = await transformed('transform: scaleX(-1)');
			const bubble = get('bubble');

			await bubbleOverlapsActiveTab(fixture, bubble, tabAt(2));
			expect(bubble).not.toHaveAttribute('hidden');
		});

		it('sets transformed offsets relative to the tab list when the list is not the offset parent [tab-11]', async () => {
			const fixture = await transformed(
				'position: relative; transform: rotate(40deg)',
				'display: flex; margin-left: 40px',
			);
			const bubble = get('bubble');

			await eventually(fixture, () => {
				expectSize(variable(bubble, 'left'), 160);
			});
			await eventually(fixture, () => {
				expectSize(variable(bubble, 'top'), 0);
			});
		});

		it('overlays the active tab when an ancestor uses the rotate longhand [tab-12]', async () => {
			const fixture = await transformed('rotate: 40deg');
			const bubble = get('bubble');

			await bubbleOverlapsActiveTab(fixture, bubble, tabAt(2));
			expect(bubble).not.toHaveAttribute('hidden');
		});

		it('overlays the active tab when an ancestor uses a flipping scale longhand [tab-13]', async () => {
			const fixture = await transformed('scale: -1 1');
			const bubble = get('bubble');

			await bubbleOverlapsActiveTab(fixture, bubble, tabAt(2));
			expect(bubble).not.toHaveAttribute('hidden');
		});

		it('overlays the active tab when an ancestor has a 3D rotation (#4837) [tab-14]', async () => {
			const fixture = await transformed('transform: perspective(600px) rotateY(35deg)');
			const bubble = get('bubble');

			await bubbleOverlapsActiveTab(fixture, bubble, tabAt(2));
			expect(bubble).not.toHaveAttribute('hidden');
		});

		it('follows the active tab when it has its own transform translation [tab-15]', async () => {
			const fixture = await ownTransform('transform: translateX(12px) translateY(4px)');
			const bubble = get('bubble');

			await bubbleOverlapsActiveTab(fixture, bubble, tabAt(2));
			expectSize(variable(bubble, 'left'), 172);
			expectSize(variable(bubble, 'top'), 4);
		});

		it('follows the active tab when it uses the translate longhand [tab-16]', async () => {
			const fixture = await ownTransform('translate: 12px 4px');
			const bubble = get('bubble');

			await bubbleOverlapsActiveTab(fixture, bubble, tabAt(2));
			expectSize(variable(bubble, 'left'), 172);
			expectSize(variable(bubble, 'top'), 4);
		});

		it('follows the active tab when the translate longhand uses percentages [tab-17]', async () => {
			const fixture = await ownTransform('translate: 50% 25%');
			const bubble = get('bubble');

			await bubbleOverlapsActiveTab(fixture, bubble, tabAt(2));
			expectSize(variable(bubble, 'left'), 200);
			expectSize(variable(bubble, 'top'), 8);
		});

		it('updates position when a different tab resizes [tab-18]', async () => {
			const fixture = await mount(OtherResizes);
			const bubble = get('bubble-1');
			const list = get('tab-list');
			const firstTab = get('first-tab');
			const activeTab = tabAt(1);

			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble, list, activeTab);
			});
			expectSize(variable(bubble, 'left'), 100);

			firstTab.setAttribute('style', 'width: 140px; flex-shrink: 0;');

			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble, list, activeTab);
			});
			expectSize(variable(bubble, 'left'), 140);
		});

		it('keeps observing a tab whose rendered element type changes [tab-19]', async () => {
			const fixture = await mount(Swapped);
			const bubble = get('bubble');
			const list = get('tab-list');
			const activeTab = tabAt(1);

			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble, list, activeTab);
			});

			fixture.componentInstance.asAnchor.set(true);
			await settle(fixture);

			const swappedTab = get('first-tab');
			expect(swappedTab.tagName).toBe('A');
			expect(tabAt(1)).toBe(activeTab);

			await frames(2);
			await settle(fixture);

			swappedTab.setAttribute('style', 'width: 160px; flex-shrink: 0;');

			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble, list, activeTab);
			});
			expectSize(variable(bubble, 'left'), 160);
		});

		it('falls back to offset positions when the tab list is scaled to zero [tab-20]', async () => {
			const fixture = await mount(ScaledToZero);
			const bubble = get('bubble');
			const activeTab = tabAt(1);

			await eventually(fixture, () => {
				expectSize(variable(bubble, 'left'), activeTab.offsetLeft);
			});

			expect(activeTab.offsetLeft).toBe(100);
			expectSize(variable(bubble, 'top'), activeTab.offsetTop);
			expectSize(variable(bubble, 'width'), 100);
			expect(bubble).not.toHaveAttribute('hidden');
		});

		it('updates position when a new tab is inserted and then resized [tab-21]', async () => {
			const fixture = await mount(Inserted);
			const bubble = get('bubble');
			const list = get('tab-list');

			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble, list, selectedTab());
			});
			expectSize(variable(bubble, 'left'), 100);

			fixture.componentInstance.insertedTabWidth.set(60);
			await settle(fixture);

			const insertedTab = get('inserted-tab');

			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble, list, selectedTab());
			});
			expectSize(variable(bubble, 'left'), 160);

			insertedTab.setAttribute('style', 'width: 120px; flex-shrink: 0;');

			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble, list, selectedTab());
			});
			expectSize(variable(bubble, 'left'), 220);
		});

		it('updates all indicators when a different tab resizes [tab-22]', async () => {
			const fixture = await mount(OtherResizes, (host) => {
				host.second.set(true);
			});
			const bubble1 = get('bubble-1');
			const bubble2 = get('bubble-2');
			const list = get('tab-list');
			const firstTab = get('first-tab');
			const activeTab = tabAt(1);

			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble1, list, activeTab);
			});
			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble2, list, activeTab);
			});

			firstTab.setAttribute('style', 'width: 140px; flex-shrink: 0;');

			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble1, list, activeTab);
			});
			await eventually(fixture, () => {
				expectBubblePositionVariables(bubble2, list, activeTab);
			});
			expectSize(variable(bubble1, 'left'), 140);
			expectSize(variable(bubble2, 'left'), 140);
		});
	});
});
