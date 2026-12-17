import { ChangeDetectionStrategy, Component } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { BrnTabsImports } from '../index';
import { allPanels, ariaSelected, at, mountRoot, panel, tab } from './brn-tabs-base-ui-root-host.test';
import { click, get, mount, settle, tabIndexes, tabs } from './brn-tabs-testing.test';

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="container"><div brnTabs [value]="1"></div></div>
	`,
})
class Empty {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [value]="0">
			<div brnTabsList>
				<div brnTabs></div>
			</div>
		</div>
	`,
})
class NestedRootInList {}

function labelledTabs() {
	return [
		tab('tab-0'),
		tab('tab-1', { id: 'explicit-tab-id-1' }),
		tab('tab-2'),
		tab('tab-3', { id: 'explicit-tab-id-3' }),
	];
}

function shuffledKeptPanels() {
	return [
		panel('tab-1', { keepMounted: true }),
		panel('tab-0', { keepMounted: true }),
		panel('tab-2', { keepMounted: true }),
		panel('tab-3', { keepMounted: true }),
	];
}

describe('Base UI TabsRoot: prop children', () => {
	it('should support empty children [tab-53]', async () => {
		await mount(Empty);

		expect(get('container').firstElementChild).toBeEmptyDOMElement();
	});

	it('puts the selected child in tab order [tab-54]', async () => {
		const fixture = await mountRoot({ value: 1, tabs: [tab(0), tab(1)] });

		expect(tabs().map((element) => element.tabIndex)).toEqual([-1, 0]);

		fixture.componentInstance.value.set(0);
		await settle(fixture);

		expect(tabs().map((element) => element.tabIndex)).toEqual([0, -1]);
	});

	it('sets the aria-labelledby attribute on tab panels to the corresponding tab id [tab-55]', async () => {
		await mountRoot({ defaultValue: 'tab-0', tabs: labelledTabs(), panels: shuffledKeptPanels() });

		const tabElements = tabs();
		const tabPanels = allPanels();
		expect(tabElements).toHaveLength(4);
		expect(tabPanels).toHaveLength(4);
		expect(at(tabElements, 1).id).toBe('explicit-tab-id-1');
		expect(at(tabElements, 3).id).toBe('explicit-tab-id-3');
		expect(at(tabElements, 0).id).not.toBe('');

		expect(at(tabPanels, 0)).toHaveAttribute('aria-labelledby', at(tabElements, 1).id);
		expect(at(tabPanels, 1)).toHaveAttribute('aria-labelledby', at(tabElements, 0).id);
		expect(at(tabPanels, 2)).toHaveAttribute('aria-labelledby', at(tabElements, 2).id);
		expect(at(tabPanels, 3)).toHaveAttribute('aria-labelledby', at(tabElements, 3).id);
	});

	it('sets the aria-controls attribute on tabs to the corresponding tab panel id [tab-56]', async () => {
		await mountRoot({ defaultValue: 'tab-0', tabs: labelledTabs(), panels: shuffledKeptPanels() });

		const tabElements = tabs();
		const tabPanels = allPanels();
		expect(tabPanels).toHaveLength(4);
		expect(at(tabPanels, 0).id).not.toBe('');

		expect(at(tabElements, 0)).toHaveAttribute('aria-controls', at(tabPanels, 1).id);
		expect(at(tabElements, 1)).toHaveAttribute('aria-controls', at(tabPanels, 0).id);
		expect(at(tabElements, 2)).toHaveAttribute('aria-controls', at(tabPanels, 2).id);
		expect(at(tabElements, 3)).toHaveAttribute('aria-controls', at(tabPanels, 3).id);
	});

	it('sets aria-controls on the first tab when no value is provided [tab-57]', async () => {
		await mountRoot({
			tabs: [tab(0), tab(1)],
			panels: [panel(0, { keepMounted: true }), panel(1, { keepMounted: true })],
		});

		const tabElements = tabs();
		const tabPanels = allPanels();

		expect(at(tabElements, 0)).toHaveAttribute('aria-controls', at(tabPanels, 0).id);
		expect(at(tabElements, 1)).toHaveAttribute('aria-controls', at(tabPanels, 1).id);
		expect(at(tabPanels, 0)).toHaveAttribute('aria-labelledby', at(tabElements, 0).id);
		expect(at(tabPanels, 1)).toHaveAttribute('aria-labelledby', at(tabElements, 1).id);
	});

	it('syncs aria-controls to the mounted tab panel when keepMounted is false [tab-58]', async () => {
		const fixture = await mountRoot({
			defaultValue: 'tab-0',
			tabs: [tab('tab-0', { label: 'Tab 0' }), tab('tab-1', { label: 'Tab 1' })],
			panels: [panel('tab-0', { label: 'Panel 0' }), panel('tab-1', { label: 'Panel 1' })],
		});

		const tabElements = tabs();
		expect(allPanels()).toHaveLength(1);
		const firstTabPanel = at(allPanels(), 0);
		expect(firstTabPanel.id).not.toBe('');

		expect(at(tabElements, 0)).toHaveAttribute('aria-controls', firstTabPanel.id);
		expect(at(tabElements, 1)).not.toHaveAttribute('aria-controls');

		await userEvent.click(at(tabElements, 1));
		await settle(fixture);

		expect(allPanels()).toHaveLength(1);
		const secondTabPanel = at(allPanels(), 0);
		expect(secondTabPanel.textContent.trim()).toBe('Panel 1');
		expect(at(tabElements, 1)).toHaveAttribute('aria-controls', secondTabPanel.id);
		expect(at(tabElements, 0)).not.toHaveAttribute('aria-controls');
	});
});

