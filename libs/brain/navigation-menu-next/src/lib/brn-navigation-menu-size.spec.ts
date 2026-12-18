import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnSideSetting } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, get, settle, visible } from './brn-navigation-menu-testing.test';

const fadingStyle = '.fading { transition: opacity 400ms !important } .fading[data-ending-style] { opacity: 0 }';

function positioner(): HTMLElement {
	return get('popup-root').closest<HTMLElement>('[data-brn-popover-positioner]') as HTMLElement;
}

function pixels(name: string): number {
	return parseFloat(positioner().style.getPropertyValue(name));
}

function popupSize(popup: HTMLElement, name: string, rendered: number): number {
	const fixed = popup.style.getPropertyValue(name);
	return fixed.endsWith('px') ? parseFloat(fixed) : rendered;
}

function size(): readonly [number, number, number, number] {
	const popup = get('popup-root');
	return [
		popupSize(popup, '--popup-width', popup.offsetWidth),
		popupSize(popup, '--popup-height', popup.offsetHeight),
		pixels('--positioner-width'),
		pixels('--positioner-height'),
	];
}

function record(name: string): { readonly values: string[]; stop(): void } {
	const popup = get('popup-root');
	const values: string[] = [];
	const read = (): void => {
		const value = popup.style.getPropertyValue(name);
		if (values.at(-1) !== value) values.push(value);
	};
	read();
	const observer = new MutationObserver(read);
	observer.observe(popup, { attributes: true, attributeFilter: ['style'] });
	return { values, stop: () => observer.disconnect() };
}

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav
			brnNavigationMenu
			[value]="value()"
			[keepMounted]="keepPopup()"
			[closeDelay]="closeDelay()"
			[side]="side()"
			[attr.dir]="dir()"
			style="display: block; width: max-content; margin: 40px 400px"
		>
			<ul brnNavigationMenuList style="display: flex; gap: 8px; list-style: none; margin: 0">
				<li brnNavigationMenuItem value="product">
					<button brnNavigationMenuTrigger data-testid="product">Product</button>
					<ng-template brnNavigationMenuContent [keepMounted]="keepContent()">
						<div data-testid="product-panel" style="width: 300px" [hidden]="blank()">
							<div style="height: 100px">Product panel</div>
							@if (extra()) {
								<div data-testid="extra" style="height: 60px">Extra</div>
							}
						</div>
					</ng-template>
				</li>
				<li brnNavigationMenuItem value="learn">
					<button brnNavigationMenuTrigger data-testid="learn">Learn</button>
					<ng-template brnNavigationMenuContent [keepMounted]="keepContent()">
						<div data-testid="learn-panel" style="width: 200px; height: 50px">Learn panel</div>
					</ng-template>
				</li>
			</ul>
			<div
				*brnNavigationMenuPortal
				brnNavigationMenuPopup
				data-testid="popup-root"
				[class.fading]="fading()"
				style="display: block"
			>
				<brn-navigation-menu-viewport />
			</div>
		</nav>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class SizeHost {
	public readonly closeDelay = signal<number | undefined>(undefined);
	public readonly value = signal<unknown>(undefined);
	public readonly keepPopup = signal(false);
	public readonly keepContent = signal(false);
	public readonly fading = signal(false);
	public readonly extra = signal(false);
	public readonly blank = signal(false);
	public readonly side = signal<BrnSideSetting>('bottom');
	public readonly dir = signal<'ltr' | 'rtl'>('ltr');
}

function addStyle(text: string): void {
	const style = document.head.appendChild(document.createElement('style'));
	style.dataset['testStyle'] = '';
	style.textContent = text;
}

function removeStyles(): void {
	for (const style of document.head.querySelectorAll('style[data-test-style]')) style.remove();
}

const OPEN_FOR_ANY_POINTER_SPEED = 60_000;

