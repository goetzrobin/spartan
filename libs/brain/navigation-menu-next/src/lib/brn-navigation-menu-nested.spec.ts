import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnNavigationMenuImports } from '../index';
import { find, focused, get, settle } from './brn-navigation-menu-testing.test';

const rootStyle = 'display: block; width: max-content; margin: 40px 200px';
const listStyle = 'display: flex; gap: 8px; list-style: none; margin: 0';
const popupStyle = 'display: block; background: white; border: 1px solid black';

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu data-testid="root" (valueChange)="values.push($event)" [style]="_rootStyle">
			<ul brnNavigationMenuList data-testid="list" [style]="_listStyle">
				<li brnNavigationMenuItem value="item-1">
					<button brnNavigationMenuTrigger data-testid="trigger-1">Item 1</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="popup-1" style="padding: 8px; width: 300px">
							<a brnNavigationMenuLink href="#link-1" data-testid="link-1">Link 1</a>
							<div
								brnNavigationMenu
								data-testid="nested-root"
								orientation="vertical"
								[defaultValue]="nestedDefault()"
								(valueChange)="nestedValues.push($event)"
								style="display: flex; align-items: flex-start; gap: 16px"
							>
								<ul brnNavigationMenuList data-testid="nested-list" style="list-style: none; margin: 0; padding: 0">
									<li brnNavigationMenuItem [value]="nestedItemValue()">
										<button brnNavigationMenuTrigger data-testid="nested-trigger-1">Nested Item 1</button>
										<ng-template brnNavigationMenuContent>
											<div data-testid="nested-popup-1">
												<a brnNavigationMenuLink href="#nested-link-1" data-testid="nested-link-1" closeOnClick>
													Nested Link 1
												</a>
											</div>
										</ng-template>
									</li>
									<li brnNavigationMenuItem value="nested-item-2">
										<button brnNavigationMenuTrigger data-testid="nested-trigger-2">Nested Item 2</button>
										<ng-template brnNavigationMenuContent>
											<div data-testid="nested-popup-2">
												<a brnNavigationMenuLink href="#nested-link-2" data-testid="nested-link-2">Nested Link 2</a>
											</div>
										</ng-template>
									</li>
								</ul>
								<brn-navigation-menu-viewport data-testid="inline-nested-viewport" />
							</div>
						</div>
					</ng-template>
				</li>
				<li brnNavigationMenuItem value="item-2">
					<button brnNavigationMenuTrigger data-testid="trigger-2">Item 2</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="popup-2" style="padding: 8px; width: 200px">
							<a brnNavigationMenuLink href="#link-3" data-testid="link-3">Link 3</a>
						</div>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="popup-root" [style]="_popupStyle">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class InlineHost {
	protected readonly _rootStyle = rootStyle;
	protected readonly _listStyle = listStyle;
	protected readonly _popupStyle = popupStyle;
	public readonly nestedDefault = signal<unknown>('nested-item-1');
	public readonly nestedItemValue = signal<unknown>('nested-item-1');
	public readonly values: unknown[] = [];
	public readonly nestedValues: unknown[] = [];
}

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav
			brnNavigationMenu
			data-testid="root"
			[closeDelay]="closeDelay()"
			(valueChange)="values.push($event)"
			(openChangeDetails)="reasons.push('root:' + $event.open + ':' + $event.reason)"
			[style]="_rootStyle"
		>
			<ul brnNavigationMenuList [style]="_listStyle">
				<li brnNavigationMenuItem value="item-1">
					<button brnNavigationMenuTrigger data-testid="trigger-1">Item 1</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="popup-1" style="padding: 8px; width: 240px">
							<div
								brnNavigationMenu
								data-testid="nested-root"
								orientation="vertical"
								[closeDelay]="closeDelay()"
								(openChangeDetails)="reasons.push('nested:' + $event.open + ':' + $event.reason)"
							>
								<ul brnNavigationMenuList data-testid="nested-list" style="list-style: none; margin: 0; padding: 0">
									<li brnNavigationMenuItem value="nested-item-1">
										<button brnNavigationMenuTrigger data-testid="nested-trigger-1">Nested Item 1</button>
										<ng-template brnNavigationMenuContent>
											<div data-testid="nested-popup-1" style="padding: 8px; width: 160px">
												<a brnNavigationMenuLink href="#nested-link-1" data-testid="nested-link-1" closeOnClick>
													Nested Link 1
												</a>
											</div>
										</ng-template>
									</li>
								</ul>
								<div
									*brnNavigationMenuPortal
									brnNavigationMenuPopup
									data-testid="nested-positioner"
									[style]="_popupStyle"
								>
									<brn-navigation-menu-viewport />
								</div>
							</div>
						</div>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="top-level-positioner" [style]="_popupStyle">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class PopupHost {
	protected readonly _rootStyle = rootStyle;
	protected readonly _listStyle = listStyle;
	protected readonly _popupStyle = popupStyle;
	public readonly closeDelay = signal(50);
	public readonly values: unknown[] = [];
	public readonly reasons: string[] = [];
}

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu data-testid="root" (valueChange)="values.push($event)" [style]="_rootStyle">
			<ul brnNavigationMenuList [style]="_listStyle">
				<li brnNavigationMenuItem value="item-1">
					<button brnNavigationMenuTrigger data-testid="trigger-1">Item 1</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="content-1" style="padding: 8px; width: 320px">
							<a brnNavigationMenuLink href="#link-1" data-testid="link-1">Link 1</a>
							<div brnNavigationMenu orientation="vertical" defaultValue="level2-item-1">
								<ul brnNavigationMenuList style="list-style: none; margin: 0; padding: 0">
									<li brnNavigationMenuItem value="level2-item-1">
										<button brnNavigationMenuTrigger data-testid="level2-trigger-1">Level 2 Item 1</button>
										<ng-template brnNavigationMenuContent>
											<div data-testid="level2-content-1">
												<a brnNavigationMenuLink href="#level2-link-1" data-testid="level2-link-1">Level 2 Link 1</a>
												<div brnNavigationMenu orientation="vertical" defaultValue="level3-item-1">
													<ul brnNavigationMenuList style="list-style: none; margin: 0; padding: 0">
														<li brnNavigationMenuItem value="level3-item-1">
															<button brnNavigationMenuTrigger data-testid="level3-trigger-1">Level 3 Item 1</button>
															<ng-template brnNavigationMenuContent>
																<div data-testid="level3-content-1">
																	<a
																		brnNavigationMenuLink
																		href="#level3-link-1"
																		data-testid="level3-link-1"
																		closeOnClick
																	>
																		Level 3 Link 1
																	</a>
																</div>
															</ng-template>
														</li>
														<li brnNavigationMenuItem value="level3-item-2">
															<button brnNavigationMenuTrigger data-testid="level3-trigger-2">Level 3 Item 2</button>
															<ng-template brnNavigationMenuContent>
																<div data-testid="level3-content-2">Level 3 Content 2</div>
															</ng-template>
														</li>
													</ul>
													<brn-navigation-menu-viewport />
												</div>
											</div>
										</ng-template>
									</li>
									<li brnNavigationMenuItem value="level2-item-2">
										<button brnNavigationMenuTrigger data-testid="level2-trigger-2">Level 2 Item 2</button>
										<ng-template brnNavigationMenuContent>
											<div data-testid="level2-content-2">Level 2 Content 2</div>
										</ng-template>
									</li>
								</ul>
								<brn-navigation-menu-viewport />
							</div>
						</div>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="popup-root" [style]="_popupStyle">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
	`,
})
class DeepHost {
	protected readonly _rootStyle = rootStyle;
	protected readonly _listStyle = listStyle;
	protected readonly _popupStyle = popupStyle;
	public readonly values: unknown[] = [];
}

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu [style]="_rootStyle">
			<ul brnNavigationMenuList [style]="_listStyle">
				<li brnNavigationMenuItem value="item-1">
					<button brnNavigationMenuTrigger data-testid="trigger-product">Product</button>
					<ng-template brnNavigationMenuContent>
						<div style="padding: 8px; width: 320px">
							<div brnNavigationMenu orientation="vertical" defaultValue="developers">
								<ul brnNavigationMenuList style="list-style: none; margin: 0; padding: 0">
									<li brnNavigationMenuItem value="developers">
										<button brnNavigationMenuTrigger data-testid="nested-trigger-developers">Developers</button>
										<ng-template brnNavigationMenuContent>
											<a brnNavigationMenuLink href="#get-started" data-testid="nested-link-get-started">Get started</a>
											<a brnNavigationMenuLink href="#composition" data-testid="nested-link-composition">Composition</a>
										</ng-template>
									</li>
									<li brnNavigationMenuItem value="design-systems">
										<button brnNavigationMenuTrigger data-testid="nested-trigger-design-systems">Design Systems</button>
										<ng-template brnNavigationMenuContent>
											<div data-testid="nested-popup-design-systems">
												<a brnNavigationMenuLink href="#styling">Styling</a>
											</div>
										</ng-template>
									</li>
									<li brnNavigationMenuItem value="engineering-leads">
										<button brnNavigationMenuTrigger data-testid="nested-trigger-engineering-leads">
											Engineering Leads
										</button>
										<ng-template brnNavigationMenuContent>
											<a brnNavigationMenuLink href="#releases" data-testid="nested-last-link">Releases</a>
										</ng-template>
									</li>
								</ul>
								<brn-navigation-menu-viewport />
							</div>
						</div>
					</ng-template>
				</li>
				<li brnNavigationMenuItem value="item-2">
					<button brnNavigationMenuTrigger data-testid="trigger-learn">Learn</button>
					<ng-template brnNavigationMenuContent>
						<a brnNavigationMenuLink href="#learn">Learn link</a>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup data-testid="popup-root" [style]="_popupStyle">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
	`,
})
class TabFlowHost {
	protected readonly _rootStyle = rootStyle;
	protected readonly _listStyle = listStyle;
	protected readonly _popupStyle = popupStyle;
}

