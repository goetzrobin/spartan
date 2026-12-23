import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnComboboxImports } from '../index';
import { find, get, settle, until, visibleOptions } from './brn-combobox-testing.test';

const MANY = Array.from({ length: 50 }, (_, index) => `item-${index}`);
const MIXED = Array.from({ length: 50 }, (_, index) => (index < 25 ? `alpha-${index}` : `beta-${index - 25}`));

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox [autoHighlight]="autoHighlight()">
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div data-testid="viewport" [style]="viewport()">
					<div data-testid="clip" [style]="clip()">
						<div brnComboboxList data-testid="list" [style]="list()">
							@for (item of items(); track item) {
								<div brnComboboxItem [value]="item" style="height: 20px">{{ item }}</div>
							}
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class ScrollHost {
	public readonly items = signal<readonly string[]>(MANY);
	public readonly autoHighlight = signal(false);
	public readonly viewport = signal('');
	public readonly clip = signal('');
	public readonly list = signal('');
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCombobox
			[filter]="null"
			[autoHighlight]="autoHighlight()"
			[inputValue]="text()"
			(inputValueChange)="text.set($event)"
		>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup">
				<div brnComboboxList data-testid="list" style="max-height: 100px; overflow-y: auto; overflow-anchor: none">
					@for (item of shown(); track item) {
						<div brnComboboxItem [value]="item" style="height: 20px">{{ item }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ControlledHost {
	public readonly text = signal('');
	public readonly autoHighlight = signal(false);
	public readonly reorders = signal(false);
	public readonly shown = computed(() => {
		if (!this.reorders()) return MIXED.filter((item) => item.startsWith(this.text()));
		return this.text() === '' ? MANY : [...MANY].reverse();
	});
}

@Component({
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #dialog role="dialog" data-testid="dialog" style="height: 80px; overflow-y: auto; overflow-anchor: none">
			<div style="height: 100px"></div>
			<div brnCombobox [open]="true">
				<input brnComboboxInput data-testid="input" />
				<div brnComboboxPopup *brnComboboxPortal="let ctx; container: dialog" data-testid="popup">
					<div brnComboboxList data-testid="list">
						@for (item of items; track item) {
							<div brnComboboxItem [value]="item">{{ item }}</div>
						}
					</div>
				</div>
			</div>
		</div>
	`,
})
class DialogHost {
	public readonly items = MANY;
}

@Component({
	selector: 'brn-shadowed-list',
	imports: [BrnComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.ShadowDom,
	template: `
		<div brnComboboxList data-testid="list" style="max-height: 100px; overflow-y: auto">
			@for (item of items; track item) {
				<div brnComboboxItem [value]="item" style="height: 20px">{{ item }}</div>
			}
		</div>
	`,
})
class ShadowedList {
	public readonly items = MANY;
}

@Component({
	imports: [BrnComboboxImports, ShadowedList],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCombobox>
			<input brnComboboxInput data-testid="input" />
			<div brnComboboxPopup *brnComboboxPortal data-testid="popup"><brn-shadowed-list data-testid="shadowed" /></div>
		</div>
	`,
})
class ShadowHost {}

describe('ComboboxRoot.test.tsx › scroll reset on input value change', () => {
	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function open<Host>(host: new () => Host, setup: (host: Host) => void = () => undefined): Promise<void> {
		const created = TestBed.createComponent(host);
		fixture = created;
		setup(created.componentInstance);
		await settle(fixture);
		await userEvent.click(get('input'));
		await until(fixture, () => {
			expect(find('popup')?.hasAttribute('data-open')).toBe(true);
		});
		await settle(fixture);
	}

	async function scrollThenType(id: string, text: string): Promise<void> {
		get(id).scrollTop = 40;
		expect(get(id).scrollTop).toBe(40);
		await userEvent.keyboard(text);
		await settle(fixture);
	}

	const SCROLLS = 'max-height: 100px; overflow-y: auto';

	it('resets the list scroll position to the top when the query changes [cbx-501]', async () => {
		await open(ScrollHost, (host) => {
			host.items.set(MIXED);
			host.list.set(SCROLLS);
		});
		await scrollThenType('list', 'b');
		expect(visibleOptions()).toHaveLength(25);
		expect(get('list').scrollTop).toBe(0);
	});

	it('resets manually filtered children without deferring the reset until hover [cbx-502]', async () => {
		await open(ControlledHost);
		await scrollThenType('list', 'b');
		expect(visibleOptions()).toHaveLength(25);
		expect(get('list').scrollTop).toBe(0);

		get('list').scrollTop = 40;
		const option = visibleOptions()[4];
		if (option === undefined) throw new Error('no fifth option');
		await userEvent.hover(option);
		await until(fixture, () => {
			expect(option.hasAttribute('data-highlighted')).toBe(true);
		});
		expect(get('list').scrollTop).toBe(40);
	});

	it.each([
		{
			title: 'resets the scroll position of a scrollable wrapper around the list [cbx-503]',
			list: 'overflow-y: auto',
			clip: '',
		},
		{
			title: 'skips clipping ancestors when finding the scroll container [cbx-504]',
			list: '',
			clip: 'overflow-y: clip',
		},
		{ title: 'skips a clipping ancestor that overflows', list: '', clip: 'overflow-y: clip; height: 500px' },
	])('$title', async ({ list, clip }) => {
		await open(ScrollHost, (host) => {
			host.viewport.set(SCROLLS);
			host.list.set(list);
			host.clip.set(clip);
		});
		await scrollThenType('viewport', 'item-1');
		expect(get('viewport').scrollTop).toBe(0);
	});

	it.each([
		{ items: MANY, text: 'item-1', style: SCROLLS },
		{ items: MIXED, text: 'b', style: SCROLLS },
		{ items: MIXED, text: 'b', style: `${SCROLLS}; overflow-anchor: none` },
	])('keeps the auto-highlighted first item in view after typing $text [cbx-505]', async ({ items, text, style }) => {
		await open(ScrollHost, (host) => {
			host.items.set(items);
			host.autoHighlight.set(true);
			host.list.set(style);
		});
		await scrollThenType('list', text);
		expect(visibleOptions()[0]?.hasAttribute('data-highlighted')).toBe(true);
		expect(get('list').scrollTop).toBe(0);
	});

	it('keeps the auto-highlighted first item in view when the app holds the text and filters', async () => {
		await open(ControlledHost, (host) => {
			host.autoHighlight.set(true);
		});
		await scrollThenType('list', 'b');
		expect(visibleOptions()[0]?.hasAttribute('data-highlighted')).toBe(true);
		expect(get('list').scrollTop).toBe(0);
	});

	it('resets the scroll container when filtering reorders retained items [cbx-506]', async () => {
		await open(ControlledHost, (host) => {
			host.reorders.set(true);
		});
		await scrollThenType('list', 'x');
		expect(visibleOptions()[0]?.textContent.trim()).toBe('item-49');
		expect(get('list').scrollTop).toBe(0);
	});

	it('resets only the nearest of two scrollable elements in the popup', async () => {
		await open(ScrollHost, (host) => {
			host.viewport.set('height: 60px; overflow-y: auto; overflow-anchor: none');
			host.list.set(SCROLLS);
		});
		get('viewport').scrollTop = 20;
		await scrollThenType('list', 'item-1');
		expect(get('list').scrollTop).toBe(0);
		expect(get('viewport').scrollTop).toBe(20);
	});

	it('resets a list inside a component with a shadow root in the popup', async () => {
		await open(ShadowHost);
		const list = get('shadowed').shadowRoot?.querySelector<HTMLElement>('[data-testid="list"]') ?? null;
		if (list === null) throw new Error('no list in the shadow root');
		list.scrollTop = 40;
		expect(list.scrollTop).toBe(40);
		await userEvent.keyboard('item-1');
		await settle(fixture);
		expect(list.scrollTop).toBe(0);
	});

	it('scrolls to the item that is highlighted once the list has rendered, not to one before it', async () => {
		await open(ScrollHost, (host) => {
			host.list.set(SCROLLS);
		});
		const scrolled = vi.spyOn(HTMLElement.prototype, 'scrollIntoView');
		for (let press = 0; press < 3; press += 1) {
			get('input').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
		}
		await settle(fixture);
		const contexts = [...scrolled.mock.contexts];
		scrolled.mockRestore();
		expect(contexts).toEqual([visibleOptions()[2]]);
	});

	it('does not reset a surrounding dialog [cbx-508]', async () => {
		await open(DialogHost);
		const dialog = get('dialog');
		dialog.scrollTop = dialog.scrollHeight;
		const scrolled = dialog.scrollTop;
		expect(scrolled).toBeGreaterThan(0);
		await userEvent.keyboard('item-1');
		await settle(fixture);
		expect(visibleOptions()).toHaveLength(11);
		expect(dialog.scrollTop).toBe(scrolled);
	});
});
