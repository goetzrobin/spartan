import { ChangeDetectionStrategy, Component, ErrorHandler, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { cdp, userEvent } from 'vitest/browser';
import { BrnTabs, BrnTabsImports, BrnTabsPaginatedList } from '../index';
import { brnRunTabsCommand, type BrnTabsRunTarget } from './brn-tabs-runner';
import { click, find, get, mount, settle } from './brn-tabs-testing.test';

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="tab0">
			<div
				brnTabsPaginatedList
				#list="brnTabsPaginatedList"
				data-testid="list"
				style="display: flex; width: 300px; overflow: hidden"
			>
				<button brnTabsPaginator="before" data-testid="previous" style="flex: none; width: 30px">‹</button>
				<div brnTabsPaginatedViewport style="display: flex; flex: 1 1 0; min-width: 0; overflow: hidden">
					<div brnTabsPaginatedTrack style="flex: 1 0 auto">
						<div brnTabsPaginatedContent style="display: flex">
							@for (key of keys; track key) {
								<button
									brnTabsTrigger
									[value]="key"
									[attr.data-testid]="key"
									style="flex: none; width: 100px; height: 30px"
								>
									{{ key }}
								</button>
							}
						</div>
					</div>
				</div>
				<button brnTabsPaginator="after" data-testid="next" style="flex: none; width: 30px">›</button>
			</div>
		</div>
	`,
})
class Paged {
	public readonly keys = Array.from({ length: 30 }, (_, index) => `tab${index}`);
	public readonly list = viewChild.required<BrnTabsPaginatedList>('list');
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="a">
			<div brnTabsList>
				<button brnTabsTrigger value="a" data-testid="tab-a">A</button>
				<button brnTabsTrigger value="b" data-testid="tab-b">B</button>
			</div>
			<ng-template [brnTabsPresence]="value()" brnTabsPresenceKeepMounted>
				<div brnTabsContent data-testid="panel">
					<ng-template brnTabsContentLazy><span data-testid="inner">Inner</span></ng-template>
				</div>
			</ng-template>
		</div>
	`,
})
class Inherited {
	public readonly value = signal('a');
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="a">
			<div brnTabsList>
				<button brnTabsTrigger value="a" data-testid="tab-a">A</button>
				<button brnTabsTrigger value="b" data-testid="tab-b">B</button>
			</div>
			<div brnTabsContent [value]="value()" data-testid="panel">
				<ng-template brnTabsContentLazy><span data-testid="inner">Inner</span></ng-template>
			</div>
		</div>
	`,
})
class LazyMoved {
	public readonly value = signal('b');
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (controlled()) {
			<div brnTabs [value]="2" data-testid="root">
				<div brnTabsList data-testid="list">
					@for (value of values; track value) {
						<button brnTabsTrigger [value]="value" [attr.data-testid]="'tab-' + value">Tab {{ value }}</button>
					}
				</div>
				@for (value of values; track value) {
					<div brnTabsContent [value]="value" [attr.data-testid]="'panel-' + value">Panel {{ value }}</div>
				}
			</div>
		} @else {
			<div brnTabs [defaultValue]="2" data-testid="root">
				<div brnTabsList data-testid="list">
					@for (value of values; track value) {
						<button brnTabsTrigger [value]="value" [attr.data-testid]="'tab-' + value">Tab {{ value }}</button>
					}
				</div>
				@for (value of values; track value) {
					<div brnTabsContent [value]="value" [attr.data-testid]="'panel-' + value">Panel {{ value }}</div>
				}
			</div>
		}
	`,
})
class Numbered {
	public readonly values = [0, 1, 2];
	public readonly controlled = signal(true);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="a">
			<div brnTabsPaginatedList (indexFocused)="focused.push($event)">
				<div brnTabsPaginatedViewport>
					<div brnTabsPaginatedTrack>
						<div brnTabsPaginatedContent>
							<button brnTabsTrigger value="a" data-testid="tab-a">A</button>
							<span role="tab" tabindex="0" data-testid="stranger">Not a tab of these tabs</span>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class Stranger {
	public readonly focused: number[] = [];
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs>
			<div brnTabsList>
				<button brnTabsTrigger value="outer-1" data-testid="outer-tab-1">Outer 1</button>
				<button brnTabsTrigger value="outer-2" data-testid="outer-tab-2">Outer 2</button>
			</div>
			<ng-template brnTabsPresence="outer-1">
				<div brnTabsContent data-testid="outer-panel-1">
					<div brnTabs data-testid="inner-root">
						<div brnTabsList>
							<button brnTabsTrigger value="inner-1" data-testid="inner-tab-1">Inner 1</button>
							<button brnTabsTrigger value="inner-2" data-testid="inner-tab-2">Inner 2</button>
						</div>
						<div brnTabsContent value="inner-1" data-testid="inner-panel-1">Inner 1 content</div>
						<div brnTabsContent value="inner-2" data-testid="inner-panel-2">Inner 2 content</div>
					</div>
				</div>
			</ng-template>
			<ng-template brnTabsPresence="outer-2">
				<div brnTabsContent data-testid="outer-panel-2">Outer 2 content</div>
			</ng-template>
		</div>
	`,
})
class NestedInPresence {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="a" #tabs="brnTabs">
			<div brnTabsList>
				<button brnTabsTrigger value="a" data-testid="tab-a">A</button>
				<button brnTabsTrigger value="b" data-testid="tab-b">B</button>
				<button brnTabsTrigger value="c" data-testid="tab-c">C</button>
			</div>
			<div brnTabsContent value="a">A</div>
			<div brnTabsContent value="b">B</div>
			<div brnTabsContent value="c">C</div>
		</div>
	`,
})
class Throwing {
	public readonly tabs = viewChild.required<BrnTabs<string>>('tabs');
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnTabs
			defaultValue="A"
			activationMode="manual"
			(valueChange)="changes.push($event)"
			(tabActivated)="activations.push($event)"
		>
			<div brnTabsPaginatedList (selectFocusedIndex)="indexes.push($event)">
				<div brnTabsPaginatedViewport>
					<div brnTabsPaginatedTrack>
						<div brnTabsPaginatedContent>
							@for (key of keys; track key) {
								@if (buttons()) {
									<button brnTabsTrigger [value]="key" [attr.data-testid]="'key-' + key">Tab {{ key }}</button>
								} @else {
									<div brnTabsTrigger [value]="key" [attr.data-testid]="'key-' + key">Tab {{ key }}</div>
								}
							}
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class KeyActivated {
	public readonly keys = ['A', 'B', 'C'];
	public readonly buttons = signal(true);
	public readonly indexes: number[] = [];
	public readonly changes: unknown[] = [];
	public readonly activations: unknown[] = [];
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnTabs
			defaultValue="a"
			activationMode="manual"
			(valueChange)="changes.push($event)"
			(tabActivated)="activations.push($event)"
		>
			<div brnTabsList>
				<a href="#a" brnTabsTrigger value="a" data-testid="link-a">A</a>
				<a href="#b" brnTabsTrigger value="b" data-testid="link-b">B</a>
				<a href="#c" brnTabsTrigger value="c" data-testid="link-c">C</a>
			</div>
		</div>
	`,
})
class Links {
	public readonly changes: unknown[] = [];
	public readonly activations: unknown[] = [];
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnTabs
			defaultValue="c"
			#tabs="brnTabs"
			(valueChange)="changes.push($event)"
			(valueChangeDetails)="details.push($event.value)"
		>
			<div brnTabsList>
				<button brnTabsTrigger value="a" data-testid="tab-a">A</button>
				<button brnTabsTrigger value="b" data-testid="tab-b" disabled>B</button>
				<button brnTabsTrigger value="c" data-testid="tab-c">C</button>
			</div>
			<div brnTabsContent value="a">A</div>
			<div brnTabsContent value="b">B</div>
			<div brnTabsContent value="c">C</div>
		</div>
	`,
})
class Selecting {
	public readonly tabs = viewChild.required<BrnTabs<string>>('tabs');
	public readonly changes: unknown[] = [];
	public readonly details: unknown[] = [];
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (controlled()) {
			<div brnTabs [value]="'a'" (valueChange)="changes.push($event)" (tabActivated)="activations.push($event)">
				<div brnTabsList>
					<button brnTabsTrigger value="a" data-testid="tap-a">A</button>
					<button brnTabsTrigger value="b" data-testid="tap-b">B</button>
				</div>
			</div>
		} @else {
			<div brnTabs defaultValue="a" (valueChange)="changes.push($event)" (tabActivated)="activations.push($event)">
				<div brnTabsList>
					<button brnTabsTrigger value="a" data-testid="tap-a">A</button>
					<button brnTabsTrigger value="b" data-testid="tap-b">B</button>
				</div>
			</div>
		}
	`,
})
class Tapped {
	public readonly controlled = signal(false);
	public readonly changes: unknown[] = [];
	public readonly activations: unknown[] = [];
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="A">
			<div brnTabsList style="display: flex; position: relative">
				@for (key of keys(); track key) {
					<button brnTabsTrigger [value]="key" [attr.data-testid]="'moved-tab-' + key" style="flex: none; width: 100px">
						{{ key }}
					</button>
				}
				<span brnTabsIndicator data-testid="moved-indicator"></span>
			</div>
			@for (key of keys(); track key) {
				<div brnTabsContent [value]="key" [attr.data-testid]="'moved-panel-' + key">{{ key }}</div>
			}
		</div>
	`,
})
class Reordered {
	public readonly keys = signal(['A', 'B', 'C']);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="A" activationMode="manual">
			<div brnTabsPaginatedList (indexFocused)="focused.push($event)">
				<div brnTabsPaginatedViewport>
					<div brnTabsPaginatedTrack>
						<div brnTabsPaginatedContent>
							@for (key of keys(); track key) {
								<button brnTabsTrigger [value]="key" [attr.data-testid]="'moved-tab-' + key">{{ key }}</button>
							}
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class ReorderedPaginated {
	public readonly keys = signal(['A', 'B', 'C']);
	public readonly focused: number[] = [];
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="a" activationMode="automatic">
			@if (narrow()) {
				<div brnTabsPaginatedList [activateOnFocus]="false" data-testid="swapped-list">
					<div brnTabsPaginatedViewport>
						<div brnTabsPaginatedTrack>
							<div brnTabsPaginatedContent>
								<button brnTabsTrigger value="a" data-testid="swapped-a">A</button>
								<button brnTabsTrigger value="b" data-testid="swapped-b">B</button>
								<button brnTabsTrigger value="c" data-testid="swapped-c">C</button>
							</div>
						</div>
					</div>
				</div>
			} @else {
				<div brnTabsList data-testid="swapped-list">
					<button brnTabsTrigger value="a" data-testid="swapped-a">A</button>
					<button brnTabsTrigger value="b" data-testid="swapped-b">B</button>
					<button brnTabsTrigger value="c" data-testid="swapped-c">C</button>
				</div>
			}
		</div>
	`,
})
class SwappedLists {
	public readonly narrow = signal(true);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnTabs
			[value]="value()"
			(valueChange)="changes.push($event)"
			(valueChangeDetails)="details.push($event.reason)"
		>
			<div brnTabsList>
				<button brnTabsTrigger value="a" data-testid="freed-a">A</button>
				<button brnTabsTrigger value="b" data-testid="freed-b">B</button>
			</div>
			<div brnTabsContent value="a">A</div>
			<div brnTabsContent value="b" data-testid="freed-panel-b">B</div>
		</div>
	`,
})
class Freed {
	public readonly value = signal<string | undefined>('b');
	public readonly changes: unknown[] = [];
	public readonly details: unknown[] = [];
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function mouse(type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', element: HTMLElement): Promise<void> {
	const frame = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0, width: window.innerWidth };
	const scale = window.innerWidth > 0 ? frame.width / window.innerWidth : 1;
	const rect = element.getBoundingClientRect();
	await cdp().send('Input.dispatchMouseEvent', {
		type,
		x: frame.left + (rect.left + rect.width / 2) * scale,
		y: frame.top + (rect.top + rect.height / 2) * scale,
		button: type === 'mouseMoved' ? 'none' : 'left',
		buttons: type === 'mouseReleased' ? 0 : 1,
		clickCount: 1,
	});
}

