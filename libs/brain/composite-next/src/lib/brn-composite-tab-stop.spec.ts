import {
	afterNextRender,
	ChangeDetectionStrategy,
	Component,
	Directive,
	ElementRef,
	inject,
	input,
	signal,
	type AfterViewInit,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnCompositeImports } from '../index';
import { focus, get, list, mount, press, settle, tabIndexes, type TestItem } from './brn-composite-testing.test';

@Directive({ selector: '[brnTestFocusOnMount]' })
class FocusOnMount implements AfterViewInit {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	public readonly brnTestFocusOnMount = input<'view-init' | 'after-render'>('view-init');

	constructor() {
		afterNextRender(() => {
			if (this.brnTestFocusOnMount() === 'after-render') this._element.focus();
		});
	}

	ngAfterViewInit(): void {
		if (this.brnTestFocusOnMount() === 'view-init') this._element.focus();
	}
}

@Component({
	imports: [BrnCompositeImports, FocusOnMount],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="before">Before</button>
		<div brnCompositeRoot>
			<button brnCompositeItem type="button" data-testid="first">First</button>
			@if (showSecond()) {
				<button brnCompositeItem type="button" data-testid="second" [brnTestFocusOnMount]="when()">Second</button>
			}
		</div>
	`,
})
class AutoFocused {
	public readonly showSecond = signal(true);
	public readonly when = signal<'view-init' | 'after-render'>('view-init');
}

describe('BrnCompositeRoot: prop disabledIndices', () => {
	it('moves the initial tab stop to the first enabled item when the default item is disabled [cmp-36]', async () => {
		await mount((host) => host.disabledIndices.set([0]));
		expect(tabIndexes('1', '2', '3')).toEqual(['-1', '0', '-1']);
	});

	it('keeps the initial tab stop when all items are disabled [cmp-37]', async () => {
		await mount((host) => {
			host.items.set(list('1', '2'));
			host.disabledIndices.set([0, 1]);
		});
		expect(tabIndexes('1', '2')).toEqual(['0', '-1']);
	});

	it('disables navigating item when their index is included [cmp-38]', async () => {
		const fixture = await mount((host) => {
			host.highlightedIndex.set(0);
			host.disabledIndices.set([1]);
		});
		focus(fixture, get('1'));

		press(fixture, get('1'), 'ArrowDown');
		expect(get('3')).toHaveAttribute('tabindex', '0');
		expect(get('3')).toHaveFocus();

		press(fixture, get('3'), 'ArrowUp');
		expect(get('1')).toHaveAttribute('tabindex', '0');
		expect(get('1')).toHaveFocus();
	});

	it('allows navigating items disabled in the DOM when their index is excluded [cmp-39]', async () => {
		const disabled: TestItem[] = ['1', '2', '3'].map((id) => ({ id, disabled: true }));
		const fixture = await mount((host) => {
			host.items.set(disabled);
			host.highlightedIndex.set(0);
			host.disabledIndices.set([]);
		});
		focus(fixture, get('1'));

		for (const [key, landed] of [
			['ArrowDown', '2'],
			['ArrowDown', '3'],
			['ArrowDown', '1'],
			['ArrowUp', '3'],
		] as const) {
			press(fixture, document.activeElement ?? document.body, key);
			expect(get(landed)).toHaveAttribute('tabindex', '0');
			expect(get(landed)).toHaveFocus();
		}
	});

	it('moves the tab stop off an item whose index becomes disabled later [ng-cmp-4]', async () => {
		const fixture = await mount();
		expect(tabIndexes('1', '2', '3')).toEqual(['0', '-1', '-1']);
		fixture.componentInstance.disabledIndices.set([0]);
		await settle(fixture);
		expect(tabIndexes('1', '2', '3')).toEqual(['-1', '0', '-1']);
	});
});

describe('BrnCompositeRoot: the tab stop', () => {
	it.each([
		{ name: 'while its view is created', when: 'view-init' as const },
		{ name: 'after the first render', when: 'after-render' as const },
	])('keeps the tab stop on an item focused $name [cmp-40]', async ({ when }) => {
		const fixture = TestBed.createComponent(AutoFocused);
		fixture.componentInstance.when.set(when);
		await settle(fixture);
		expect(get('second')).toHaveFocus();
		expect(get('second')).toHaveAttribute('tabindex', '0');
		expect(get('first')).toHaveAttribute('tabindex', '-1');

		focus(fixture, get('before'));
		await userEvent.keyboard('{Tab}');
		expect(get('second')).toHaveFocus();
	});

	it('moves the initial tab stop from a disabled active item to the first enabled item [cmp-41]', async () => {
		await mount((host) =>
			host.items.set([{ id: '1', disabled: true }, { id: '2', disabled: true, active: true }, { id: '3' }]),
		);
		expect(get('2')).toHaveAttribute('tabindex', '-1');
		expect(get('3')).toHaveAttribute('tabindex', '0');
	});

	it('keeps the initial tab stop on a disabled active item when every item is disabled [cmp-42]', async () => {
		await mount((host) =>
			host.items.set([
				{ id: '1', disabled: true },
				{ id: '2', disabled: true, active: true },
			]),
		);
		expect(tabIndexes('1', '2')).toEqual(['-1', '0']);
	});

	it('uses an active item explicit index as the initial highlighted index [cmp-14]', async () => {
		const fixture = await mount((host) => {
			host.highlightedIndex.set(0);
			host.items.set([
				{ id: 'two', index: 2, active: true },
				{ id: 'zero', index: 0 },
				{ id: 'one', index: 1 },
			]);
		});
		expect(fixture.componentInstance.changes).toContain(2);
		expect(fixture.componentInstance.changes.at(-1)).toBe(2);
		expect(get('two')).toHaveAttribute('tabindex', '0');
	});

	it.each([{ active: 'enabled' }, { active: 'disabled' }])(
		'resolves the initial tab stop by explicit index when the $active item is active [cmp-43]',
		async ({ active }) => {
			const fixture = await mount((host) => {
				host.highlightedIndex.set(0);
				host.items.set([
					{ id: 'one', index: 1, active: active === 'enabled' },
					{ id: 'three', index: 3, active: active === 'disabled', disabled: true },
				]);
			});
			expect(fixture.componentInstance.changes.at(-1)).toBe(1);
			expect(get('one')).toHaveAttribute('tabindex', '0');
		},
	);

	it('finds a focusable item for the initial tab stop when the root has no box [cmp-44]', async () => {
		await mount((host) => {
			host.rootDisplay.set('contents');
			host.items.set([{ id: '1', disabled: true, active: true }, { id: '2', display: 'none' }, { id: '3' }]);
		});
		expect(tabIndexes('1', '2', '3')).toEqual(['-1', '-1', '0']);
	});

	it('skips disabled and `hidden` items for the initial tab stop while an ancestor hides the composite [cmp-45]', async () => {
		await mount((host) => {
			host.ancestorHidden.set(true);
			host.items.set([{ id: '1', disabled: true, active: true }, { id: '2', hidden: true }, { id: '3' }]);
		});
		expect(tabIndexes('1', '2', '3')).toEqual(['-1', '-1', '0']);
	});

	it('moves the tab stop to an item that mounts later with autoFocus [cmp-46]', async () => {
		const fixture = TestBed.createComponent(AutoFocused);
		fixture.componentInstance.showSecond.set(false);
		await settle(fixture);
		expect(get('first')).toHaveAttribute('tabindex', '0');

		fixture.componentInstance.showSecond.set(true);
		await settle(fixture);
		expect(get('second')).toHaveFocus();
		expect(get('second')).toHaveAttribute('tabindex', '0');
		expect(get('first')).toHaveAttribute('tabindex', '-1');

		focus(fixture, get('before'));
		await userEvent.keyboard('{Tab}');
		expect(get('second')).toHaveFocus();
	});

	it('puts the active item in tab order [cmp-119]', async () => {
		await mount((host) => host.items.set([{ id: '1' }, { id: '2', active: true }, { id: '3' }]));
		expect(tabIndexes('1', '2', '3')).toEqual(['-1', '0', '-1']);
	});

	it('should allow to focus first tab when there are no active tabs [cmp-116]', async () => {
		await mount((host) => host.items.set(list('1', '2')));
		expect(tabIndexes('1', '2')).toEqual(['0', '-1']);
	});
});

describe('BrnCompositeRoot: item removal', () => {
	it('keeps the tab stop on the highlighted item when an earlier item is removed [cmp-47]', async () => {
		const fixture = await mount((host) => host.items.set(list('1', '2', '3', '4')));
		focus(fixture, get('1'));
		press(fixture, get('1'), 'ArrowDown');
		press(fixture, get('2'), 'ArrowDown');
		expect(get('3')).toHaveAttribute('tabindex', '0');

		fixture.componentInstance.items.set(list('2', '3', '4'));
		await settle(fixture);
		expect(tabIndexes('2', '3', '4')).toEqual(['-1', '0', '-1']);

		press(fixture, get('3'), 'ArrowDown');
		expect(get('4')).toHaveFocus();
	});

	it('moves the tab stop back into range when the highlighted item is removed [cmp-48]', async () => {
		const fixture = await mount();
		focus(fixture, get('1'));
		press(fixture, get('1'), 'ArrowDown');
		press(fixture, get('2'), 'ArrowDown');
		expect(get('3')).toHaveAttribute('tabindex', '0');

		fixture.componentInstance.items.set(list('1', '2'));
		await settle(fixture);
		expect(tabIndexes('1', '2')).toEqual(['0', '-1']);
	});

	it('moves the tab stop to the active item when the highlighted item is removed [cmp-49]', async () => {
		const withLast: TestItem[] = [{ id: '1' }, { id: '2' }, { id: '3', active: true }, { id: '4' }];
		const fixture = await mount((host) => host.items.set(withLast));
		expect(get('3')).toHaveAttribute('tabindex', '0');

		focus(fixture, get('3'));
		press(fixture, get('3'), 'ArrowDown');
		expect(get('4')).toHaveAttribute('tabindex', '0');

		fixture.componentInstance.items.set(withLast.slice(0, 3));
		await settle(fixture);
		expect(tabIndexes('1', '3')).toEqual(['-1', '0']);
	});

	it('skips items that cannot hold the tab stop [cmp-50]', async () => {
		const withLast: TestItem[] = [{ id: '1', display: 'none' }, { id: '2', disabled: true }, { id: '3' }, { id: '4' }];
		const fixture = await mount((host) => host.items.set(withLast));
		expect(get('3')).toHaveAttribute('tabindex', '0');

		focus(fixture, get('3'));
		press(fixture, get('3'), 'ArrowDown');
		expect(get('4')).toHaveAttribute('tabindex', '0');

		fixture.componentInstance.items.set(withLast.slice(0, 3));
		await settle(fixture);
		expect(tabIndexes('1', '2', '3')).toEqual(['-1', '-1', '0']);
	});

	it('keeps the tab stop in range when no item can hold it [cmp-51]', async () => {
		const withLast: TestItem[] = [{ id: '1', disabled: true }, { id: '2', disabled: true }, { id: '3' }];
		const fixture = await mount((host) => host.items.set(withLast));
		expect(get('3')).toHaveAttribute('tabindex', '0');

		fixture.componentInstance.items.set(withLast.slice(0, 2));
		await settle(fixture);
		expect(tabIndexes('1', '2')).toEqual(['0', '-1']);
	});
});
