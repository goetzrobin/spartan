import type { Type } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { BrnResizableGroup, BrnResizableImports, BrnResizablePanel } from '../index';

async function instanceOf<Directive>(type: Type<Directive>, template: string): Promise<Directive> {
	const view = await render(template, {
		imports: [...BrnResizableImports],
		componentProperties: { unset: null },
	});
	return view.fixture.debugElement.query(By.directive(type)).injector.get(type);
}

describe('unset resizable inputs', () => {
	it('reads every unset input of a group as undefined, without a value', async () => {
		const target = await instanceOf(
			BrnResizableGroup,
			`<brn-resizable-group><brn-resizable-panel /></brn-resizable-group>`,
		);
		expect([target.defaultLayout(), target.autoSaveId(), target.storage()]).toEqual([undefined, undefined, undefined]);
	});

	it('reads every unset input of a group as undefined, with null from the template', async () => {
		const target = await instanceOf(
			BrnResizableGroup,
			`<brn-resizable-group [defaultLayout]="unset" [autoSaveId]="unset" [storage]="unset"><brn-resizable-panel /></brn-resizable-group>`,
		);
		expect([target.defaultLayout(), target.autoSaveId(), target.storage()]).toEqual([undefined, undefined, undefined]);
	});

	it('reads every unset input of a panel as undefined, without a value', async () => {
		const target = await instanceOf(
			BrnResizablePanel,
			`<brn-resizable-group><brn-resizable-panel /></brn-resizable-group>`,
		);
		expect([target.defaultSize()]).toEqual([undefined]);
	});

	it('reads every unset input of a panel as undefined, with null from the template', async () => {
		const target = await instanceOf(
			BrnResizablePanel,
			`<brn-resizable-group><brn-resizable-panel [defaultSize]="unset" /></brn-resizable-group>`,
		);
		expect([target.defaultSize()]).toEqual([undefined]);
	});
});
