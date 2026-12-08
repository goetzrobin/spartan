import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	inject,
	input,
	type OnChanges,
	provideZonelessChangeDetection,
	signal,
	type SimpleChanges,
	viewChild,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBrnTextDirection } from '@spartan-ng/brain/core';
import { BrnCompositeImports } from '../index';
import { BrnCompositeItem } from './brn-composite-item';
import { BrnCompositeRoot } from './brn-composite-root';
import { focus, focused, get, list, mount, press, settle, tabIndexes, walk } from './brn-composite-testing.test';
import { BRN_COMPOSITE_ROOT, provideBrnCompositeConfig } from './brn-composite-token';

@Directive({
	selector: '[brnTestTabs]',
	providers: [
		provideBrnCompositeConfig(() => {
			const tabs = inject(TestTabs);
			return { orientation: tabs.orientation, loopFocus: () => false, enableHomeAndEndKeys: () => true };
		}),
	],
	hostDirectives: [{ directive: BrnCompositeRoot, outputs: ['highlightedIndexChange'] }],
})
class TestTabs {
	public readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
	public readonly composite = inject(BRN_COMPOSITE_ROOT);
}

@Directive({
	selector: '[brnTestTab]',
	hostDirectives: [{ directive: BrnCompositeItem, inputs: ['disabled', 'focusableWhenDisabled'] }],
	host: { role: 'tab', '[attr.aria-selected]': 'selected()' },
})
class TestTab implements OnChanges {
	private readonly _item = inject(BrnCompositeItem);
	public readonly selected = input(false);

	ngOnChanges(changes: SimpleChanges<TestTab>): void {
		if (changes.selected !== undefined) this._item.changeInputs({ active: this.selected() });
	}
}

@Component({
	imports: [TestTabs, TestTab],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnTestTabs
			#tabs="brnCompositeRoot"
			[orientation]="orientation()"
			(highlightedIndexChange)="changes.push($event)"
		>
			@for (tab of names(); track tab) {
				<button
					brnTestTab
					type="button"
					[attr.data-testid]="tab"
					[selected]="tab === value()"
					[disabled]="tab === off()"
				>
					{{ tab }}
				</button>
			}
		</div>
		<button type="button" data-testid="outside">Outside</button>
	`,
})
class ComposedTabs {
	public readonly root = viewChild.required<BrnCompositeRoot>('tabs');
	public readonly names = signal(['a', 'b', 'c']);
	public readonly value = signal('b');
	public readonly off = signal<string | null>(null);
	public readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
	public readonly changes: number[] = [];
}

@Component({
	imports: [BrnCompositeImports],
	providers: [provideBrnTextDirection('rtl')],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot orientation="horizontal">
			<button brnCompositeItem type="button" data-testid="1">1</button>
			<button brnCompositeItem type="button" data-testid="2">2</button>
		</div>
	`,
})
class ProvidedDirection {}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div dir="rtl">
			<div brnCompositeRoot orientation="horizontal">
				<button brnCompositeItem type="button" data-testid="1">1</button>
				<button brnCompositeItem type="button" data-testid="2">2</button>
			</div>
		</div>
	`,
})
class InheritedDirection {}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div (keydown)="outer.push($event.key)">
			<div brnCompositeRoot [stopEventPropagation]="stop()">
				<button brnCompositeItem type="button" data-testid="1" (keydown)="pressed($event)">1</button>
				<button brnCompositeItem type="button" data-testid="2">2</button>
			</div>
		</div>
	`,
})
class Bubbling {
	public readonly stop = signal(true);
	public readonly veto = signal(false);
	public readonly outer: string[] = [];