describe('the paginated list while a paginator is held', () => {
	it('stops scrolling when the press is dragged off the button inside the list and released there', async () => {
		const fixture = await mount(Paged);
		const list = fixture.componentInstance.list();
		expect(list.showPaginationControls()).toBe(true);
		expect(list.scrollDistance()).toBe(0);

		await mouse('mouseMoved', get('next'));
		await mouse('mousePressed', get('next'));
		await wait(1000);
		expect(list.state().kind).toBe('holding');
		expect(list.scrollDistance()).toBeGreaterThan(0);

		const inside = document.elementFromPoint(
			get('list').getBoundingClientRect().left + 150,
			get('list').getBoundingClientRect().top + 15,
		);
		expect(inside?.getAttribute('role')).toBe('tab');
		await mouse('mouseMoved', inside as HTMLElement);
		expect(list.state().kind).toBe('holding');
		await mouse('mouseReleased', inside as HTMLElement);
		await settle(fixture);

		expect(list.state().kind).toBe('resting');
		const stopped = list.scrollDistance();
		expect(stopped).toBeLessThan(list.state().max);
		await wait(400);
		await settle(fixture);
		expect(list.scrollDistance()).toBe(stopped);
	});

	it('pages once for a click and not at all for a secondary button', async () => {
		const fixture = await mount(Paged);
		const list = fixture.componentInstance.list();
		get('next').dispatchEvent(new MouseEvent('mousedown', { button: 2, bubbles: true }));
		expect(list.state().kind).toBe('resting');
		await click(fixture, get('next'));
		const view = list.metrics()?.view ?? 0;
		expect(view).toBeGreaterThan(0);
		expect(list.scrollDistance()).toBeCloseTo(view / 3, 5);
	});
});

