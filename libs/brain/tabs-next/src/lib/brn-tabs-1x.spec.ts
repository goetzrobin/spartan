import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { BrnTabs, BrnTabsImports } from '../index';
import { click, find, focus, get, mount, press, settle } from './brn-tabs-testing.test';
import type { BrnTabsActivationMode } from './model/brn-tabs-model';

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs value="tab1" #tabs="brnTabs" (valueChange)="changes.push($event)">
			<div brnTabsList>
				@if (showTrigger()) {
					<button brnTabsTrigger [value]="'tab1'" data-testid="trigger" [disabled]="disabled()">Tab Trigger</button>
				}
				@if (showSecond()) {
					<button brnTabsTrigger value="tab2" data-testid="second">Second Trigger</button>
				}
			</div>
			@if (showContent()) {
				<div brnTabsPanel [value]="'tab1'" data-testid="content">Tab Content</div>
			}
		</div>
	`,
})
class Registry {
	public readonly tabsDir = viewChild.required<BrnTabs<string>>('tabs');
	public readonly showTrigger = signal(true);
	public readonly showSecond = signal(false);
	public readonly showContent = signal(true);
	public readonly disabled = signal(false);
	public readonly changes: unknown[] = [];
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [defaultValue]="initialTab()">
			<div brnTabsList>
				<button brnTabsTrigger value="tab1" data-testid="lazy-trigger1">Tab 1</button>
				<button brnTabsTrigger value="tab2" data-testid="lazy-trigger2">Tab 2</button>
			</div>
			<div brnTabsPanel value="tab1" data-testid="lazy-content1">
				<ng-template brnTabsPanelLazy><span data-testid="lazy-inner1">Lazy Content 1</span></ng-template>
			</div>
			<div brnTabsPanel value="tab2" data-testid="lazy-content2">
				<ng-template brnTabsPanelLazy><span data-testid="lazy-inner2">Lazy Content 2</span></ng-template>
			</div>
		</div>
	`,
})
class Lazy {
	public readonly initialTab = signal<string | null>('tab1');
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [(value)]="active" (tabActivated)="activations.push($event)" [activationMode]="activationMode()">
			@if (paginated()) {
				<div brnTabsPaginatedList>
					<button brnTabsPaginator="before">Previous</button>
					<div brnTabsPaginatedViewport>
						<div brnTabsPaginatedTrack>
							<div brnTabsPaginatedContent>
								@for (key of keys(); track key) {
									<button brnTabsTrigger [value]="key" [attr.data-testid]="'tab-' + key">Tab {{ key }}</button>
								}
							</div>
						</div>
					</div>
					<button brnTabsPaginator="after">Next</button>
				</div>
			} @else {
				<div brnTabsList>
					@for (key of keys(); track key) {
						<button brnTabsTrigger [value]="key" [attr.data-testid]="'tab-' + key">Tab {{ key }}</button>
					}
				</div>
			}
			@for (key of keys(); track key) {
				<div brnTabsPanel [value]="key" [attr.data-testid]="'content-' + key">Panel {{ key }}</div>
			}
		</div>
	`,
})
class Dynamic {
	public readonly keys = signal(['A', 'B', 'C']);
	public readonly paginated = signal(false);
	public readonly activationMode = signal<BrnTabsActivationMode>('automatic');
	public readonly active = signal<string | null | undefined>('A');
	public readonly activations: string[] = [];
}

const plain = (host: Dynamic): void => host.paginated.set(false);
const paginated = (host: Dynamic): void => host.paginated.set(true);

describe('the 1.x tabs tests, on tabs-next', () => {
	describe('BrnTabsDirective', () => {
		it('should register trigger and content on init [old-tab-1, ng-tab-2]', async () => {
			const fixture = await mount(Registry);
			const machine = fixture.componentInstance.tabsDir().machine();
			expect(machine.tabs.map((entry) => entry.value)).toEqual(['tab1']);
			expect(machine.tabs[0]?.tab.element).toBe(get('trigger'));
			expect(machine.panels.map((entry) => entry.value)).toEqual(['tab1']);
			expect(machine.panels[0]?.panel.element).toBe(get('content'));
		});

		it('should unregister only the trigger when it is removed [old-tab-2]', async () => {
			const fixture = await mount(Registry);
			fixture.componentInstance.showTrigger.set(false);
			await settle(fixture);
			const machine = fixture.componentInstance.tabsDir().machine();
			expect(machine.tabs).toEqual([]);
			expect(machine.panels.map((entry) => entry.value)).toEqual(['tab1']);
		});

		it('should unregister only the content when it is removed [old-tab-3]', async () => {
			const fixture = await mount(Registry);
			fixture.componentInstance.showContent.set(false);
			await settle(fixture);
			const machine = fixture.componentInstance.tabsDir().machine();
			expect(machine.panels).toEqual([]);
			expect(machine.tabs.map((entry) => entry.value)).toEqual(['tab1']);
		});

		it('should remove the entire tab entry when both trigger and content are gone [old-tab-4]', async () => {
			const fixture = await mount(Registry);
			fixture.componentInstance.showContent.set(false);
			fixture.componentInstance.showTrigger.set(false);
			await settle(fixture);
			const machine = fixture.componentInstance.tabsDir().machine();
			expect(machine.tabs).toEqual([]);
			expect(machine.panels).toEqual([]);
		});

		it('should preserve active tab when trigger is destroyed [old-tab-5]', async () => {
			const fixture = await mount(Registry);
			expect(fixture.componentInstance.tabsDir().selectedValue()).toBe('tab1');
			fixture.componentInstance.showTrigger.set(false);
			await settle(fixture);
			expect(fixture.componentInstance.tabsDir().selectedValue()).toBe('tab1');
		});

		it('should not emit brnTabsChange with undefined when trigger is destroyed [old-tab-6]', async () => {
			const fixture = await mount(Registry);
			fixture.componentInstance.showTrigger.set(false);
			await settle(fixture);
			expect(fixture.componentInstance.changes).toEqual([]);

			fixture.componentInstance.showSecond.set(true);
			await settle(fixture);
			await click(fixture, get('second'));
			expect(fixture.componentInstance.changes).toEqual(['tab2']);
		});

		it('keeps a disabled trigger focusable, where 1.x gave it tabindex -1', async () => {
			const fixture = await mount(Registry);
			fixture.componentInstance.disabled.set(true);
			await settle(fixture);
			expect(get('trigger').tabIndex).toBe(0);
			expect(get('trigger')).toHaveAttribute('aria-disabled', 'true');
			expect(get('trigger')).not.toHaveAttribute('disabled');
		});
	});

	describe('BrnTabsPanelLazy', () => {
		it('should render lazy content for the initially active tab [old-tab-8, ng-tab-1]', async () => {
			await mount(Lazy);
			expect(get('lazy-inner1')).toBeInTheDocument();
		});

		it('should NOT render lazy content for an inactive tab [old-tab-9]', async () => {
			await mount(Lazy);
			expect(find('lazy-inner2')).toBeNull();
		});

		it('should render lazy content when switching to an inactive tab [old-tab-10]', async () => {
			const fixture = await mount(Lazy);
			await click(fixture, get('lazy-trigger2'));
			expect(get('lazy-inner2')).toBeInTheDocument();
		});

		it('should preserve previously-rendered lazy content when switching away [old-tab-11]', async () => {
			const fixture = await mount(Lazy);
			await click(fixture, get('lazy-trigger2'));
			expect(get('lazy-inner2')).toBeInTheDocument();
			await click(fixture, get('lazy-trigger1'));
			expect(get('lazy-inner1')).toBeInTheDocument();
			expect(get('lazy-inner2')).toBeInTheDocument();
		});

		it('should only instantiate lazy content once across multiple tab switches [old-tab-12]', async () => {
			const fixture = await mount(Lazy);
			await click(fixture, get('lazy-trigger2'));
			const firstRender = get('lazy-inner2');
			await click(fixture, get('lazy-trigger1'));
			await click(fixture, get('lazy-trigger2'));
			expect(get('lazy-inner2')).toBe(firstRender);
		});
	});

	describe('BrnTabsPanelLazy with no default tab', () => {
		it('should not render any lazy content when no tab is active [old-tab-13]', async () => {
			await mount(Lazy, (host) => host.initialTab.set(null));
			expect(find('lazy-inner1')).toBeNull();
			expect(find('lazy-inner2')).toBeNull();
		});

		it('should render lazy content when a tab is activated [old-tab-14]', async () => {
			const fixture = await mount(Lazy, (host) => host.initialTab.set(null));
			await click(fixture, get('lazy-trigger1'));
			expect(get('lazy-inner1')).toBeInTheDocument();
			expect(find('lazy-inner2')).toBeNull();
		});
	});

	describe('BrnTabsList automatic activation', () => {
		it('should emit tabActivated once per arrow key [old-tab-15]', async () => {
			const fixture = await mount(Dynamic, plain);
			await focus(fixture, get('tab-A'));
			await press(fixture, 'ArrowRight');
			await press(fixture, 'ArrowRight');
			expect(fixture.componentInstance.activations).toEqual(['B', 'C']);
			expect(fixture.componentInstance.active()).toBe('C');
			expect(get('tab-C')).toHaveFocus();
		});

		it('should not emit tabActivated when focus lands on the already active tab [old-tab-16]', async () => {
			const fixture = await mount(Dynamic, plain);
			await focus(fixture, get('tab-A'));
			await press(fixture, 'Home');
			expect(fixture.componentInstance.activations).toEqual([]);
			expect(fixture.componentInstance.active()).toBe('A');
		});

		it('should still emit tabActivated when the active tab is clicked [old-tab-17, ng-tab-5]', async () => {
			const fixture = await mount(Dynamic, plain);
			await click(fixture, get('tab-A'));
			expect(fixture.componentInstance.activations).toEqual(['A']);
		});
	});

	describe('one activation per real click', () => {
		it('emits tabActivated once when a real click focuses and then clicks another tab [ng-tab-5]', async () => {
			const fixture = await mount(Dynamic, plain);
			await userEvent.click(get('tab-B'));
			await settle(fixture);
			expect(fixture.componentInstance.active()).toBe('B');
			expect(fixture.componentInstance.activations).toEqual(['B']);
		});
	});

	describe('BrnTabsPaginatedList automatic activation', () => {
		it('should emit tabActivated once per arrow key [old-tab-18]', async () => {
			const fixture = await mount(Dynamic, paginated);
			await focus(fixture, get('tab-A'));
			await press(fixture, 'ArrowRight');
			await press(fixture, 'ArrowRight');
			expect(fixture.componentInstance.activations).toEqual(['B', 'C']);
			expect(fixture.componentInstance.active()).toBe('C');
			expect(get('tab-C')).toHaveFocus();
		});

		it('should emit tabActivated once for End and Home [old-tab-19]', async () => {
			const fixture = await mount(Dynamic, paginated);
			await focus(fixture, get('tab-A'));
			await press(fixture, 'End');
			await press(fixture, 'Home');
			expect(fixture.componentInstance.activations).toEqual(['C', 'A']);
			expect(fixture.componentInstance.active()).toBe('A');
		});
	});

	for (const [name, configure, titles] of [
		[
			'BrnTabsList',
			plain,
			[
				'should move focus to a trigger added after initialization [old-tab-20, ng-tab-3]',
				'should skip a trigger removed after initialization [old-tab-21]',
				'should follow the DOM order when triggers are reordered after initialization [old-tab-22]',
			],
		],
		[
			'BrnTabsPaginatedList',
			paginated,
			[
				'should move focus to a trigger added after initialization [old-tab-23]',
				'should skip a trigger removed after initialization [old-tab-24]',
				'should follow the DOM order when triggers are reordered after initialization [old-tab-25]',
			],
		],
	] as const) {
		describe(`${name} keyboard navigation with triggers that change at runtime`, () => {
			it(titles[0], async () => {
				const fixture = await mount(Dynamic, configure);
				await click(fixture, get('tab-A'));
				fixture.componentInstance.keys.set(['A', 'B', 'C', 'D']);
				await settle(fixture);
				await focus(fixture, get('tab-A'));
				await press(fixture, 'End');
				expect(get('tab-D')).toHaveFocus();
				expect(fixture.componentInstance.active()).toBe('D');
				expect(fixture.componentInstance.activations).toEqual(['A', 'D']);
			});

			it(titles[1], async () => {
				const fixture = await mount(Dynamic, configure);
				fixture.componentInstance.keys.set(['A', 'C', 'D']);
				await settle(fixture);
				await focus(fixture, get('tab-A'));
				await click(fixture, get('tab-A'));
				await press(fixture, 'ArrowRight');
				expect(get('tab-C')).toHaveFocus();
				expect(fixture.componentInstance.active()).toBe('C');
				expect(fixture.componentInstance.activations).toEqual(['A', 'C']);
			});

			it(titles[2], async () => {
				const fixture = await mount(Dynamic, configure);
				fixture.componentInstance.keys.set(['C', 'A', 'B']);
				await settle(fixture);
				await focus(fixture, get('tab-A'));
				await click(fixture, get('tab-A'));
				await press(fixture, 'Home');
				expect(get('tab-C')).toHaveFocus();
				expect(fixture.componentInstance.active()).toBe('C');
				expect(fixture.componentInstance.activations).toEqual(['A', 'C']);
			});
		});
	}

	describe('BrnTabsList active index synchronization', () => {
		const four = (host: Dynamic): void => host.keys.set(['A', 'B', 'C', 'D']);

		it('should continue from a tab clicked after keyboard navigation [old-tab-26, ng-tab-4]', async () => {
			const fixture = await mount(Dynamic, four);
			await focus(fixture, get('tab-A'));
			await press(fixture, 'ArrowRight');
			expect(get('tab-B')).toHaveFocus();
			await focus(fixture, get('tab-D'));
			await click(fixture, get('tab-D'));
			await press(fixture, 'ArrowRight');
			expect(get('tab-A')).toHaveFocus();
			expect(fixture.componentInstance.active()).toBe('A');
		});

		it('should continue from the selected tab after a programmatic change [old-tab-27]', async () => {
			const fixture = await mount(Dynamic, four);
			await focus(fixture, get('tab-A'));
			await press(fixture, 'ArrowRight');
			expect(get('tab-B')).toHaveFocus();
			fixture.componentInstance.active.set('D');
			await settle(fixture);
			await focus(fixture, get('tab-D'));
			await press(fixture, 'ArrowRight');
			expect(get('tab-A')).toHaveFocus();
			expect(fixture.componentInstance.active()).toBe('A');
		});

		it('should follow focus, not the selected tab, in manual activation mode [old-tab-28]', async () => {
			const fixture = await mount(Dynamic, (host) => {
				four(host);
				host.activationMode.set('manual');
			});
			await focus(fixture, get('tab-A'));
			await press(fixture, 'ArrowRight');
			expect(get('tab-B')).toHaveFocus();
			expect(fixture.componentInstance.active()).toBe('A');
			fixture.componentInstance.active.set('D');
			await settle(fixture);
			await press(fixture, 'ArrowRight');
			expect(get('tab-C')).toHaveFocus();
			expect(fixture.componentInstance.active()).toBe('D');
		});
	});

	describe('BrnTabsPaginatedList first tab selection', () => {
		it('should move the key manager when the first tab is selected after another tab [old-tab-29, ng-tab-6]', async () => {
			const fixture = await mount(Dynamic, (host) => {
				paginated(host);
				host.keys.set(['A', 'B', 'C', 'D']);
			});
			fixture.componentInstance.active.set('D');
			await settle(fixture);
			fixture.componentInstance.active.set('A');
			await settle(fixture);
			await focus(fixture, get('tab-A'));
			await press(fixture, 'ArrowRight');
			expect(get('tab-B')).toHaveFocus();
			expect(fixture.componentInstance.active()).toBe('B');
		});
	});

	describe('BrnTabsPaginatedList focus and selection divergence', () => {
		it('should continue from the focused tab after a programmatic first-tab selection [old-tab-30]', async () => {
			const fixture = await mount(Dynamic, (host) => {
				paginated(host);
				host.activationMode.set('manual');
				host.active.set('C');
			});
			await focus(fixture, get('tab-C'));
			await press(fixture, 'ArrowLeft');
			expect(get('tab-B')).toHaveFocus();
			expect(fixture.componentInstance.active()).toBe('C');
			fixture.componentInstance.active.set('A');
			await settle(fixture);
			await press(fixture, 'ArrowRight');
			expect(get('tab-C')).toHaveFocus();
			expect(fixture.componentInstance.active()).toBe('A');
		});
	});
});
