import { NgTemplateOutlet } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	computed,
	contentChildren,
	Directive,
	inject,
	Injector,
	input,
	signal,
	type TemplateRef,
	viewChild,
} from '@angular/core';
import { By } from '@angular/platform-browser';
import { BRN_COMPOSITE_ROOT, BrnCompositeItem } from '@spartan-ng/brain/composite-next';
import { itemAt } from '@spartan-ng/brain/testing';
import { BrnTabs, BrnTabsImports } from '../index';
import { keyDown, list, tab } from './brn-tabs-ng-primitives-testing.test';
import { click, focus, get, mount, panels, press, settle } from './brn-tabs-testing.test';

@Directive({ selector: '[brnTestTabStopProbe]' })
class TabStopProbe {
	private readonly _item = inject(BrnCompositeItem);

	public readonly isTabStop = computed(() => this._item.highlighted());
}

@Directive({
	selector: '[brnTestForwardKeys]',
	host: { '(keydown)': 'onKeydown($event)' },
})
class ForwardKeys {
	private readonly _group = inject(BRN_COMPOSITE_ROOT, { optional: true });

	public onKeydown(event: KeyboardEvent): void {
		this._group?.relayKeyboardEvent(event);
	}
}

@Directive({ selector: '[brnTestInjector]', exportAs: 'brnTestInjector' })
class InjectorOf {
	public readonly injector = inject(Injector);
}

@Component({
	selector: 'brn-test-tab',
	imports: [BrnTabsImports, TabStopProbe, ForwardKeys],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-template #button>
			<button brnTabsTrigger [value]="value()" [disabled]="disabled()" brnTestTabStopProbe>{{ value() }}</button>
			<span [attr.data-testid]="value() + '-action'" tabindex="-1" brnTestForwardKeys>Action</span>
		</ng-template>
	`,
})
class TestTab {
	public readonly value = input.required<string>();
	public readonly disabled = input(false);
	public readonly button = viewChild.required<TemplateRef<void>>('button');
}

@Component({
	selector: 'brn-test-tabs',
	imports: [BrnTabsImports, NgTemplateOutlet, InjectorOf],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnTabs, inputs: ['orientation'], outputs: ['valueChange'] }],
	template: `
		<div brnTabsList [activateOnFocus]="false" brnTestInjector #listInjector="brnTestInjector">
			@for (tab of tabs(); track tab.value()) {
				<ng-container [ngTemplateOutlet]="tab.button()" [ngTemplateOutletInjector]="listInjector.injector" />
			}
		</div>
		<div brnTabsContent [value]="selected()">Panel {{ selected() }}</div>
	`,
})
class TestTabs {
	private readonly _tabs = inject(BrnTabs);
	public readonly tabs = contentChildren(TestTab);
	public readonly selected = computed(() => this._tabs.selectedValue());
}

@Component({
	imports: [TestTabs, TestTab],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-test-tabs [orientation]="orientation()" (valueChange)="changes.push($event)">
			<brn-test-tab value="one" />
			<brn-test-tab [disabled]="twoDisabled()" value="two" />
			<brn-test-tab value="three" />
		</brn-test-tabs>
	`,
})
class TabsHost {
	public readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
	public readonly twoDisabled = signal(false);
	public readonly changes: unknown[] = [];
}

describe('tabs-next: ng-primitives tabs-host-directive.test.ts (BrnTabs composed as a host directive)', () => {
	it('should apply manual activation set by the composing component [ngtab-8]', async () => {
		const fixture = await mount(TabsHost);
		expect(fixture.componentInstance.changes).toEqual(['one']);

		await focus(fixture, tab('one'));
		await press(fixture, 'ArrowRight');

		expect(tab('two')).toHaveFocus();
		expect(tab('one')).toHaveAttribute('data-active');
		expect(tab('two')).not.toHaveAttribute('data-active');

		await click(fixture, tab('two'));

		expect(tab('two')).toHaveAttribute('data-active');
		expect(fixture.componentInstance.changes).toEqual(['one', 'two']);
	});

	it('should report the focused tab, not the selected one, as the roving tab stop [ngtab-9]', async () => {
		const fixture = await mount(TabsHost);
		const probes = fixture.debugElement
			.queryAll(By.directive(TabStopProbe))
			.map((element) => element.injector.get(TabStopProbe));
		expect(probes.map((probe) => probe.isTabStop())).toEqual([true, false, false]);

		await focus(fixture, tab('one'));
		await press(fixture, 'ArrowRight');

		expect(probes.map((probe) => probe.isTabStop())).toEqual([false, true, false]);
		expect(['one', 'two', 'three'].map((name) => tab(name).getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
		expect(tab('one')).toHaveAttribute('data-active');
	});

	it('should move between tabs when another element forwards its keydown to the composite root [ngtab-10]', async () => {
		const fixture = await mount(TabsHost);

		keyDown(get('one-action'), 'ArrowRight');
		await settle(fixture);

		expect(tab('two')).toHaveFocus();
	});

	it('should expose data-orientation on the tab list and tab buttons and update it [ngtab-11]', async () => {
		const fixture = await mount(TabsHost);
		const tabList = list();

		expect(tabList).toHaveAttribute('data-orientation', 'horizontal');
		expect(tab('one')).toHaveAttribute('data-orientation', 'horizontal');

		fixture.componentInstance.orientation.set('vertical');
		await settle(fixture);

		expect(tabList).toHaveAttribute('data-orientation', 'vertical');
		expect(tab('one')).toHaveAttribute('data-orientation', 'vertical');
	});

	it('should land on a tab disabled at runtime during keyboard navigation, without selecting it [ngtab-12]', async () => {
		const fixture = await mount(TabsHost);

		fixture.componentInstance.twoDisabled.set(true);
		await settle(fixture);

		expect(tab('two')).toHaveAttribute('data-disabled');
		expect(tab('two')).toHaveAttribute('aria-disabled', 'true');
		expect(tab('two')).not.toHaveAttribute('disabled');

		await focus(fixture, tab('one'));
		await press(fixture, 'ArrowRight');

		expect(tab('two')).toHaveFocus();

		await press(fixture, 'Enter');
		await click(fixture, tab('two'));
		expect(tab('two')).not.toHaveAttribute('data-active');
		expect(tab('one')).toHaveAttribute('data-active');

		await press(fixture, 'ArrowRight');
		expect(tab('three')).toHaveFocus();
	});

	it('should link a single panel bound to the selected value to the active tab [ngtab-13]', async () => {
		const fixture = await mount(TabsHost);
		expect(panels()).toHaveLength(1);

		expect(panels()[0]).toHaveAttribute('aria-labelledby', tab('one').id);
		expect(tab('one')).toHaveAttribute('aria-controls', itemAt(panels(), 0, 'panels()').id);
		expect(panels()[0]).not.toHaveAttribute('hidden');
		expect(itemAt(panels(), 0, 'panels()').textContent).toContain('Panel one');

		await click(fixture, tab('three'));

		expect(panels()).toHaveLength(1);
		expect(panels()[0]).toHaveAttribute('aria-labelledby', tab('three').id);
		expect(tab('three')).toHaveAttribute('aria-controls', itemAt(panels(), 0, 'panels()').id);
		expect(tab('one')).not.toHaveAttribute('aria-controls');
		expect(panels()[0]).not.toHaveAttribute('hidden');
		expect(itemAt(panels(), 0, 'panels()').textContent).toContain('Panel three');
	});
});