describe('Base UI TabsRoot: prop value', () => {
	it('should pass selected prop to children [tab-60]', async () => {
		await mountRoot({ value: 1, tabs: [tab(0), tab(1)] });

		const tabElements = tabs();
		expect(at(tabElements, 0)).toHaveAttribute('aria-selected', 'false');
		expect(at(tabElements, 1)).toHaveAttribute('aria-selected', 'true');
	});

	it('should support values of different types [tab-61]', async () => {
		const tabValues = [0, '1', { value: 2 }, () => 3, Symbol('4'), /5/];
		const fixture = await mountRoot({
			tabs: tabValues.map((value, index) => tab(value, { key: `tab-${index}` })),
			panels: tabValues.map((value, index) => panel(value, { key: `panel-${index}`, keepMounted: true })),
		});

		const tabElements = tabs();
		const tabPanelElements = allPanels();
		expect(tabElements).toHaveLength(tabValues.length);
		expect(tabPanelElements).toHaveLength(tabValues.length);

		for (let index = 0; index < tabValues.length; index += 1) {
			expect(at(tabPanelElements, index)).toHaveAttribute('aria-labelledby', at(tabElements, index).id);

			await click(fixture, at(tabElements, index));

			expect(at(tabElements, index)).toHaveAttribute('aria-selected', 'true');
			expect(at(tabPanelElements, index)).not.toHaveAttribute('hidden');
		}
	});

	it('should support a function as the default value [tab-62]', async () => {
		const functionValue = () => 1;

		await mountRoot({ defaultValue: functionValue, tabs: [tab(0), tab(functionValue, { key: 'function' })] });

		expect(at(tabs(), 1)).toHaveAttribute('aria-selected', 'true');
	});
});