describe('a panel whose value comes from elsewhere', () => {
	it('follows the value of its presence, and its lazy template follows the panel', async () => {
		const fixture = await mount(Inherited);
		const panel = get('panel');
		expect(panel).not.toHaveAttribute('hidden');
		expect(get('tab-a')).toHaveAttribute('aria-controls', panel.id);
		expect(get('tab-b')).not.toHaveAttribute('aria-controls');
		expect(panel).toHaveAttribute('aria-labelledby', get('tab-a').id);
		expect(get('inner')).toBeInTheDocument();

		fixture.componentInstance.value.set('b');
		await settle(fixture);
		expect(get('panel')).toBe(panel);
		expect(panel).toHaveAttribute('hidden');
		expect(panel).toHaveAttribute('inert');
		expect(get('tab-a')).not.toHaveAttribute('aria-controls');
		expect(get('tab-b')).toHaveAttribute('aria-controls', panel.id);
		expect(panel).toHaveAttribute('aria-labelledby', get('tab-b').id);

		await click(fixture, get('tab-b'));
		expect(panel).not.toHaveAttribute('hidden');
		expect(panel).not.toHaveAttribute('inert');
		expect(panel).toHaveAttribute('tabindex', '0');
	});

	it('renders a lazy template the first time the presence moves its panel to the selected tab', async () => {
		const fixture = await mount(Inherited, (host) => host.value.set('b'));
		expect(find('inner')).toBeNull();
		fixture.componentInstance.value.set('a');
		await settle(fixture);
		expect(get('inner')).toBeInTheDocument();
		expect(get('panel')).not.toHaveAttribute('hidden');
	});

	it('renders a lazy template when the value of its content changes to the selected tab', async () => {
		const fixture = await mount(LazyMoved);
		expect(find('inner')).toBeNull();
		expect(get('panel')).toHaveAttribute('hidden');
		fixture.componentInstance.value.set('a');
		await settle(fixture);
		expect(get('inner')).toBeInTheDocument();
		expect(get('panel')).not.toHaveAttribute('hidden');
		fixture.componentInstance.value.set('b');
		await settle(fixture);
		expect(get('inner')).toBeInTheDocument();
		expect(get('panel')).toHaveAttribute('hidden');
	});
});

