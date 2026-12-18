import type { Type } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { BrnAccordionImports, BrnAccordionPanel, BrnAccordionTrigger } from '../index';

async function instanceOf<Directive>(type: Type<Directive>, template: string): Promise<Directive> {
	const view = await render(template, { imports: [...BrnAccordionImports], componentProperties: { unset: null } });
	return view.fixture.debugElement.query(By.directive(type)).injector.get(type);
}

describe('unset accordion inputs', () => {
	it.each(['', '[id]="unset"'])('reads the id of BrnAccordionTrigger as undefined with "%s"', async (id) => {
		const target = await instanceOf(
			BrnAccordionTrigger,
			`<div brnAccordion><div brnAccordionItem value="one"><button brnAccordionTrigger ${id}>One</button><div brnAccordionPanel >One</div></div></div>`,
		);
		expect(target.id()).toBeUndefined();
	});

	it.each(['', '[id]="unset"'])('reads the id of BrnAccordionPanel as undefined with "%s"', async (id) => {
		const target = await instanceOf(
			BrnAccordionPanel,
			`<div brnAccordion><div brnAccordionItem value="one"><button brnAccordionTrigger >One</button><div brnAccordionPanel ${id}>One</div></div></div>`,
		);
		expect(target.id()).toBeUndefined();
	});
});