describe('Base UI TabsRoot: disabled tabs', () => {
	it('should select the second tab when the first one is disabled [tab-63]', async () => {
		await mountRoot({
			tabs: [tab(0, { disabled: true, label: 'Disabled tab' }), tab(1, { label: 'Enabled tab' })],
			panels: [
				panel(0, { keepMounted: true, label: 'Disabled panel' }),
				panel(1, { keepMounted: true, label: 'Enabled panel' }),
			],
		});

		const [disabledTab, enabledTab] = tabs();
		const [disabledPanel, enabledPanel] = allPanels();

		expect(disabledTab).toHaveAttribute('aria-selected', 'false');
		expect(enabledTab).toHaveAttribute('aria-selected', 'true');
		expect(disabledPanel).toHaveAttribute('hidden');
		expect(enabledPanel).not.toHaveAttribute('hidden');
		expect(enabledPanel).toHaveTextContent('Enabled panel');
	});

	it('should select the third tab when first two tabs are disabled [tab-64]', async () => {
		await mountRoot({
			tabs: [
				tab(0, { disabled: true, label: 'Tab 0' }),
				tab(1, { disabled: true, label: 'Tab 1' }),
				tab(2, { label: 'Tab 2' }),
				tab(3, { label: 'Tab 3' }),
			],
			panels: [
				panel(0, { label: 'Panel 0' }),
				panel(1, { label: 'Panel 1' }),
				panel(2, { label: 'Panel 2' }),
				panel(3, { label: 'Panel 3' }),
			],
		});

		const tabElements = tabs();
		expect(at(tabElements, 2)).toHaveAttribute('aria-selected', 'true');
		expect(at(tabElements, 0)).toHaveAttribute('aria-selected', 'false');
		expect(at(tabElements, 1)).toHaveAttribute('aria-selected', 'false');
		expect(at(tabElements, 3)).toHaveAttribute('aria-selected', 'false');
	});

	it('should still honor explicit defaultValue even if it points to a disabled tab [tab-65]', async () => {
		await mountRoot({
			defaultValue: 0,
			tabs: [tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })],
			panels: [panel(0, { label: 'Panel 0' }), panel(1, { label: 'Panel 1' }), panel(2, { label: 'Panel 2' })],
		});

		const tabElements = tabs();
		expect(at(tabElements, 0)).toHaveAttribute('aria-selected', 'true');
		expect(at(tabElements, 1)).toHaveAttribute('aria-selected', 'false');
		expect(at(tabElements, 2)).toHaveAttribute('aria-selected', 'false');
	});

	it('continues honoring an initially disabled explicit defaultValue after defaultValue changes [tab-66]', async () => {
		const fixture = await mountRoot({
			defaultValue: 0,
			tabs: [tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })],
		});

		const tabElements = tabs();
		expect(at(tabElements, 0)).toHaveAttribute('aria-selected', 'true');

		const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			fixture.componentInstance.defaultValue.set(1);
			await settle(fixture);

			expect(errors).toHaveBeenCalledTimes(1);
			expect(String(at(errors.mock.calls, 0)[0])).toContain(
				'BrnTabs: the defaultValue of uncontrolled tabs changed after they were initialized.',
			);
		} finally {
			errors.mockRestore();
		}

		expect(at(tabElements, 0)).toHaveAttribute('aria-selected', 'true');
		expect(at(tabElements, 1)).toHaveAttribute('aria-selected', 'false');
		expect(at(tabElements, 2)).toHaveAttribute('aria-selected', 'false');
	});

	it('should still honor explicit value prop even if it points to a disabled tab [tab-67]', async () => {
		await mountRoot({
			value: 0,
			tabs: [tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })],
			panels: [panel(0, { label: 'Panel 0' }), panel(1, { label: 'Panel 1' }), panel(2, { label: 'Panel 2' })],
		});

		const tabElements = tabs();
		expect(at(tabElements, 0)).toHaveAttribute('aria-selected', 'true');
		expect(at(tabElements, 1)).toHaveAttribute('aria-selected', 'false');
		expect(at(tabElements, 2)).toHaveAttribute('aria-selected', 'false');
	});

	it('does not set tabIndex=0 on disabled tabs when they are programmatically selected [tab-68]', async () => {
		const fixture = await mountRoot({
			value: 1,
			tabs: [tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })],
			panels: [panel(0, { label: 'Panel 0' }), panel(1, { label: 'Panel 1' }), panel(2, { label: 'Panel 2' })],
		});

		const tabElements = tabs();
		expect(at(tabElements, 1)).toHaveAttribute('tabindex', '0');
		expect(at(tabElements, 0)).toHaveAttribute('tabindex', '-1');
		expect(at(tabElements, 2)).toHaveAttribute('tabindex', '-1');

		fixture.componentInstance.value.set(0);
		await settle(fixture);

		expect(at(tabElements, 0)).toHaveAttribute('aria-selected', 'true');
		expect(at(tabElements, 0)).toHaveAttribute('tabindex', '-1');
		expect(at(tabElements, 1)).toHaveAttribute('tabindex', '0');
	});

	it('does not select any tab when all tabs are disabled [tab-69]', async () => {
		await mountRoot({
			tabs: [
				tab(0, { disabled: true, label: 'Tab 0' }),
				tab(1, { disabled: true, label: 'Tab 1' }),
				tab(2, { disabled: true, label: 'Tab 2' }),
			],
			panels: [
				panel(0, { keepMounted: true, label: 'Panel 0' }),
				panel(1, { keepMounted: true, label: 'Panel 1' }),
				panel(2, { keepMounted: true, label: 'Panel 2' }),
			],
		});

		expect(ariaSelected()).toEqual(['false', 'false', 'false']);

		const panelElements = allPanels();
		expect(panelElements).toHaveLength(3);
		expect(at(panelElements, 0)).toHaveAttribute('hidden');
		expect(at(panelElements, 1)).toHaveAttribute('hidden');
		expect(at(panelElements, 2)).toHaveAttribute('hidden');
	});
});

describe('Base UI TabsRoot: prop orientation', () => {
	it('does not add aria-orientation by default [tab-96]', async () => {
		await mount(NestedRootInList);

		const lists = document.querySelectorAll('[role="tablist"]');
		expect(lists).toHaveLength(1);
		expect(lists[0]).not.toHaveAttribute('aria-orientation');
		expect(tabIndexes()).toEqual([]);
	});
});