describe('BrnNavigationMenu popup size', () => {
	let fixture: ComponentFixture<SizeHost>;
	let host: SizeHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(SizeHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(async () => {
		removeStyles();
		await userEvent.unhover(document.body);
		fixture.destroy();
	});

	async function click(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture, 50);
	}

	async function closeThroughValue(): Promise<void> {
		addStyle(fadingStyle);
		host.fading.set(true);
		host.value.set('product');
		await settle(fixture, 50);
		expect(size()).toEqual([300, 100, 300, 100]);
		host.value.set(null);
		await settle(fixture, 100);
		expect(get('popup-root').hasAttribute('data-ending-style')).toBe(true);
		expect(size()).toEqual([300, 100, 300, 100]);
	}

	it('keeps the open size while the value input closes it [nav-51]', async () => {
		await closeThroughValue();
	});

	it('keeps the open size while the value input closes a kept-mounted popup [nav-52]', async () => {
		host.keepPopup.set(true);
		await settle(fixture);
		await closeThroughValue();
	});

	it('keeps the last size of a kept-mounted popup after it closes instead of collapsing to zero [nav-112]', async () => {
		host.keepPopup.set(true);
		await settle(fixture);
		await click('product');
		expect(size()).toEqual([300, 100, 300, 100]);
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 50);
		expect(get('popup-root').parentElement?.hidden).toBe(true);
		expect(size()).toEqual([300, 100, 300, 100]);
	});

	it('follows content inserted while the popup is open [nav-100]', async () => {
		await click('product');
		expect(size()).toEqual([300, 100, 300, 100]);
		host.extra.set(true);
		await settle(fixture, 50);
		expect(find('extra')).not.toBeNull();
		expect(size()).toEqual([300, 160, 300, 160]);
	});

	it('keeps the current size while a content change measures zero, then takes the new size [nav-106]', async () => {
		await click('product');
		expect(size()).toEqual([300, 100, 300, 100]);
		host.blank.set(true);
		await settle(fixture, 50);
		expect(get('product-panel').getBoundingClientRect().height).toBe(0);
		expect(size()).toEqual([300, 100, 300, 100]);
		host.blank.set(false);
		host.extra.set(true);
		await settle(fixture, 50);
		expect(size()).toEqual([300, 160, 300, 160]);
	});

	it.each([
		['left in ltr', 'ltr', 'left'],
		['inline-start in ltr', 'ltr', 'inline-start'],
		['inline-end in rtl', 'rtl', 'inline-end'],
	] as const)(
		'pins the popup to its right edge when the side is %s, so it grows leftward [nav-68]',
		async (_label, dir, side) => {
			host.side.set(side);
			host.dir.set(dir);
			await settle(fixture);
			await click('product');
			const popup = get('popup-root');
			expect(popup.getAttribute('data-side')).toBe(side);
			expect([popup.style.position, popup.style.top, popup.style.right]).toEqual(['absolute', '0px', '0px']);
		},
	);

	it('follows a second content change that comes while the first one still animates [nav-105]', async () => {
		addStyle('.fading { height: var(--popup-height); overflow: hidden; transition: height 300ms linear !important }');
		host.fading.set(true);
		await click('product');
		expect(size()).toEqual([300, 100, 300, 100]);
		const heights: string[] = [];
		const observer = new MutationObserver(() => {
			const height = positioner().style.getPropertyValue('--positioner-height');
			if (heights.at(-1) !== height) heights.push(height);
		});
		observer.observe(positioner(), { attributes: true, attributeFilter: ['style'] });
		host.extra.set(true);
		fixture.detectChanges();
		await vi.waitFor(() => {
			expect(get('popup-root').getAnimations().length).toBeGreaterThan(0);
		});
		host.extra.set(false);
		await settle(fixture, 60);
		await vi.waitFor(() => {
			expect(get('popup-root').getAnimations()).toHaveLength(0);
			expect(get('popup-root').style.getPropertyValue('--popup-height')).toBe('auto');
		});
		observer.disconnect();
		expect(heights.filter((height) => height.endsWith('px'))).toEqual(['160px', '100px']);
		expect(size()).toEqual([300, 100, 300, 100]);
	});

	it('keeps the size of a switch that starts while the popup still opens, and releases it when both have ended [nav-109]', async () => {
		addStyle('.fading { transition: opacity 400ms linear !important } .fading[data-starting-style] { opacity: 0 }');
		host.fading.set(true);
		await userEvent.click(get('product'));
		await settle(fixture);
		expect(get('popup-root').getAnimations().length).toBeGreaterThan(0);
		await userEvent.click(get('learn'));
		await settle(fixture, 60);
		const popup = get('popup-root');
		expect(popup.getAnimations().length).toBeGreaterThan(0);
		expect([pixels('--positioner-width'), pixels('--positioner-height')]).toEqual([200, 50]);
		expect([popup.style.getPropertyValue('--popup-width'), popup.style.getPropertyValue('--popup-height')]).toEqual([
			'200px',
			'50px',
		]);
		await vi.waitFor(() => {
			expect(popup.getAnimations()).toHaveLength(0);
			expect(popup.style.getPropertyValue('--popup-width')).toBe('auto');
		});
		expect(size()).toEqual([200, 50, 200, 50]);
	});

	it('takes the size of kept content as soon as its trigger takes over [nav-108]', async () => {
		host.keepContent.set(true);
		await settle(fixture);
		await click('product');
		expect(size()).toEqual([300, 100, 300, 100]);
		await userEvent.click(get('learn'));
		await settle(fixture);
		expect(visible('learn-panel')).toBe(true);
		expect(visible('product-panel')).toBe(false);
		expect(size()).toEqual([200, 50, 200, 50]);
	});

	it('does not apply the size of a previously hovered trigger after a later switch [nav-127]', async () => {
		host.closeDelay.set(OPEN_FOR_ANY_POINTER_SPEED);
		await settle(fixture);
		await userEvent.hover(get('product'));
		await settle(fixture, 150);
		expect(size()).toEqual([300, 100, 300, 100]);
		const popup = get('popup-root');
		const widths = record('--popup-width');
		await userEvent.hover(get('learn'));
		await settle(fixture, 150);
		await settle(fixture, 150);
		widths.stop();
		expect(size()).toEqual([200, 50, 200, 50]);
		expect(get('popup-root')).toBe(popup);
		expect(widths.values).toContain('200px');
		expect(widths.values.slice(widths.values.indexOf('200px') + 1)).toEqual(['auto']);
	});

	it('does not apply the size of a content change of the previous trigger after a later switch [nav-128]', async () => {
		host.closeDelay.set(OPEN_FOR_ANY_POINTER_SPEED);
		await settle(fixture);
		await userEvent.hover(get('product'));
		await settle(fixture, 150);
		expect(size()).toEqual([300, 100, 300, 100]);
		const popup = get('popup-root');
		const heights = record('--popup-height');
		host.extra.set(true);
		fixture.detectChanges();
		await userEvent.hover(get('learn'));
		await settle(fixture, 150);
		await settle(fixture, 150);
		heights.stop();
		expect(size()).toEqual([200, 50, 200, 50]);
		expect(get('popup-root')).toBe(popup);
		expect(heights.values).toContain('50px');
		expect(heights.values.slice(heights.values.indexOf('50px') + 1)).toEqual(['auto']);
	});
});

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu style="display: block; width: max-content; margin: 40px 200px">
			<ul brnNavigationMenuList style="display: flex; gap: 8px; list-style: none; margin: 0">
				<li brnNavigationMenuItem value="product">
					<button brnNavigationMenuTrigger data-testid="product">Product</button>
					<ng-template brnNavigationMenuContent>
						<div style="width: 250px">
							<div brnNavigationMenu orientation="vertical" defaultValue="nested-1">
								<ul brnNavigationMenuList style="list-style: none; margin: 0; padding: 0">
									<li brnNavigationMenuItem value="nested-1">
										<button brnNavigationMenuTrigger data-testid="nested-trigger-1" style="height: 20px">One</button>
										<ng-template brnNavigationMenuContent [keepMounted]="keepNested()">
											<div data-testid="nested-popup-1" style="height: 100px">Nested one</div>
										</ng-template>
									</li>
									<li brnNavigationMenuItem value="nested-2">
										<button brnNavigationMenuTrigger data-testid="nested-trigger-2" style="height: 20px">Two</button>
										<ng-template brnNavigationMenuContent [keepMounted]="keepNested()">
											<div data-testid="nested-popup-2" style="height: 180px">Nested two</div>
										</ng-template>
									</li>
								</ul>
								<brn-navigation-menu-viewport />
							</div>
						</div>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="popup-root" style="display: block">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
	`,
})
class NestedSizeHost {
	public readonly keepNested = signal(false);
}

describe('BrnNavigationMenu popup size with an inline nested menu', () => {
	let fixture: ComponentFixture<NestedSizeHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(NestedSizeHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function open(): Promise<{ readonly values: string[]; stop(): void }> {
		get('product').click();
		fixture.detectChanges();
		const heights = record('--popup-height');
		await settle(fixture, 50);
		heights.stop();
		return heights;
	}

	it('takes the size with the nested default content at once, without a smaller step first [nav-101]', async () => {
		const heights = await open();
		expect(find('nested-popup-1')).not.toBeNull();
		expect(size()).toEqual([250, 140, 250, 140]);
		expect(heights.values.filter((value) => value !== '' && value !== 'auto')).toEqual(['140px']);
	});

	it('takes the size with kept nested default content at once, without a smaller step first [nav-102]', async () => {
		fixture.componentInstance.keepNested.set(true);
		await settle(fixture);
		const heights = await open();
		expect(visible('nested-popup-1')).toBe(true);
		expect(size()).toEqual([250, 140, 250, 140]);
		expect(heights.values.filter((value) => value !== '' && value !== 'auto')).toEqual(['140px']);
	});

	it('follows a switch between kept nested contents [nav-103]', async () => {
		fixture.componentInstance.keepNested.set(true);
		await settle(fixture);
		await open();
		await userEvent.click(get('nested-trigger-2'));
		await settle(fixture, 50);
		expect(visible('nested-popup-1')).toBe(false);
		expect(visible('nested-popup-2')).toBe(true);
		expect(size()).toEqual([250, 220, 250, 220]);
	});

	it('follows a change of the hidden attribute of kept nested content [nav-104]', async () => {
		fixture.componentInstance.keepNested.set(true);
		await settle(fixture);
		await open();
		expect(size()).toEqual([250, 140, 250, 140]);
		get('nested-popup-1').setAttribute('hidden', '');
		await settle(fixture, 50);
		expect(size()).toEqual([250, 40, 250, 40]);
	});
});