describe('the first value of numeric tabs', () => {
	it.each([
		['brnTabs [value]="2"', true],
		['[defaultValue]="2"', false],
	])('given by %s is not an activation away from the implicit 0', async (_name, controlled) => {
		await mount(Numbered, (host) => host.controlled.set(controlled));
		expect(get('tab-2')).toHaveAttribute('aria-selected', 'true');
		expect(get('panel-2')).not.toHaveAttribute('hidden');
		for (const testId of ['root', 'list', 'tab-0', 'tab-2', 'panel-2']) {
			expect(get(testId)).toHaveAttribute('data-activation-direction', 'none');
		}
	});
});

describe('the paginated list and a role="tab" element it does not know', () => {
	it('reports no focused index for it', async () => {
		const fixture = await mount(Stranger);
		get('stranger').focus();
		await settle(fixture);
		expect(fixture.componentInstance.focused).toEqual([]);
		get('tab-a').focus();
		await settle(fixture);
		expect(fixture.componentInstance.focused).toEqual([0]);
	});
});

describe('tabs nested inside a presence of outer tabs', () => {
	it('show their own selected panel, switch on their own, and go away with the outer panel', async () => {
		const fixture = await mount(NestedInPresence);
		expect(get('outer-panel-1')).not.toHaveAttribute('hidden');
		expect(get('inner-tab-1')).toHaveAttribute('aria-selected', 'true');
		expect(get('inner-panel-1')).not.toHaveAttribute('hidden');
		expect(get('inner-panel-1')).not.toHaveAttribute('inert');
		expect(get('inner-panel-1')).toHaveAttribute('tabindex', '0');
		expect(get('inner-panel-1')).toHaveAttribute('aria-labelledby', get('inner-tab-1').id);
		expect(get('inner-panel-2')).toHaveAttribute('hidden');
		expect(get('inner-panel-2')).toHaveAttribute('inert');
		expect(get('inner-panel-2')).toHaveAttribute('tabindex', '-1');

		await click(fixture, get('inner-tab-2'));
		expect(get('inner-tab-2')).toHaveAttribute('aria-selected', 'true');
		expect(get('inner-panel-2')).not.toHaveAttribute('hidden');
		expect(get('inner-panel-2')).not.toHaveAttribute('inert');
		expect(get('inner-panel-2')).toHaveAttribute('tabindex', '0');
		expect(get('inner-panel-1')).toHaveAttribute('hidden');
		expect(get('outer-tab-1')).toHaveAttribute('aria-selected', 'true');
		expect(get('outer-panel-1')).not.toHaveAttribute('hidden');

		await click(fixture, get('outer-tab-2'));
		expect(get('outer-panel-2')).not.toHaveAttribute('hidden');
		expect(find('outer-panel-1')).toBeNull();
		expect(find('inner-root')).toBeNull();
		expect(find('inner-panel-2')).toBeNull();
	});
});