	public pressed(event: KeyboardEvent): void {
		if (this.veto()) event.preventDefault();
	}
}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCompositeRoot
			orientation="vertical"
			data-testid="scroller"
			style="height: 60px; overflow: auto; position: relative"
		>
			@for (item of items; track item) {
				<button brnCompositeItem type="button" [attr.data-testid]="item" style="display: block; height: 30px">
					{{ item }}
				</button>
			}
		</div>
	`,
})
class Scrolling {
	public readonly items = ['1', '2', '3', '4', '5', '6'];
}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<div brnCompositeRoot (highlightedIndexChange)="changes.push($event)">
				@for (item of items; track item) {
					<button brnCompositeItem type="button" [attr.data-testid]="item">{{ item }}</button>
				}
			</div>
		}
	`,
})
class TornDown {
	public readonly shown = signal(true);
	public readonly items = ['1', '2', '3'];
	public readonly changes: number[] = [];
}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnCompositeRoot
			orientation="horizontal"
			data-testid="strip"
			style="display: flex; width: 120px; overflow: auto; position: relative"
		>
			@for (item of items; track item) {
				<button
					brnCompositeItem
					type="button"
					[attr.data-testid]="item"
					[active]="item === '6'"
					style="flex: none; width: 60px"
				>
					{{ item }}
				</button>
			}
		</div>
	`,
})
class Overflowing {
	public readonly items = ['1', '2', '3', '4', '5', '6', '7', '8'];
}

describe('composing a composite into another primitive', () => {
	async function tabs() {
		const fixture = TestBed.createComponent(ComposedTabs);
		await settle(fixture);
		return fixture;
	}

	it('lets a consumer provide the context itself [cmp-90, ng-cmp-6]', async () => {
		const fixture = await tabs();
		expect(tabIndexes('a', 'b', 'c')).toEqual(['-1', '0', '-1']);

		focus(fixture, get('b'));
		expect(walk(fixture, ['ArrowDown', 'ArrowRight', 'ArrowRight', 'Home'])).toEqual(['b', 'c', 'c', 'a']);
		expect(fixture.componentInstance.changes).toEqual([1, 2, 0]);
	});

	it('reads the options of the composing directive each time a key is pressed [ng-cmp-7]', async () => {
		const fixture = await tabs();
		fixture.componentInstance.orientation.set('vertical');
		await settle(fixture);
		focus(fixture, get('b'));
		expect(walk(fixture, ['ArrowRight', 'ArrowDown'])).toEqual(['b', 'c']);
	});

	it('moves the tab stop with the selection the composing directive reports, unless focus is inside [ng-cmp-8]', async () => {
		const fixture = await tabs();
		fixture.componentInstance.value.set('c');
		await settle(fixture);
		expect(tabIndexes('a', 'b', 'c')).toEqual(['-1', '-1', '0']);

		focus(fixture, get('a'));
		fixture.componentInstance.value.set('b');
		await settle(fixture);
		expect(tabIndexes('a', 'b', 'c')).toEqual(['0', '-1', '-1']);
	});

	it('passes an input of the composed item through the host directive [ng-cmp-9]', async () => {
		const fixture = await tabs();
		fixture.componentInstance.off.set('b');
		await settle(fixture);
		expect(tabIndexes('a', 'b', 'c')).toEqual(['0', '-1', '-1']);
		focus(fixture, get('a'));
		press(fixture, get('a'), 'ArrowRight');
		expect(get('c')).toHaveFocus();
	});
});

describe('BrnCompositeRoot: Angular specifics', () => {
	it('takes the text direction from provideBrnTextDirection [ng-cmp-10]', async () => {
		const fixture = TestBed.createComponent(ProvidedDirection);
		await settle(fixture);
		focus(fixture, get('1'));
		press(fixture, get('1'), 'ArrowLeft');
		expect(get('2')).toHaveFocus();
	});

	it('takes the text direction from the page when nothing sets it [ng-cmp-11]', async () => {
		const fixture = TestBed.createComponent(InheritedDirection);
		await settle(fixture);
		focus(fixture, get('1'));
		press(fixture, get('1'), 'ArrowLeft');
		expect(get('2')).toHaveFocus();
	});

	it('focuses the item under the pointer when highlightItemOnHover is set [ng-cmp-12]', async () => {
		const fixture = await mount((host) => {
			host.highlightItemOnHover.set(true);
			host.items.set([{ id: '1' }, { id: '2' }, { id: '3', disabled: true, focusableWhenDisabled: true }]);
		});
		get('2').dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
		fixture.detectChanges();
		expect(get('2')).toHaveFocus();
		expect(tabIndexes('1', '2')).toEqual(['-1', '0']);

		get('3').dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
		fixture.detectChanges();
		expect(get('2')).toHaveFocus();
	});

	it('leaves focus alone on hover unless highlightItemOnHover is set [ng-cmp-13]', async () => {
		const fixture = await mount();
		focus(fixture, get('1'));
		get('2').dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
		fixture.detectChanges();
		expect(get('1')).toHaveFocus();
	});

	it('updates the tab stop without zone.js [ng-cmp-14]', async () => {
		TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
		const fixture = TestBed.createComponent(ComposedTabs);
		await fixture.whenStable();
		expect(tabIndexes('a', 'b', 'c')).toEqual(['-1', '0', '-1']);

		get('b').focus();
		get('b').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
		await fixture.whenStable();
		expect(get('c')).toHaveFocus();
		expect(tabIndexes('a', 'b', 'c')).toEqual(['-1', '-1', '0']);

		fixture.componentInstance.names.set(['c', 'a', 'b']);
		await fixture.whenStable();
		get('c').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
		await fixture.whenStable();
		expect(get('a')).toHaveFocus();
	});

	it('relays a key pressed outside the root [ng-cmp-15]', async () => {
		const fixture = await mount();
		const relayed = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
		fixture.componentInstance.root().relayKeyboardEvent(relayed);
		fixture.detectChanges();
		expect(get('2')).toHaveFocus();
		expect(tabIndexes('1', '2')).toEqual(['-1', '0']);
	});

	it('moves the highlight when asked and reports it [ng-cmp-16]', async () => {
		const fixture = await mount();
		fixture.componentInstance.root().highlight(2);
		fixture.detectChanges();
		expect(tabIndexes('1', '2', '3')).toEqual(['-1', '-1', '0']);
		expect(fixture.componentInstance.changes).toEqual([2]);
		expect(fixture.componentInstance.root().currentIndex()).toBe(2);
		expect(fixture.componentInstance.root().highlightedItem()?.element).toBe(get('3'));
		expect(focused()).not.toBe('3');
	});

	it('moves the tab stop off an item that was hidden once syncTabStop is called [ng-cmp-17]', async () => {
		const fixture = await mount();
		get('1').style.display = 'none';
		fixture.componentInstance.root().syncTabStop();
		fixture.detectChanges();
		expect(tabIndexes('1', '2', '3')).toEqual(['-1', '0', '-1']);
	});

	it('leaves a key alone that a listener on the item already cancelled [ng-cmp-18]', async () => {
		const fixture = TestBed.createComponent(Bubbling);
		fixture.componentInstance.veto.set(true);
		await settle(fixture);
		focus(fixture, get('1'));
		press(fixture, get('1'), 'ArrowDown');
		expect(get('1')).toHaveFocus();
		expect(fixture.componentInstance.outer).toEqual(['ArrowDown']);
	});

	it('stops a handled key from bubbling unless stopEventPropagation is off [ng-cmp-19]', async () => {
		const fixture = TestBed.createComponent(Bubbling);
		await settle(fixture);
		focus(fixture, get('1'));
		press(fixture, get('1'), 'ArrowDown');
		expect(get('2')).toHaveFocus();
		expect(fixture.componentInstance.outer).toEqual([]);

		fixture.componentInstance.stop.set(false);
		await settle(fixture);
		press(fixture, get('2'), 'ArrowUp');
		expect(get('1')).toHaveFocus();
		expect(fixture.componentInstance.outer).toEqual(['ArrowUp']);
	});

	it('does not emit after the root is destroyed [ng-cmp-20]', async () => {
		const warn = vi.spyOn(console, 'warn');
		const fixture = await mount((host) => host.items.set(list('1', '2', '3')));
		const root = fixture.componentInstance.root();
		focus(fixture, get('3'));
		fixture.destroy();
		const emitted = fixture.componentInstance.changes.length;
		root.highlight(1);
		root.syncTabStop();
		const warned = warn.mock.calls.length;
		warn.mockRestore();
		expect(warned).toBe(0);
		expect(fixture.componentInstance.changes).toHaveLength(emitted);
		expect(root.state().kind).toBe('destroyed');
	});

	it('reports nothing while a root and its @for items are torn down together [ng-cmp-38]', async () => {
		const fixture = TestBed.createComponent(TornDown);
		await settle(fixture);
		focus(fixture, get('3'));
		expect(fixture.componentInstance.changes).toEqual([2]);

		fixture.componentInstance.shown.set(false);
		await settle(fixture);
		expect(document.querySelector('[data-testid="3"]')).toBeNull();
		expect(fixture.componentInstance.changes).toEqual([2]);
	});

	it('passes only the inputs that changed, so what a composing directive reported stays [ng-cmp-40]', async () => {
		const fixture = TestBed.createComponent(ComposedTabs);
		fixture.componentInstance.value.set('c');
		fixture.componentInstance.off.set('c');
		await settle(fixture);
		expect(tabIndexes('a', 'b', 'c')).toEqual(['0', '-1', '-1']);

		fixture.componentInstance.off.set(null);
		await settle(fixture);
		expect(tabIndexes('a', 'b', 'c')).toEqual(['-1', '-1', '0']);
	});

	it('scrolls to the active item when the list first renders [ng-cmp-39]', async () => {
		const fixture = TestBed.createComponent(Overflowing);
		await settle(fixture);
		const strip = get('strip');
		expect(get('6')).toHaveAttribute('tabindex', '0');
		expect(strip.scrollLeft).toBe(get('6').offsetLeft + get('6').offsetWidth - strip.clientWidth);
		expect(strip.scrollLeft).toBeGreaterThan(0);
	});

	it('scrolls the root to the item the keys move to [ng-cmp-21, cmp-1]', async () => {
		const fixture = TestBed.createComponent(Scrolling);
		await settle(fixture);
		const scroller = get('scroller');
		focus(fixture, get('1'));
		expect(walk(fixture, ['ArrowDown', 'ArrowDown', 'ArrowDown'])).toEqual(['2', '3', '4']);
		expect(scroller.scrollTop).toBe(get('4').offsetTop + get('4').offsetHeight - scroller.clientHeight);

		press(fixture, get('4'), 'ArrowDown');
		press(fixture, get('5'), 'ArrowDown');
		press(fixture, get('6'), 'ArrowDown');
		expect(get('1')).toHaveFocus();
		expect(scroller.scrollTop).toBe(0);
	});

	it('exposes the index and the highlight of an item as signals [ng-cmp-22]', async () => {
		const fixture = await mount();
		const items = fixture.componentInstance.root().items();
		expect(items.map((item) => item?.highlighted())).toEqual([true, false, false]);
		focus(fixture, get('3'));
		expect(items.map((item) => item?.highlighted())).toEqual([false, false, true]);
		expect(items.map((item) => item?.index())).toEqual([0, 1, 2]);
	});
});