function expanded(id: string): string | null {
	return get(id).getAttribute('aria-expanded');
}

function pointer(id: string, type: string, pointerType: string): void {
	get(id).dispatchEvent(new PointerEvent(type, { pointerType, bubbles: type !== 'pointerenter', cancelable: true }));
}

describe('BrnNavigationMenu with an inline nested menu', () => {
	let fixture: ComponentFixture<InlineHost>;
	let host: InlineHost;

	beforeEach(() => {
		fixture = TestBed.createComponent(InlineHost);
		host = fixture.componentInstance;
	});

	afterEach(async () => {
		await userEvent.unhover(document.body);
		fixture.destroy();
	});

	async function hover(id: string, ms = 120): Promise<void> {
		await userEvent.hover(get(id));
		await settle(fixture, ms);
	}

	async function click(id: string): Promise<void> {
		await userEvent.click(get(id));
		await settle(fixture);
	}

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	it('the nested root is no landmark and neither it nor its list carries aria-orientation [nav-20]', async () => {
		await settle(fixture);
		await click('trigger-1');
		expect(get('root').localName).toBe('nav');
		expect(get('nested-root').getAttribute('role')).toBeNull();
		expect(get('nested-root').hasAttribute('aria-orientation')).toBe(false);
		expect(get('nested-list').hasAttribute('aria-orientation')).toBe(false);
		expect(get('nested-root').getAttribute('data-orientation')).toBe('vertical');
	});

	it('shows the nested content in the inline viewport without a popup of its own [nav-80, nav-86, old-nav-19]', async () => {
		await settle(fixture);
		await click('trigger-1');
		expect(find('popup-1')).not.toBeNull();
		expect(expanded('nested-trigger-1')).toBe('true');
		expect(get('inline-nested-viewport').contains(get('nested-popup-1'))).toBe(true);
		expect(get('popup-root').contains(get('inline-nested-viewport'))).toBe(true);
		expect(document.querySelectorAll('[brnnavigationmenupopup]').length).toBe(1);
	});

	it('keeps the parent open while the nested triggers are hovered without a default value [nav-81]', async () => {
		host.nestedDefault.set(null);
		await settle(fixture);
		await hover('trigger-1');
		expect(find('nested-popup-1')).toBeNull();
		await hover('nested-trigger-1');
		expect(find('nested-popup-1')).not.toBeNull();
		await userEvent.hover(get('nested-trigger-2'));
		await userEvent.hover(get('nested-trigger-2'), { position: { x: 4, y: 4 } });
		await settle(fixture, 120);
		expect(find('nested-popup-2')).not.toBeNull();
		expect(find('popup-1')).not.toBeNull();
		expect(expanded('trigger-1')).toBe('true');
	});

	it('switches the inline viewport content when other nested triggers are hovered [nav-87]', async () => {
		await settle(fixture);
		await hover('trigger-1');
		expect(find('nested-popup-1')).not.toBeNull();
		await hover('nested-trigger-2');
		expect(find('nested-popup-1')).toBeNull();
		expect(get('inline-nested-viewport').contains(get('nested-popup-2'))).toBe(true);
		expect(expanded('nested-trigger-2')).toBe('true');
		expect(expanded('nested-trigger-1')).toBe('false');
	});

	it('removes the inline nested content when the parent closes [nav-92]', async () => {
		await settle(fixture);
		await hover('trigger-1');
		expect(find('nested-popup-1')).not.toBeNull();
		await hover('after', 200);
		expect(find('popup-1')).toBeNull();
		expect(find('nested-popup-1')).toBeNull();
		expect(find('inline-nested-viewport')).toBeNull();
	});

	it('keeps the nested content open while the pointer moves from a nested trigger into it [nav-93]', async () => {
		await settle(fixture);
		await hover('trigger-1');
		await hover('nested-trigger-2');
		await hover('nested-link-2', 200);
		expect(find('nested-popup-2')).not.toBeNull();
		expect(expanded('nested-trigger-2')).toBe('true');
		await hover('nested-trigger-2');
		await hover('nested-popup-2', 200);
		expect(find('nested-popup-2')).not.toBeNull();
		expect(find('popup-1')).not.toBeNull();
	});

	it.each([
		{ start: 'the default item', value: 'nested-item-1' },
		{ start: 'nothing', value: null },
	])(
		'a press on a nested trigger opens its content, a second one keeps it, from $start [nav-94, old-nav-20]',
		async ({ value }) => {
			host.nestedDefault.set(value);
			await settle(fixture);
			await click('trigger-1');
			expect(expanded('nested-trigger-1')).toBe(String(value !== null));
			if (value === null) await click('nested-trigger-1');
			expect(find('nested-popup-1')).not.toBeNull();
			expect(expanded('nested-trigger-1')).toBe('true');
			for (const press of ['first', 'second']) {
				await click('nested-trigger-2');
				expect([press, expanded('nested-trigger-2'), expanded('nested-trigger-1')]).toEqual([press, 'true', 'false']);
				expect(find('nested-popup-2')).not.toBeNull();
				expect(find('nested-popup-1')).toBeNull();
			}
			expect(find('popup-1')).not.toBeNull();
		},
	);

	for (const falsy of [0, '', false]) {
		it(`a press on a closed nested trigger opens it and reports the falsy value ${JSON.stringify(falsy)}`, async () => {
			host.nestedDefault.set(null);
			host.nestedItemValue.set(falsy);
			await settle(fixture);
			await click('trigger-1');
			await click('nested-trigger-1');
			expect(expanded('nested-trigger-1')).toBe('true');
			expect(host.nestedValues).toEqual([falsy]);
		});

		it(`treats the falsy value ${JSON.stringify(falsy)} as open for nested trigger presses [nav-96]`, async () => {
			host.nestedDefault.set(falsy);
			host.nestedItemValue.set(falsy);
			await settle(fixture);
			await click('trigger-1');
			expect(expanded('nested-trigger-1')).toBe('true');
			expect(find('nested-popup-1')).not.toBeNull();
			host.nestedValues.length = 0;
			await click('nested-trigger-1');
			expect(expanded('nested-trigger-1')).toBe('true');
			expect(find('nested-popup-1')).not.toBeNull();
			expect(host.nestedValues).toEqual([]);
		});
	}

	it('a nested link that closes on click closes the root while the nested value is falsy [nav-97]', async () => {
		host.nestedDefault.set(false);
		host.nestedItemValue.set(false);
		await settle(fixture);
		await click('trigger-1');
		expect(expanded('nested-trigger-1')).toBe('true');
		await click('nested-link-1');
		expect(expanded('trigger-1')).toBe('false');
		expect(find('popup-1')).toBeNull();
		expect(host.values).toEqual(['item-1', null]);
	});

	it('moves through the links and the nested triggers of the content with the arrow keys [nav-98]', async () => {
		await settle(fixture);
		await click('trigger-1');
		get('link-1').focus();
		await press('{ArrowDown}');
		expect(focused()).toBe('nested-trigger-1');
		await press('{ArrowDown}');
		expect(focused()).toBe('nested-trigger-2');
		await press('{ArrowUp}');
		expect(focused()).toBe('nested-trigger-1');
		await press('{ArrowUp}');
		expect(focused()).toBe('link-1');
		expect(find('popup-1')).not.toBeNull();
	});

	it('opens on hover again after a touch press on a nested trigger and a press outside [nav-33]', async () => {
		host.nestedDefault.set(null);
		await settle(fixture);
		pointer('trigger-1', 'pointerdown', 'touch');
		get('trigger-1').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
		await settle(fixture);
		pointer('nested-trigger-2', 'pointerenter', 'touch');
		pointer('nested-trigger-2', 'pointerdown', 'touch');
		pointer('nested-trigger-2', 'pointerup', 'touch');
		get('nested-trigger-2').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
		await settle(fixture);
		expect(find('nested-popup-2')).not.toBeNull();
		await click('after');
		expect(find('popup-1')).toBeNull();
		await hover('trigger-1');
		expect(find('popup-1')).not.toBeNull();
	});
});