describe('a listener of the change that throws', () => {
	it('is reported to the ErrorHandler and leaves the tabs able to change', async () => {
		const handled: unknown[] = [];
		TestBed.configureTestingModule({
			providers: [{ provide: ErrorHandler, useValue: { handleError: (error: unknown) => handled.push(error) } }],
		});
		const fixture = await mount(Throwing);
		const tabs = fixture.componentInstance.tabs();
		const failure = new Error('listener failed');
		const thrown: unknown[] = [];
		tabs.valueChangeDetails.subscribe((details) => {
			if (details.reason !== 'none' || thrown.length > 0) return;
			thrown.push(failure);
			throw failure;
		});

		await click(fixture, get('tab-b'));
		expect(thrown).toEqual([failure]);
		expect(handled).toEqual([failure]);
		expect(tabs.machine().kind).toBe('resting');
		expect(get('tab-b')).toHaveAttribute('aria-selected', 'true');

		await click(fixture, get('tab-c'));
		expect(tabs.machine().kind).toBe('resting');
		expect(get('tab-c')).toHaveAttribute('aria-selected', 'true');
		expect(handled).toEqual([failure]);
	});

	it('is caught by the runner itself when the output lets it through, and the ask is still answered', () => {
		const failure = new Error('emit failed');
		const handled: unknown[] = [];
		const sent: unknown[] = [];
		const throwing = {
			emit: () => {
				throw failure;
			},
		};
		const target = {
			errors: { handleError: (error: unknown) => handled.push(error) },
			valueChangeDetails: throwing,
			valueChange: throwing,
			tabActivated: throwing,
			send: (event: unknown) => sent.push(event),
		} as unknown as BrnTabsRunTarget;

		brnRunTabsCommand({ type: 'ask-change', ask: 3, value: 'b', direction: 'right', source: null }, target);
		expect(handled).toEqual([failure]);
		expect(sent).toEqual([{ type: 'change-answered', ask: 3 }]);

		brnRunTabsCommand({ type: 'announce-change', value: 'b', reason: 'initial' }, target);
		expect(handled).toEqual([failure, failure, failure]);
		brnRunTabsCommand({ type: 'emit-value-change', value: 'b' }, target);
		brnRunTabsCommand({ type: 'emit-activated', value: 'b' }, target);
		expect(handled).toHaveLength(5);
	});
});

