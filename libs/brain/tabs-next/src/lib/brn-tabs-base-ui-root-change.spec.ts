import { userEvent } from 'vitest/browser';
import { allPanels, ariaSelected, at, mountRoot, panel, type RootHost, tab } from './brn-tabs-base-ui-root-host.test';
import { click, focus, get, press, settle, tabs } from './brn-tabs-testing.test';

function reasons(host: RootHost): string[] {
	return host.details.map((details) => details.reason);
}

function directions(host: RootHost): string[] {
	return host.details.map((details) => details.activationDirection);
}

function values(host: RootHost): unknown[] {
	return host.details.map((details) => details.value);
}

describe('Base UI TabsRoot: prop onValueChange', () => {
	it('when `activateOnFocus = true` should call onValueChange on pointerdown [tab-70]', async () => {
		const fixture = await mountRoot({ value: 0, activateOnFocus: true, tabs: [tab(0), tab(1)] });
		const host = fixture.componentInstance;
		const target = at(tabs(), 1);

		target.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, cancelable: true }));
		target.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true, cancelable: true }));
		target.focus();
		await settle(fixture);

		expect(host.details).toHaveLength(1);
		expect(host.changes).toEqual([1]);
		expect(host.pointerDowns).toEqual([1]);
	});

	it('should call onValueChange when clicking [tab-71]', async () => {
		const fixture = await mountRoot({ value: 0, tabs: [tab(0), tab(1)] });
		const host = fixture.componentInstance;

		await click(fixture, at(tabs(), 1));

		expect(host.changes).toEqual([1]);
		expect(host.details).toHaveLength(1);
		expect(at(host.details, 0).value).toBe(1);
		expect(at(host.details, 0).activationDirection).toBe('right');
	});

	it('should not call onValueChange on non-main button clicks [tab-72]', async () => {
		const fixture = await mountRoot({ value: 0, tabs: [tab(0), tab(1)] });
		const host = fixture.componentInstance;

		at(tabs(), 1).dispatchEvent(new MouseEvent('click', { button: 2, bubbles: true, cancelable: true }));
		await settle(fixture);

		expect(host.changes).toEqual([]);
		expect(host.details).toEqual([]);
	});

	it('should not call onValueChange when already active [tab-73]', async () => {
		const fixture = await mountRoot({ value: 0, tabs: [tab(0), tab(1)] });
		const host = fixture.componentInstance;

		await click(fixture, at(tabs(), 0));

		expect(host.changes).toEqual([]);
		expect(host.details).toEqual([]);
	});

	it('when `activateOnFocus = true` should call onValueChange if an unactive tab gets focused [tab-74]', async () => {
		const fixture = await mountRoot({ value: 0, activateOnFocus: true, tabs: [tab(0), tab(1)] });
		const host = fixture.componentInstance;

		await focus(fixture, at(tabs(), 0));
		await press(fixture, 'ArrowRight');

		expect(host.changes).toEqual([1]);
		expect(host.details).toHaveLength(1);
		expect(at(host.details, 0).value).toBe(1);
	});

	it('when `activateOnFocus = false` should not call onValueChange if an unactive tab gets focused [tab-75]', async () => {
		const fixture = await mountRoot({ value: 1, activateOnFocus: false, tabs: [tab(0), tab(1)] });
		const host = fixture.componentInstance;

		await focus(fixture, at(tabs(), 0));

		expect(at(tabs(), 0)).toHaveFocus();
		expect(host.changes).toEqual([]);
		expect(host.details).toEqual([]);
	});

	it('calls onValueChange when auto-selecting the first tab on mount [tab-76]', async () => {
		const fixture = await mountRoot({
			tabs: [tab(0, { label: 'Tab 0' }), tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })],
		});
		const host = fixture.componentInstance;

		expect(host.changes).toEqual([0]);
		expect(values(host)).toEqual([0]);
		expect(reasons(host)).toEqual(['initial']);
		expect(directions(host)).toEqual(['none']);
		expect(at(tabs(), 0)).toHaveAttribute('aria-selected', 'true');
	});

	it('calls onValueChange with the selected value when the implicit default matches a later tab [tab-77]', async () => {
		const fixture = await mountRoot({
			tabs: [tab(1, { label: 'Tab 1' }), tab(0, { label: 'Tab 0' }), tab(2, { label: 'Tab 2' })],
		});
		const host = fixture.componentInstance;

		expect(host.changes).toEqual([0]);
		expect(values(host)).toEqual([0]);
		expect(reasons(host)).toEqual(['initial']);
		expect(at(tabs(), 0)).toHaveAttribute('aria-selected', 'false');
		expect(at(tabs(), 1)).toHaveAttribute('aria-selected', 'true');
	});

	it('calls onValueChange when the implicit first tab is disabled [tab-78]', async () => {
		const fixture = await mountRoot({
			tabs: [tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })],
		});
		const host = fixture.componentInstance;

		expect(host.changes).toEqual([1]);
		expect(values(host)).toEqual([1]);
		expect(reasons(host)).toEqual(['initial']);
		expect(directions(host)).toEqual(['none']);
		expect(at(tabs(), 1)).toHaveAttribute('aria-selected', 'true');
	});

	it('does not cancel automatic value changes [tab-79]', async () => {
		const fixture = await mountRoot({
			tabs: [tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { label: 'Tab 1' })],
			cancels: () => true,
		});
		const host = fixture.componentInstance;

		expect(host.changes).toEqual([1]);
		expect(host.details).toHaveLength(1);
		const details = at(host.details, 0);
		expect(details.value).toBe(1);
		expect(details.reason).toBe('initial');
		expect(details.event).toBeInstanceOf(Event);
		expect(details.event.type).toBe('brn-tabs');
		expect('trigger' in details).toBe(false);
		expect(details.activationDirection).toBe('none');

		expect(ariaSelected()).toEqual(['false', 'true']);
	});

	it('does not move an uncontrolled selection when a user-initiated change is canceled [tab-80]', async () => {
		const fixture = await mountRoot({
			defaultValue: 0,
			tabs: [tab(0, { label: 'Tab 0' }), tab(1, { label: 'Tab 1' })],
			cancels: (details) => details.reason === 'none',
		});
		const host = fixture.componentInstance;

		expect(at(tabs(), 0)).toHaveAttribute('aria-selected', 'true');

		await userEvent.click(at(tabs(), 1));
		await settle(fixture);

		expect(host.details).toHaveLength(1);
		expect(at(host.details, 0).reason).toBe('none');
		expect(at(host.details, 0).value).toBe(1);
		expect(host.changes).toEqual([]);
		expect(ariaSelected()).toEqual(['true', 'false']);
	});

	it('calls onValueChange with null when all tabs are initially disabled [tab-81]', async () => {
		const fixture = await mountRoot({
			tabs: [tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { disabled: true, label: 'Tab 1' })],
		});
		const host = fixture.componentInstance;

		expect(host.changes).toEqual([null]);
		expect(values(host)).toEqual([null]);
		expect(reasons(host)).toEqual(['initial']);
		expect(directions(host)).toEqual(['none']);
		expect(ariaSelected()).toEqual(['false', 'false']);
	});

	it('does not emit missing when an enabled tab appears after all tabs were disabled [tab-82]', async () => {
		const fixture = await mountRoot({
			tabs: [tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { disabled: true, label: 'Tab 1' })],
		});
		const host = fixture.componentInstance;

		expect(host.changes).toEqual([null]);
		expect(values(host)).toEqual([null]);
		expect(reasons(host)).toEqual(['initial']);

		host.tabs.set([tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { label: 'Tab 1' })]);
		await settle(fixture);

		expect(at(tabs(), 1)).not.toHaveAttribute('aria-disabled');
		expect(host.changes).toEqual([null]);
		expect(host.details).toHaveLength(1);
		expect(ariaSelected()).toEqual(['false', 'false']);
	});

	it('does not call onValueChange on initial render when defaultValue is provided [tab-83]', async () => {
		const fixture = await mountRoot({
			defaultValue: 1,
			tabs: [tab(0, { label: 'Tab 0' }), tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })],
		});
		const host = fixture.componentInstance;

		expect(host.changes).toEqual([]);
		expect(host.details).toEqual([]);
		expect(at(tabs(), 1)).toHaveAttribute('aria-selected', 'true');
	});

	it('does not call onValueChange on initial render when defaultValue is null [tab-84]', async () => {
		const fixture = await mountRoot({
			defaultValue: null,
			tabs: [tab(0, { label: 'Tab 0' }), tab(1, { label: 'Tab 1' })],
		});
		const host = fixture.componentInstance;

		expect(host.changes).toEqual([]);
		expect(host.details).toEqual([]);
		expect(ariaSelected()).toEqual(['false', 'false']);
	});

	it('treats defaultValue={undefined} as an implicit default when the first tab is disabled [tab-85]', async () => {
		const fixture = await mountRoot({
			defaultValue: undefined,
			tabs: [tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })],
		});
		const host = fixture.componentInstance;

		expect(host.changes).toEqual([1]);
		expect(values(host)).toEqual([1]);
		expect(reasons(host)).toEqual(['initial']);
		expect(directions(host)).toEqual(['none']);
		expect(at(tabs(), 0)).toHaveAttribute('aria-selected', 'false');
		expect(at(tabs(), 1)).toHaveAttribute('aria-selected', 'true');
	});

	it('calls onValueChange when the selected tab becomes disabled [tab-86]', async () => {
		const fixture = await mountRoot({
			defaultValue: 0,
			tabs: [tab(0, { label: 'Tab 0' }), tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })],
		});
		const host = fixture.componentInstance;

		host.tabs.set([tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })]);
		await settle(fixture);

		expect(host.changes).toEqual([1]);
		expect(values(host)).toEqual([1]);
		expect(reasons(host)).toEqual(['disabled']);
		expect(directions(host)).toEqual(['none']);
		expect(at(tabs(), 0)).toHaveAttribute('aria-selected', 'false');
		expect(at(tabs(), 1)).toHaveAttribute('aria-selected', 'true');
	});

	it('calls onValueChange when an explicit disabled default becomes disabled again [tab-87]', async () => {
		const disabledFirst = [tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { label: 'Tab 1' })];
		const fixture = await mountRoot({ defaultValue: 0, tabs: disabledFirst });
		const host = fixture.componentInstance;

		expect(host.details).toEqual([]);
		expect(host.changes).toEqual([]);
		expect(at(tabs(), 0)).toHaveAttribute('aria-selected', 'true');

		host.tabs.set([tab(0, { label: 'Tab 0' }), tab(1, { label: 'Tab 1' })]);
		await settle(fixture);

		expect(at(tabs(), 0)).not.toHaveAttribute('aria-disabled');
		expect(host.details).toEqual([]);
		expect(host.changes).toEqual([]);
		expect(at(tabs(), 0)).toHaveAttribute('aria-selected', 'true');

		host.tabs.set(disabledFirst);
		await settle(fixture);

		expect(host.changes).toEqual([1]);
		expect(values(host)).toEqual([1]);
		expect(reasons(host)).toEqual(['disabled']);
		expect(at(tabs(), 1)).toHaveAttribute('aria-selected', 'true');
	});

	it('calls onValueChange when the selected tab becomes disabled with keepMounted panels [tab-88]', async () => {
		const fixture = await mountRoot({
			defaultValue: 0,
			tabs: [tab(0, { label: 'Tab 0' }), tab(1, { label: 'Tab 1' })],
			panels: [panel(0, { keepMounted: true, label: 'Panel 0' }), panel(1, { keepMounted: true, label: 'Panel 1' })],
		});
		const host = fixture.componentInstance;

		host.tabs.set([tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { label: 'Tab 1' })]);
		await settle(fixture);

		expect(host.changes).toEqual([1]);
		expect(values(host)).toEqual([1]);
		expect(reasons(host)).toEqual(['disabled']);

		const panelElements = allPanels();
		expect(panelElements).toHaveLength(2);
		expect(at(panelElements, 0)).toHaveAttribute('hidden');
		expect(at(panelElements, 1)).not.toHaveAttribute('hidden');
	});

	it('calls onValueChange when the selected tab is removed [tab-89]', async () => {
		const fixture = await mountRoot({
			defaultValue: 0,
			tabs: [tab(0, { label: 'Tab 0' }), tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })],
		});
		const host = fixture.componentInstance;

		host.tabs.set([tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })]);
		await settle(fixture);

		expect(host.changes).toEqual([1]);
		expect(values(host)).toEqual([1]);
		expect(reasons(host)).toEqual(['missing']);

		const first = at(tabs(), 0);
		expect(first).toHaveAttribute('aria-selected', 'true');
		expect(first).toHaveTextContent('Tab 1');
		expect(first).toHaveAttribute('tabindex', '0');
	});

	it('calls onValueChange with null when the selected tab is removed and no tabs remain [tab-90]', async () => {
		const fixture = await mountRoot({
			defaultValue: 0,
			tabs: [tab(0, { label: 'Tab 0' })],
			panels: [panel(0, { keepMounted: true, label: 'Panel 0' })],
		});
		const host = fixture.componentInstance;

		expect(allPanels()).toHaveLength(1);
		expect(at(allPanels(), 0)).not.toHaveAttribute('hidden');

		host.tabs.set([]);
		await settle(fixture);

		expect(host.changes).toEqual([null]);
		expect(values(host)).toEqual([null]);
		expect(reasons(host)).toEqual(['missing']);

		expect(tabs()).toHaveLength(0);
		expect(allPanels()).toHaveLength(1);
		expect(at(allPanels(), 0)).toHaveAttribute('hidden');
	});

	it('calls onValueChange with null when a populated tab list is replaced by an empty one [tab-91]', async () => {
		const fixture = await mountRoot({
			defaultValue: 0,
			tabs: [tab(0, { label: 'Tab 0' })],
			panels: [panel(0, { keepMounted: true, label: 'Panel 0' })],
		});
		const host = fixture.componentInstance;
		const populatedList = document.querySelector('[role="tablist"]');

		expect(at(allPanels(), 0)).not.toHaveAttribute('hidden');

		host.listKey.set('empty');
		host.tabs.set([]);
		await settle(fixture);

		expect(document.querySelector('[role="tablist"]')).not.toBe(populatedList);
		expect(document.querySelectorAll('[role="tablist"]')).toHaveLength(1);
		expect(host.changes).toContain(null);
		expect(host.details.some((details) => details.value === null && details.reason === 'missing')).toBe(true);

		const panelElement = at(allPanels(), 0);
		expect(panelElement).toHaveAttribute('hidden');
		expect(panelElement).not.toHaveAttribute('aria-labelledby');
	});

	it('calls onValueChange when an explicit defaultValue points at a tab that is never present [tab-92]', async () => {
		const fixture = await mountRoot({
			defaultValue: 0,
			tabs: [tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })],
		});
		const host = fixture.componentInstance;

		expect(host.changes).toEqual([1]);
		expect(values(host)).toEqual([1]);
		expect(reasons(host)).toEqual(['missing']);
		expect(at(tabs(), 0)).toHaveAttribute('aria-selected', 'true');
	});

	it('does not emit a second change when the fallback resolves to the current value [tab-93]', async () => {
		const fixture = await mountRoot({
			tabs: [
				tab('a', { key: 'stale', disabled: true, label: 'Stale duplicate' }),
				tab('a', { key: 'fresh', label: 'A' }),
			],
		});
		const host = fixture.componentInstance;

		expect(host.changes).toEqual(['a']);
		expect(values(host)).toEqual(['a']);
		expect(reasons(host)).toEqual(['initial']);
	});

	it('does not call onValueChange when a controlled selected tab becomes disabled [tab-94]', async () => {
		const fixture = await mountRoot({
			value: 0,
			tabs: [tab(0, { label: 'Tab 0' }), tab(1, { label: 'Tab 1' })],
		});
		const host = fixture.componentInstance;

		host.tabs.set([tab(0, { disabled: true, label: 'Tab 0' }), tab(1, { label: 'Tab 1' })]);
		await settle(fixture);

		expect(at(tabs(), 0)).toHaveAttribute('aria-disabled', 'true');
		expect(host.changes).toEqual([]);
		expect(host.details).toEqual([]);
		expect(ariaSelected()).toEqual(['true', 'false']);
	});

	it('keeps a roving focus entry point when a controlled selected tab is removed [tab-95]', async () => {
		const fixture = await mountRoot({
			value: 2,
			tabs: [tab(0, { label: 'Tab 0' }), tab(1, { label: 'Tab 1' }), tab(2, { label: 'Tab 2' })],
		});
		const host = fixture.componentInstance;

		host.tabs.set([tab(0, { label: 'Tab 0' }), tab(1, { label: 'Tab 1' })]);
		await settle(fixture);

		expect(host.changes).toEqual([]);
		expect(host.details).toEqual([]);
		expect(tabs()).toHaveLength(2);
		const firstTab = at(tabs(), 0);
		const secondTab = at(tabs(), 1);
		expect(firstTab).toHaveAttribute('aria-selected', 'false');
		expect(secondTab).toHaveAttribute('aria-selected', 'false');
		expect([firstTab.tabIndex, secondTab.tabIndex]).toEqual([0, -1]);

		await focus(fixture, get('before'));
		await userEvent.tab();
		await settle(fixture);

		expect(firstTab).toHaveFocus();

		await userEvent.keyboard('{ArrowRight}');
		await settle(fixture);

		expect(secondTab).toHaveFocus();
		expect(host.changes).toEqual([]);
		expect(host.details).toEqual([]);
	});
});
