import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, get, settle, visible } from './brn-navigation-menu-testing';

const fadingStyle = '.fading { transition: opacity 400ms !important } .fading[data-ending-style] { opacity: 0 }';

function pixels(name: string): number {
	return parseFloat(get('popup-root').style.getPropertyValue(name));
}

function size(): readonly [number, number, number, number] {
	return [
		pixels('--popup-width'),
		pixels('--popup-height'),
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
			style="display: block; width: max-content; margin: 40px 200px"
		>
			<ul brnNavigationMenuList style="display: flex; gap: 8px; list-style: none; margin: 0">
				<li brnNavigationMenuItem value="product">
					<button brnNavigationMenuTrigger data-testid="product">Product</button>
					<ng-template brnNavigationMenuContent [keepMounted]="keepContent()">
						<div data-testid="product-panel" style="width: 300px" [style.display]="blank() ? 'none' : null">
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
	public readonly value = signal<unknown>(undefined);
	public readonly keepPopup = signal(false);
	public readonly keepContent = signal(false);
	public readonly fading = signal(false);
	public readonly extra = signal(false);
	public readonly blank = signal(false);
}

function addStyle(text: string): void {
	const style = document.head.appendChild(document.createElement('style'));
	style.dataset['testStyle'] = '';
	style.textContent = text;
}

function removeStyles(): void {
	for (const style of document.head.querySelectorAll('style[data-test-style]')) style.remove();
}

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
		await userEvent.hover(get('product'));
		await settle(fixture, 150);
		expect(size()).toEqual([300, 100, 300, 100]);
		const widths = record('--popup-width');
		await userEvent.hover(get('learn'));
		await settle(fixture, 150);
		await settle(fixture, 150);
		widths.stop();
		expect(size()).toEqual([200, 50, 200, 50]);
		expect(widths.values.slice(widths.values.indexOf('200px') + 1)).toEqual([]);
	});

	it('does not apply the size of a content change of the previous trigger after a later switch [nav-128]', async () => {
		await userEvent.hover(get('product'));
		await settle(fixture, 150);
		expect(size()).toEqual([300, 100, 300, 100]);
		const heights = record('--popup-height');
		host.extra.set(true);
		fixture.detectChanges();
		await userEvent.hover(get('learn'));
		await settle(fixture, 150);
		await settle(fixture, 150);
		heights.stop();
		expect(size()).toEqual([200, 50, 200, 50]);
		expect(heights.values.slice(heights.values.indexOf('50px') + 1)).toEqual([]);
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
		expect(heights.values.filter((value) => value !== '')).toEqual(['140px']);
	});

	it('takes the size with kept nested default content at once, without a smaller step first [nav-102]', async () => {
		fixture.componentInstance.keepNested.set(true);
		await settle(fixture);
		const heights = await open();
		expect(visible('nested-popup-1')).toBe(true);
		expect(size()).toEqual([250, 140, 250, 140]);
		expect(heights.values.filter((value) => value !== '')).toEqual(['140px']);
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