describe('selectFocusedIndex of the paginated list', () => {
	describe.each([
		['a button', true],
		['a div', false],
	])('with %s as the tab', (_name, buttons) => {
		it.each([
			['Enter', '{Enter}'],
			['Space', ' '],
		])(
			'is emitted once, with the index of the tab, when %s activates a tab that is not selected',
			async (_key, keys) => {
				const fixture = await mount(KeyActivated, (host) => host.buttons.set(buttons));
				const host = fixture.componentInstance;
				get('key-B').focus();
				await settle(fixture);
				expect(get('key-B')).toHaveAttribute('aria-selected', 'false');

				await userEvent.keyboard(keys);
				await settle(fixture);
				expect(host.indexes).toEqual([1]);
				expect(host.changes).toEqual(['B']);
				expect(host.activations).toEqual(['B']);
				expect(get('key-B')).toHaveAttribute('aria-selected', 'true');

				await userEvent.keyboard(keys);
				await settle(fixture);
				expect(host.indexes).toEqual([1]);
				expect(host.changes).toEqual(['B']);
				expect(host.activations).toEqual(['B', 'B']);
			},
		);
	});

	it.each([
		['a button', true],
		['a div', false],
	])('is not emitted when a script clicks %s, which still activates the tab', async (_name, buttons) => {
		const fixture = await mount(KeyActivated, (host) => host.buttons.set(buttons));
		const host = fixture.componentInstance;
		get('key-B').click();
		await settle(fixture);
		expect(get('key-B')).toHaveAttribute('aria-selected', 'true');
		expect(host.changes).toEqual(['B']);
		expect(host.activations).toEqual(['B']);
		expect(host.indexes).toEqual([]);
	});

	it.each([
		['a button', true],
		['a div', false],
	])('ignores the repeats of a held Enter on %s', async (_name, buttons) => {
		const fixture = await mount(KeyActivated, (host) => host.buttons.set(buttons));
		const host = fixture.componentInstance;
		get('key-B').focus();
		await settle(fixture);
		const repeat = new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true });
		get('key-B').dispatchEvent(repeat);
		await settle(fixture);
		expect(repeat.defaultPrevented).toBe(true);
		expect(host.activations).toEqual([]);
		expect(host.indexes).toEqual([]);
		expect(get('key-B')).toHaveAttribute('aria-selected', 'false');
	});

	it('is not emitted when the key has a modifier, although a native button still activates', async () => {
		const fixture = await mount(KeyActivated);
		get('key-C').focus();
		await settle(fixture);
		await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
		await settle(fixture);
		expect(get('key-C')).toHaveAttribute('aria-selected', 'true');
		expect(fixture.componentInstance.indexes).toEqual([]);
	});
});

