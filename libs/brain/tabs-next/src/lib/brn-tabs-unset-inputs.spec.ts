import type { Type } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { BrnTabsImports, BrnTabsPanel, BrnTabsTrigger } from '../index';

async function instanceOf<Directive>(type: Type<Directive>, id: string): Promise<Directive> {
	const view = await render(
		`<div brnTabs value="a">
			<div brnTabsList><button brnTabsTrigger value="a" ${id}>A</button></div>
			<div brnTabsPanel value="a" ${id}>A</div>
		</div>`,
		{ imports: [...BrnTabsImports], componentProperties: { unset: null } },
	);
	return view.fixture.debugElement.query(By.directive(type)).injector.get(type);
}

describe('unset tabs inputs', () => {
	it.each(['', '[id]="unset"'])('reads the id of the trigger as undefined with "%s", and generates one', async (id) => {
		const trigger = await instanceOf(BrnTabsTrigger, id);
		expect(trigger.id()).toBeUndefined();
		expect(trigger.tabId()).not.toBe('');
	});

	it.each(['', '[id]="unset"'])('reads the id of the panel as undefined with "%s", and generates one', async (id) => {
		const panel = await instanceOf(BrnTabsPanel, id);
		expect(panel.id()).toBeUndefined();
		expect(panel.panelId()).toMatch(/^brn-tabs-content-/);
	});
});
