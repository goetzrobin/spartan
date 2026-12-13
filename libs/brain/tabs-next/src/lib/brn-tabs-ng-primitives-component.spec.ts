import { NgTemplateOutlet } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	contentChildren,
	input,
	output,
	signal,
	type TemplateRef,
	type Type,
	viewChild,
	type WritableSignal,
} from '@angular/core';
import { BrnTabsImports } from '../index';
import { panelOf, tab } from './brn-tabs-ng-primitives-testing.test';
import { click, focus, mount, panels, press, tabs } from './brn-tabs-testing.test';

@Component({
	selector: 'brn-test-tab',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-template #content><ng-content /></ng-template>
	`,
})
class TabFixture {
	public readonly value = input<string>();
	public readonly label = input<string>();
	public readonly content = viewChild.required<TemplateRef<void>>('content');
}

@Component({
	selector: 'brn-test-tabs',
	imports: [BrnTabsImports, NgTemplateOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="value()" activationMode="automatic" (valueChange)="valueChange.emit($event)">
			<div brnTabsList>
				@for (tab of tabs(); track tab.label()) {
					<button brnTabsTrigger [value]="tab.value()">{{ tab.label() }}</button>
				}
			</div>

			@for (tab of tabs(); track tab.label()) {
				<div brnTabsContent [value]="tab.value()">
					<ng-container [ngTemplateOutlet]="tab.content()" />
				</div>
			}
		</div>
	`,
})
class TabsFixture {
	public readonly value = input<string | null>();
	public readonly valueChange = output<string | null>();
	public readonly tabs = contentChildren(TabFixture);
}

const imports = [TabsFixture, TabFixture];

interface Host {
	readonly selected: WritableSignal<string | null | undefined>;
}

function twoTabs(attrs = ''): Type<Host> {
	@Component({
		imports,
		changeDetection: ChangeDetectionStrategy.OnPush,
		template: `
			<brn-test-tabs ${attrs}>
				<brn-test-tab value="overview" label="Overview">Overview content</brn-test-tab>
				<brn-test-tab value="features" label="Features">Features content</brn-test-tab>
			</brn-test-tabs>
		`,
	})
	class TwoTabs implements Host {
		public readonly selected = signal<string | null | undefined>('features');
	}
	return TwoTabs;
}

@Component({
	imports,
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-test-tabs>
			<brn-test-tab value="overview" label="Overview">Overview content</brn-test-tab>
			<brn-test-tab value="features" label="Features">Features content</brn-test-tab>
			<brn-test-tab value="docs" label="Docs">Docs content</brn-test-tab>
		</brn-test-tabs>
	`,
})
class ThreeTabs {}

describe('tabs-next: ng-primitives tabs-component.test.ts (reusable component)', () => {
	it('should render a tab per projected tab and a matching panel [ngtab-1]', async () => {
		await mount(twoTabs());

		expect(tabs()).toHaveLength(2);
		expect(panels()).toHaveLength(2);
		expect(panelOf('Overview').textContent).toContain('Overview content');
		expect(panelOf('Features').textContent).toContain('Features content');
	});

	it('should select the first tab by default [ngtab-2]', async () => {
		await mount(twoTabs());

		expect(tab('Overview')).toHaveAttribute('data-active');
		expect(tab('Features')).not.toHaveAttribute('data-active');
	});

	it('should select a tab on click [ngtab-3]', async () => {
		const fixture = await mount(twoTabs());

		const features = tab('Features');
		await click(fixture, features);

		expect(features).toHaveAttribute('data-active');
		expect(features).toHaveAttribute('aria-selected', 'true');
		expect(tab('Overview')).not.toHaveAttribute('data-active');
	});

	it('should reflect the two-way bound value from the host [ngtab-4]', async () => {
		const fixture = await mount(twoTabs('[(value)]="selected"'));

		expect(tab('Features')).toHaveAttribute('data-active');
		expect(tab('Overview')).not.toHaveAttribute('data-active');

		await click(fixture, tab('Overview'));
		expect(fixture.componentInstance.selected()).toBe('overview');
		expect(tab('Overview')).toHaveAttribute('data-active');

		fixture.componentInstance.selected.set('features');
		await focus(fixture, document.body);
		expect(tab('Features')).toHaveAttribute('data-active');
		expect(tab('Overview')).not.toHaveAttribute('data-active');
	});

	it('should show only the active panel content [ngtab-5]', async () => {
		await mount(twoTabs());

		const activePanel = panelOf('Overview');
		const hiddenPanel = panels().find((panel) => panel !== activePanel);

		expect(activePanel).not.toHaveAttribute('hidden');
		expect(activePanel).not.toHaveAttribute('data-hidden');
		expect(activePanel).toBeVisible();
		expect(hiddenPanel).toHaveAttribute('hidden');
		expect(hiddenPanel).toHaveAttribute('data-hidden');
		expect(hiddenPanel).toHaveAttribute('inert');
		expect(hiddenPanel).not.toBeVisible();
	});

	it('should navigate tabs with the arrow keys [ngtab-6]', async () => {
		const fixture = await mount(ThreeTabs);

		const overview = tab('Overview');
		const features = tab('Features');

		await focus(fixture, overview);
		await press(fixture, 'ArrowRight');

		expect(features).toHaveFocus();
		expect(features).toHaveAttribute('data-active');
	});

	it('should wire aria-controls/aria-labelledby between tab and panel [ngtab-7]', async () => {
		await mount(twoTabs());

		const overview = tab('Overview');
		const panel = panelOf('Overview');

		expect(overview.getAttribute('aria-controls')).toBe(panel.id);
		expect(panel.getAttribute('aria-labelledby')).toBe(overview.id);
		expect(panel.id).not.toBe('');
		expect(overview.id).not.toBe('');
	});
});