describe('a link as the tab', () => {
	it('is activated once by Enter, through the click of the browser', async () => {
		const fixture = await mount(Links);
		const host = fixture.componentInstance;
		get('link-b').focus();
		await settle(fixture);
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(host.changes).toEqual(['b']);
		expect(host.activations).toEqual(['b']);
		expect(get('link-b')).toHaveAttribute('aria-selected', 'true');
	});

	it('is activated once by Space, which a link does not turn into a click', async () => {
		const fixture = await mount(Links);
		const host = fixture.componentInstance;
		get('link-c').focus();
		await settle(fixture);
		await userEvent.keyboard(' ');
		await settle(fixture);
		expect(host.changes).toEqual(['c']);
		expect(host.activations).toEqual(['c']);
		expect(get('link-c')).toHaveAttribute('aria-selected', 'true');
	});
});

describe('select() on uncontrolled tabs', () => {
	it.each([
		['a disabled tab', 'b'],
		['a value without a tab', 'zzz'],
	])('leaves the selection alone and emits nothing for %s', async (_name, value) => {
		const fixture = await mount(Selecting);
		const host = fixture.componentInstance;
		expect(get('tab-c')).toHaveAttribute('aria-selected', 'true');
		expect(host.changes).toEqual([]);
		expect(host.details).toEqual([]);

		host.tabs().select(value);
		await settle(fixture);
		expect(get('tab-c')).toHaveAttribute('aria-selected', 'true');
		expect(get('tab-a')).toHaveAttribute('aria-selected', 'false');
		expect(host.tabs().machine().kind).toBe('resting');
		expect(host.changes).toEqual([]);
		expect(host.details).toEqual([]);

		host.tabs().select('a');
		await settle(fixture);
		expect(get('tab-a')).toHaveAttribute('aria-selected', 'true');
		expect(host.changes).toEqual(['a']);
		expect(host.details).toEqual(['a']);
	});
});

describe('a touch tap on a tab, whose focus comes after the pointer has ended', () => {
	it.each([
		['uncontrolled', false],
		['controlled by a parent that does not follow', true],
	])('is one change and one activation (%s)', async (_name, controlled) => {
		const fixture = await mount(Tapped, (host) => host.controlled.set(controlled));
		const host = fixture.componentInstance;
		const tab = get('tap-b');
		tab.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerType: 'touch', bubbles: true }));
		tab.dispatchEvent(new PointerEvent('pointerup', { button: 0, pointerType: 'touch', bubbles: true }));
		tab.focus();
		tab.dispatchEvent(new MouseEvent('click', { button: 0, detail: 1, bubbles: true, cancelable: true }));
		await settle(fixture);
		expect(host.changes).toEqual(['b']);
		expect(host.activations).toEqual(['b']);
		expect(tab).toHaveAttribute('aria-selected', controlled ? 'false' : 'true');
	});
});

