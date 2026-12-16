import type { Type } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { BrnCollapsibleImports, BrnCollapsiblePanel } from '../index';

async function instanceOf<Directive>(type: Type<Directive>, template: string): Promise<Directive> {
	const view = await render(template, { imports: [...BrnCollapsibleImports], componentProperties: { unset: null } });
	return view.fixture.debugElement.query(By.directive(type)).injector.get(type);
}

describe('unset collapsible inputs', () => {
	it.each(['', '[id]="unset"'])('reads the id of BrnCollapsiblePanel as undefined with "%s"', async (id) => {
		const target = await instanceOf(
			BrnCollapsiblePanel,
			`<div brnCollapsible><button brnCollapsibleTrigger>One</button><div brnCollapsiblePanel ${id}>One</div></div>`,
		);
		expect(target.id()).toBeUndefined();
	});
});
