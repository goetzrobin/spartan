import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BrnTabsImports } from '../index';
import { click, focus, get, mount, panels, press, selected, tabIndexes } from './brn-tabs-testing.test';

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs data-testid="root" (valueChange)="changes.push($event)" [orientation]="orientation()">
			<div brnTabsList data-testid="list">
				<button brnTabsTrigger value="a" data-testid="tab-a">A</button>
				<button brnTabsTrigger value="b" data-testid="tab-b">B</button>
				<button brnTabsTrigger value="c" data-testid="tab-c" disabled>C</button>
				<span brnTabsIndicator data-testid="indicator"></span>
			</div>
			<div brnTabsContent value="a" data-testid="panel-a">Panel A</div>
			<div brnTabsContent value="b" data-testid="panel-b">Panel B</div>
			<ng-template brnTabsPresence="c"><div brnTabsContent data-testid="panel-c">Panel C</div></ng-template>
		</div>
	`,
})
class Smoke {
	public readonly changes: unknown[] = [];
	public readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
}

describe('tabs-next smoke', () => {
	it('selects the first tab, follows clicks, and selects the focused tab on Enter', async () => {
		const fixture = await mount(Smoke);
		expect(selected()).toEqual(['true', 'false', 'false']);
		expect(fixture.componentInstance.changes).toEqual(['a']);
		expect(tabIndexes()).toEqual(['0', '-1', '-1']);
		expect(get('panel-a')).not.toHaveAttribute('hidden');
		expect(get('panel-b')).toHaveAttribute('hidden');
		expect(panels()).toHaveLength(2);
		expect(get('tab-a').getAttribute('aria-controls')).toBe(get('panel-a').id);
		expect(get('panel-a').getAttribute('aria-labelledby')).toBe(get('tab-a').id);

		await click(fixture, get('tab-b'));
		expect(selected()).toEqual(['false', 'true', 'false']);
		expect(get('root').getAttribute('data-activation-direction')).toBe('right');
		expect(get('panel-b')).not.toHaveAttribute('hidden');
		expect(get('indicator')).not.toHaveAttribute('hidden');
		expect(get('indicator').style.getPropertyValue('--active-tab-width')).not.toBe('');

		await focus(fixture, get('tab-b'));
		await press(fixture, 'ArrowLeft');
		expect(get('tab-a')).toHaveFocus();
		expect(selected()).toEqual(['false', 'true', 'false']);
		await press(fixture, 'Enter');
		expect(selected()).toEqual(['true', 'false', 'false']);
		await press(fixture, 'End');
		expect(get('tab-c')).toHaveFocus();
		expect(selected()).toEqual(['true', 'false', 'false']);
		expect(fixture.componentInstance.changes).toEqual(['a', 'b', 'a']);
	});

	it('keeps a trigger written with a value attribute a plain button that submits nothing', async () => {
		await mount(Smoke);
		expect(get('tab-a')).toHaveAttribute('type', 'button');
		expect(get('tab-a')).not.toHaveAttribute('name');
	});
});