describe('tabs and panels that only change their order', () => {
	it('give the panels their new index and move the indicator, without any resize', async () => {
		const fixture = await mount(Reordered);
		const indexes = (): (string | null)[] =>
			['A', 'B', 'C'].map((key) => get(`moved-panel-${key}`).getAttribute('data-index'));
		const left = (): string => get('moved-indicator').style.getPropertyValue('--active-tab-left');
		expect(indexes()).toEqual(['0', '1', '2']);
		expect(left()).toBe('0px');
		const tab = get('moved-tab-A');

		fixture.componentInstance.keys.set(['C', 'A', 'B']);
		await settle(fixture);
		expect(get('moved-tab-A')).toBe(tab);
		expect(indexes()).toEqual(['1', '2', '0']);
		expect(left()).toBe('100px');
		expect(get('moved-tab-A')).toHaveAttribute('aria-selected', 'true');
	});

	it('make the paginated list report the new index of a focused tab', async () => {
		const fixture = await mount(ReorderedPaginated);
		const host = fixture.componentInstance;
		get('moved-tab-C').focus();
		await settle(fixture);
		expect(host.focused).toEqual([2]);

		host.keys.set(['C', 'A', 'B']);
		await settle(fixture);
		get('moved-tab-A').focus();
		await settle(fixture);
		get('moved-tab-C').focus();
		await settle(fixture);
		expect(host.focused).toEqual([2, 1, 0]);
	});
});

describe('a list that says activateOnFocus, swapped for a list that says nothing', () => {
	it('takes its setting with it', async () => {
		const fixture = await mount(SwappedLists);
		const host = fixture.componentInstance;
		const selectedTab = (): string | undefined =>
			['a', 'b', 'c'].find((key) => get(`swapped-${key}`).getAttribute('aria-selected') === 'true');

		get(`swapped-${selectedTab()}`).focus();
		await settle(fixture);
		await userEvent.keyboard('{ArrowRight}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('swapped-b'));
		expect(selectedTab()).toBe('a');

		host.narrow.set(false);
		await settle(fixture);
		expect(get('swapped-list')).not.toHaveAttribute('brntabspaginatedlist');
		get(`swapped-${selectedTab()}`).focus();
		await settle(fixture);
		await userEvent.keyboard('{ArrowRight}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('swapped-b'));
		expect(selectedTab()).toBe('b');

		host.narrow.set(true);
		await settle(fixture);
		get(`swapped-${selectedTab()}`).focus();
		await settle(fixture);
		await userEvent.keyboard('{ArrowRight}');
		await settle(fixture);
		expect(document.activeElement).toBe(get('swapped-c'));
		expect(selectedTab()).toBe('b');
	});
});

describe('tabs that start controlled and are set free later', () => {
	it('keep their tab without announcing an initial change, and then follow a click', async () => {
		const fixture = await mount(Freed);
		const host = fixture.componentInstance;
		expect(get('freed-b')).toHaveAttribute('aria-selected', 'true');
		expect(host.changes).toEqual([]);
		expect(host.details).toEqual([]);

		host.value.set(undefined);
		await settle(fixture);
		expect(get('freed-b')).toHaveAttribute('aria-selected', 'true');
		expect(get('freed-panel-b')).not.toHaveAttribute('hidden');
		expect(host.changes).toEqual([]);
		expect(host.details).toEqual([]);

		await click(fixture, get('freed-a'));
		expect(get('freed-a')).toHaveAttribute('aria-selected', 'true');
		expect(host.changes).toEqual(['a']);
		expect(host.details).toEqual(['none']);
	});
});

describe('scrollTo of the paginated list with a position that is not a number of pixels', () => {
	it('goes to the end, to the start, or nowhere, and does not throw', async () => {
		const fixture = await mount(Paged);
		const list = fixture.componentInstance.list();
		const max = list.state().max;
		expect(max).toBeGreaterThan(0);

		list.scrollTo(Number.POSITIVE_INFINITY);
		await settle(fixture);
		expect(list.scrollDistance()).toBe(max);
		list.scrollTo(Number.NaN);
		await settle(fixture);
		expect(list.scrollDistance()).toBe(max);
		list.scrollTo(Number.NEGATIVE_INFINITY);
		await settle(fixture);
		expect(list.scrollDistance()).toBe(0);
		list.scrollTo(120);
		await settle(fixture);
		expect(list.scrollDistance()).toBe(120);
	});
});
