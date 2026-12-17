import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCompositeImports } from '../index';
import { focus, focused, get, list, mount, press, settle, tabIndexes } from './brn-composite-testing.test';

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot orientation="vertical">
			<button brnCompositeItem type="button" data-testid="outer-1">Outer 1</button>
			<div brnCompositeRoot orientation="vertical">
				<button brnCompositeItem type="button" data-testid="inner-1">Inner 1</button>
				<button brnCompositeItem type="button" data-testid="inner-2">Inner 2</button>
			</div>
			<button brnCompositeItem type="button" data-testid="outer-2">Outer 2</button>
		</div>
	`,
})
class Nested {}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot [orientation]="orientation()" [loopFocus]="false">
			@for (item of items(); track item) {
				<button brnCompositeItem type="button" [attr.data-testid]="item">{{ item }}</button>
			}
		</div>
	`,
})
class Dynamic {
	public readonly items = signal(['a', 'b', 'c']);
	public readonly orientation = signal<'horizontal' | 'vertical'>('vertical');
}

describe('roving focus, as ng-primitives tests it', () => {
	it('should initialise correctly [ngp-rf-1]', async () => {
		await mount((host) => host.items.set([]));
		expect(get('root')).toBeInTheDocument();
	});

	it('should set tabindex="0" on the first item and "-1" on others [ngp-rf-2]', async () => {
		await mount();
		expect(tabIndexes('1', '2', '3')).toEqual(['0', '-1', '-1']);
	});

	it('does not move focus on a typed character unless typeahead is on [ngp-rf-3]', async () => {
		const fixture = await mount();
		focus(fixture, get('1'));
		expect(press(fixture, get('1'), 't')).toBe(true);
		expect(get('1')).toHaveFocus();
	});

	describe('vertical orientation', () => {
		it('should move focus with ArrowDown [ngp-rf-4]', async () => {
			const fixture = await mount((host) => host.orientation.set('vertical'));
			focus(fixture, get('1'));
			press(fixture, get('1'), 'ArrowDown');
			expect(tabIndexes('1', '2')).toEqual(['-1', '0']);
		});

		it('should move focus with ArrowUp [ngp-rf-5]', async () => {
			const fixture = await mount((host) => host.orientation.set('vertical'));
			get('2').click();
			press(fixture, get('2'), 'ArrowUp');
			expect(get('1')).toHaveAttribute('tabindex', '0');
		});
	});

	describe('horizontal orientation', () => {
		it('should move focus with ArrowRight [ngp-rf-6]', async () => {
			const fixture = await mount((host) => host.orientation.set('horizontal'));
			focus(fixture, get('1'));
			press(fixture, get('1'), 'ArrowRight');
			expect(tabIndexes('1', '2')).toEqual(['-1', '0']);
		});

		it('should move focus with ArrowLeft [ngp-rf-7]', async () => {
			const fixture = await mount((host) => host.orientation.set('horizontal'));
			get('2').click();
			press(fixture, get('2'), 'ArrowLeft');
			expect(get('1')).toHaveAttribute('tabindex', '0');
		});
	});

	describe('wrap behavior', () => {
		it('should wrap from last to first when wrap is enabled (default) [ngp-rf-8]', async () => {
			const fixture = await mount((host) => host.items.set(list('1', '2')));
			get('2').click();
			press(fixture, get('2'), 'ArrowDown');
			expect(get('1')).toHaveAttribute('tabindex', '0');
		});

		it('should not wrap when wrap is disabled [ngp-rf-9]', async () => {
			const fixture = await mount((host) => {
				host.items.set(list('1', '2'));
				host.loopFocus.set(false);
			});
			get('2').click();
			press(fixture, get('2'), 'ArrowDown');
			expect(get('2')).toHaveAttribute('tabindex', '0');
		});
	});

	describe('Home/End keys', () => {
		it('should navigate to first item with Home key [ngp-rf-10]', async () => {
			const fixture = await mount((host) => host.enableHomeAndEndKeys.set(true));
			get('3').click();
			press(fixture, get('3'), 'Home');
			expect(get('1')).toHaveAttribute('tabindex', '0');
		});

		it('should navigate to last item with End key [ngp-rf-11]', async () => {
			const fixture = await mount((host) => host.enableHomeAndEndKeys.set(true));
			focus(fixture, get('1'));
			press(fixture, get('1'), 'End');
			expect(get('3')).toHaveAttribute('tabindex', '0');
		});
	});

	it('should skip disabled items during navigation [ngp-rf-12]', async () => {
		const fixture = await mount((host) => host.items.set([{ id: '1' }, { id: '2', disabled: true }, { id: '3' }]));
		focus(fixture, get('1'));
		press(fixture, get('1'), 'ArrowDown');
		expect(get('3')).toHaveAttribute('tabindex', '0');
	});

	describe('click activation', () => {
		it('should activate item on click [ngp-rf-13]', async () => {
			const fixture = await mount((host) => host.items.set(list('1', '2')));
			get('2').click();
			fixture.detectChanges();
			expect(tabIndexes('1', '2')).toEqual(['-1', '0']);
		});

		it('should not move the tab stop when an item is clicked while the group is disabled [ngp-rf-14]', async () => {
			const fixture = await mount((host) => {
				host.items.set(list('1', '2'));
				host.disabled.set(true);
			});
			get('2').click();
			fixture.componentInstance.disabled.set(false);
			await settle(fixture);
			expect(tabIndexes('1', '2')).toEqual(['0', '-1']);
		});

		it('does not move the tab stop to a disabled item that is clicked [ng-cmp-27]', async () => {
			const fixture = await mount((host) => host.items.set([{ id: '1' }, { id: '2', disabled: true }]));
			get('2').click();
			fixture.detectChanges();
			expect(tabIndexes('1', '2')).toEqual(['0', '-1']);
		});
	});

	describe('programmatic focus', () => {
		it('should make an item the tab stop when it receives focus programmatically [ngp-rf-15]', async () => {
			const fixture = await mount();
			focus(fixture, get('2'));
			expect(tabIndexes('1', '2')).toEqual(['-1', '0']);
		});

		it('should navigate from a programmatically focused item [ngp-rf-16]', async () => {
			const fixture = await mount();
			focus(fixture, get('2'));
			press(fixture, get('2'), 'ArrowDown');
			expect(get('3')).toHaveFocus();
			expect(get('3')).toHaveAttribute('tabindex', '0');
		});

		it('should not move the tab stop when an item is focused while the group is disabled [ngp-rf-18]', async () => {
			const fixture = await mount((host) => {
				host.items.set(list('1', '2'));
				host.disabled.set(true);
			});
			expect(tabIndexes('1', '2')).toEqual(['-1', '-1']);
			focus(fixture, get('2'));
			fixture.componentInstance.disabled.set(false);
			await settle(fixture);
			expect(tabIndexes('1', '2')).toEqual(['0', '-1']);
		});
	});

	describe('nested groups', () => {
		it('should create its own group below an isolated parent group [ngp-rf-20]', async () => {
			const fixture = TestBed.createComponent(Nested);
			await settle(fixture);
			expect(tabIndexes('outer-1', 'inner-1', 'inner-2')).toEqual(['0', '0', '-1']);
			focus(fixture, get('inner-2'));
			press(fixture, get('inner-2'), 'ArrowDown');
			expect(get('inner-1')).toHaveFocus();
		});

		it('should create its own group without inheriting below an isolated parent group [ngp-rf-21]', async () => {
			const fixture = TestBed.createComponent(Nested);
			await settle(fixture);
			expect(tabIndexes('outer-1', 'outer-2', 'inner-1', 'inner-2')).toEqual(['0', '-1', '0', '-1']);

			focus(fixture, get('inner-1'));
			press(fixture, get('inner-1'), 'ArrowDown');
			expect(get('inner-2')).toHaveFocus();

			focus(fixture, get('outer-1'));
			press(fixture, get('outer-1'), 'ArrowDown');
			expect(get('outer-2')).toHaveFocus();
			expect(tabIndexes('inner-1', 'inner-2')).toEqual(['-1', '0']);
		});
	});

	describe('with changing items', () => {
		it('should switch navigation keys when the orientation is set through the state [ngp-rf-22]', async () => {
			const fixture = TestBed.createComponent(Dynamic);
			await settle(fixture);
			fixture.componentInstance.orientation.set('horizontal');
			fixture.detectChanges();
			focus(fixture, get('a'));
			press(fixture, get('a'), 'ArrowDown');
			expect(get('a')).toHaveFocus();
			press(fixture, get('a'), 'ArrowRight');
			expect(get('b')).toHaveFocus();
		});

		it('should navigate in DOM order after the items are reordered [ngp-rf-23]', async () => {
			const fixture = TestBed.createComponent(Dynamic);
			await settle(fixture);
			fixture.componentInstance.items.set(['c', 'a', 'b']);
			fixture.detectChanges();
			get('a').focus();
			press(fixture, get('a'), 'ArrowUp');
			expect(get('c')).toHaveFocus();
		});

		it('should navigate in DOM order to an item inserted before the existing ones [ngp-rf-24]', async () => {
			const fixture = TestBed.createComponent(Dynamic);
			await settle(fixture);
			fixture.componentInstance.items.set(['z', 'a', 'b', 'c']);
			fixture.detectChanges();
			get('a').focus();
			press(fixture, get('a'), 'ArrowUp');
			expect(get('z')).toHaveFocus();
		});

		it('should move the tab stop to a remaining item when the tab stop is removed [ngp-rf-25]', async () => {
			const fixture = TestBed.createComponent(Dynamic);
			await settle(fixture);
			expect(get('a')).toHaveAttribute('tabindex', '0');
			fixture.componentInstance.items.set(['b', 'c']);
			fixture.detectChanges();
			expect(get('b')).toHaveAttribute('tabindex', '0');
		});
	});

	it('lets a disabled item that receives focus keep the tab stop, as Base UI does [ng-cmp-5]', async () => {
		const fixture = await mount((host) => host.items.set([{ id: '1' }, { id: '2', disabled: true }]));
		focus(fixture, get('2'));
		expect(tabIndexes('1', '2')).toEqual(['-1', '0']);
		expect(focused()).toBe('2');
	});
});
