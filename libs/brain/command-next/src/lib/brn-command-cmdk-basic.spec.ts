import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnCommandImports } from '../index';
import { input, one, selected, settle, shown, type } from './brn-command-testing.test';

@Component({
	imports: [BrnCommandImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCommand class="root">
			<input brnCommandInput placeholder="Search…" class="input" />
			<div brnCommandList class="list">
				<div brnCommandEmpty class="empty">No results.</div>
				<div brnCommandItem class="item" [keywords]="['key']" (selected)="selections.push('Item selected')">Item</div>
				<div brnCommandItem class="item" value="xxx">Value</div>
			</div>
		</div>
	`,
})
class BasicHost {
	public readonly selections: string[] = [];
}

async function render() {
	const fixture = TestBed.createComponent(BasicHost);
	await settle(fixture);
	return fixture;
}

describe('command: basic behavior', () => {
	it('forwards input props: attributes stay on the native input [cmdk-1]', async () => {
		await render();
		expect(shown('input[placeholder="Search…"]')).toHaveLength(1);
	});

	it('derives the item value from its text content [cmdk-2]', async () => {
		await render();
		expect(one('[brnCommandItem][data-value="Item"]').textContent?.trim()).toBe('Item');
	});

	it('prefers the value input over the text content [cmdk-3]', async () => {
		await render();
		expect(one('[brnCommandItem][data-value="xxx"]').textContent?.trim()).toBe('Value');
	});

	it('emits selected when an item is clicked [cmdk-4]', async () => {
		const fixture = await render();
		await userEvent.click(one('[brnCommandItem][data-value="Item"]'));
		expect(fixture.componentInstance.selections).toEqual(['Item selected']);
	});

	it('highlights the first item by default [cmdk-5, cmd-1]', async () => {
		await render();
		expect(selected()?.textContent?.trim()).toBe('Item');
	});

	it('highlights the first match when the search changes [cmdk-6, cmd-3]', async () => {
		const fixture = await render();
		await type(fixture, 'x');
		expect(selected()?.textContent?.trim()).toBe('Value');
	});

	it('hides the items that do not match while searching [cmdk-7, cmd-2]', async () => {
		const fixture = await render();
		await type(fixture, 'x');
		expect(shown('[brnCommandItem][data-value="Item"]')).toHaveLength(0);
		expect(shown('[brnCommandItem][data-value="xxx"]')).toHaveLength(1);
	});

	it('matches the keywords of an item [cmdk-8]', async () => {
		const fixture = await render();
		await type(fixture, 'key');
		expect(shown('[brnCommandItem][data-value="xxx"]')).toHaveLength(0);
		expect(shown('[brnCommandItem][data-value="Item"]')).toHaveLength(1);
	});

	it('shows the empty part when nothing matches [cmdk-9, cmd-9]', async () => {
		const fixture = await render();
		await type(fixture, 'z');
		expect(shown('[brnCommandItem]')).toHaveLength(0);
		expect(shown('[brnCommandEmpty]').map((element) => element.textContent?.trim())).toEqual(['No results.']);
	});

	it('keeps the class of every part on its own element [cmdk-10]', async () => {
		const fixture = await render();
		expect(shown('.root')).toHaveLength(1);
		expect(shown('.input')).toHaveLength(1);
		expect(shown('.list')).toHaveLength(1);
		expect(shown('.item')).toHaveLength(2);
		await type(fixture, 'zzzz');
		expect(shown('.item')).toHaveLength(0);
		expect(shown('.empty')).toHaveLength(1);
	});

	it('selects the item that matches a query typed and confirmed with Enter in one task, before change detection', async () => {
		const fixture = await render();
		const field = input();
		field.value = 'x';
		field.dispatchEvent(new InputEvent('input', { bubbles: true, data: 'x', inputType: 'insertText' }));
		field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
		expect(fixture.componentInstance.selections).toEqual([]);
		field.value = 'it';
		field.dispatchEvent(new InputEvent('input', { bubbles: true, data: 't', inputType: 'insertText' }));
		field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
		expect(fixture.componentInstance.selections).toEqual(['Item selected']);
	});
});