describe('BrnNavigationMenu with a nested menu in its own popup', () => {
	let fixture: ComponentFixture<PopupHost>;
	let host: PopupHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(PopupHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(async () => {
		await userEvent.unhover(document.body);
		fixture.destroy();
	});

	async function hover(id: string, ms = 120): Promise<void> {
		await userEvent.hover(get(id));
		await settle(fixture, ms);
	}

	it('renders the nested root as a div and keeps both open on hover [nav-79]', async () => {
		await hover('trigger-1');
		expect(get('nested-root').localName).toBe('div');
		await hover('nested-trigger-1');
		expect(find('nested-popup-1')).not.toBeNull();
		await hover('nested-link-1', 200);
		expect(find('nested-popup-1')).not.toBeNull();
		expect(find('popup-1')).not.toBeNull();
		expect(expanded('trigger-1')).toBe('true');
	});

	it('closes the parent after the nested popup closes when the pointer leaves both [nav-82]', async () => {
		host.closeDelay.set(200);
		await settle(fixture);
		await hover('trigger-1');
		await hover('nested-trigger-1');
		expect(find('nested-popup-1')).not.toBeNull();
		await hover('after', 500);
		expect(find('nested-popup-1')).toBeNull();
		expect(find('popup-1')).toBeNull();
		expect(expanded('trigger-1')).toBe('false');
	});

	it('closes the parent and reports a null value when a nested link that closes on click is pressed [nav-83, nav-84]', async () => {
		await userEvent.click(get('trigger-1'));
		await settle(fixture);
		await hover('nested-trigger-1');
		expect(find('nested-popup-1')).not.toBeNull();
		await userEvent.click(get('nested-link-1'));
		await settle(fixture);
		expect(find('nested-popup-1')).toBeNull();
		expect(find('popup-1')).toBeNull();
		expect(expanded('trigger-1')).toBe('false');
		expect(host.values).toEqual(['item-1', null]);
		expect(host.reasons.filter((reason) => reason.includes(':false:'))).toEqual([
			'nested:false:close-press',
			'root:false:close-press',
		]);
	});
});

describe('BrnNavigationMenu with three levels', () => {
	let fixture: ComponentFixture<DeepHost>;
	let host: DeepHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(DeepHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	it('closes every level when a link of the deepest level that closes on click is pressed [nav-85]', async () => {
		await userEvent.click(get('trigger-1'));
		await settle(fixture);
		expect(find('level3-content-1')).not.toBeNull();
		await userEvent.click(get('level3-link-1'));
		await settle(fixture);
		expect(find('level3-content-1')).toBeNull();
		expect(find('level2-content-1')).toBeNull();
		expect(find('content-1')).toBeNull();
		expect(expanded('trigger-1')).toBe('false');
		expect(host.values).toEqual(['item-1', null]);
	});

	it('moves with the arrow keys within each level of content [nav-99]', async () => {
		await userEvent.click(get('trigger-1'));
		await settle(fixture);
		get('link-1').focus();
		await press('{ArrowDown}');
		expect(focused()).toBe('level2-trigger-1');
		await press('{ArrowDown}');
		expect(focused()).toBe('level2-trigger-2');
		await press('{ArrowUp}');
		expect(focused()).toBe('level2-trigger-1');
		await press('{ArrowUp}');
		expect(focused()).toBe('link-1');
		get('level2-link-1').focus();
		await press('{ArrowDown}');
		expect(focused()).toBe('level3-trigger-1');
		await press('{ArrowDown}');
		expect(focused()).toBe('level3-trigger-2');
		await press('{ArrowUp}');
		expect(focused()).toBe('level3-trigger-1');
		await press('{ArrowUp}');
		expect(focused()).toBe('level2-link-1');
	});
});

describe('BrnNavigationMenu tabbing through an inline nested menu', () => {
	let fixture: ComponentFixture<TabFlowHost>;

	beforeEach(() => {
		fixture = TestBed.createComponent(TabFlowHost);
	});

	async function tab(shift = false): Promise<void> {
		await userEvent.keyboard(shift ? '{Shift>}{Tab}{/Shift}' : '{Tab}');
		await settle(fixture);
	}

	async function open(): Promise<void> {
		await settle(fixture);
		await userEvent.click(get('trigger-product'));
		await settle(fixture);
	}

	it('tabs between nested triggers and links without opening inactive panels [nav-114, old-nav-15, old-nav-21, old-nav-25]', async () => {
		await open();
		get('nested-trigger-developers').focus();
		await tab();
		expect(focused()).toBe('nested-link-get-started');
		await tab(true);
		expect(focused()).toBe('nested-trigger-developers');
		await tab();
		expect(focused()).toBe('nested-link-get-started');
		await tab();
		expect(focused()).toBe('nested-link-composition');
		await tab();
		expect(focused()).toBe('nested-trigger-design-systems');
		expect(find('nested-popup-design-systems')).toBeNull();
		await tab();
		expect(focused()).toBe('nested-trigger-engineering-leads');
	});

	it('returns to the last link of the open nested panel when shift+tabbing after leaving it [nav-115]', async () => {
		await open();
		get('trigger-product').focus();
		await tab();
		expect(focused()).toBe('nested-trigger-developers');
		await tab();
		expect(focused()).toBe('nested-link-get-started');
		await tab();
		expect(focused()).toBe('nested-link-composition');
		await tab();
		expect(focused()).toBe('nested-trigger-design-systems');
		await tab(true);
		expect(focused()).toBe('nested-link-composition');
	});
});

@Component({
	imports: [BrnNavigationMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu [style]="_rootStyle">
			<ul brnNavigationMenuList [style]="_listStyle">
				<li brnNavigationMenuItem value="item-1">
					<button brnNavigationMenuTrigger data-testid="trigger-1">Product</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="popup-1" style="display: flex; gap: 16px">
							<div brnNavigationMenu defaultValue="nested-item-2">
								<ul brnNavigationMenuList style="list-style: none; margin: 0; padding: 0">
									<li brnNavigationMenuItem value="nested-item-1">
										<button brnNavigationMenuTrigger data-testid="nested-trigger-1">Engineering Leads</button>
										<ng-template brnNavigationMenuContent>
											<div data-testid="nested-popup-1"><a brnNavigationMenuLink href="#releases">Releases</a></div>
										</ng-template>
									</li>
									<li brnNavigationMenuItem value="nested-item-2">
										<button brnNavigationMenuTrigger data-testid="nested-trigger-2">Startups</button>
										<ng-template brnNavigationMenuContent>
											<div data-testid="nested-popup-2">
												<a brnNavigationMenuLink href="#quick-start">Quick start</a>
												<a brnNavigationMenuLink href="#menu">Menu</a>
												<a brnNavigationMenuLink href="#select" data-testid="nested-last-link">Select</a>
											</div>
										</ng-template>
									</li>
								</ul>
								<brn-navigation-menu-viewport />
							</div>
						</div>
					</ng-template>
				</li>
				<li brnNavigationMenuItem value="item-2">
					<button brnNavigationMenuTrigger data-testid="trigger-2">Learn</button>
					<ng-template brnNavigationMenuContent>
						<div data-testid="popup-2"><a brnNavigationMenuLink href="#learn">Learn link</a></div>
					</ng-template>
				</li>
			</ul>
			<div *brnNavigationMenuPortal brnNavigationMenuPopup [style]="_popupStyle">
				<brn-navigation-menu-viewport />
			</div>
		</nav>
	`,
})
class TabForwardHost {
	protected readonly _rootStyle = rootStyle;
	protected readonly _listStyle = listStyle;
	protected readonly _popupStyle = popupStyle;
}

describe('BrnNavigationMenu tabbing forward out of an inline nested menu', () => {
	let fixture: ComponentFixture<TabForwardHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(TabForwardHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('tabs from the last link of the last nested panel to the next top-level trigger [nav-113]', async () => {
		await userEvent.click(get('trigger-1'));
		await settle(fixture);
		get('nested-last-link').focus();
		expect(focused()).toBe('nested-last-link');
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
		expect(focused()).toBe('trigger-2');
		expect(find('nested-popup-2')).not.toBeNull();
		expect(get('nested-trigger-2').getAttribute('aria-expanded')).toBe('true');
	});
});
