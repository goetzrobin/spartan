import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { focused, get, settle, until, wait } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [alignItemWithTrigger]="false">
			<button brnSelectTrigger data-testid="trigger">Pick</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<input data-testid="input" aria-label="Note" />
				<textarea data-testid="textarea" aria-label="Text"></textarea>
				<div contenteditable="true" data-testid="editable" role="textbox" aria-label="Rich text"><b>x</b></div>
				<input type="checkbox" data-testid="checkbox" aria-label="Only fresh" />
				<div data-testid="shadow"></div>
				<div brnSelectList>
					<div brnSelectItem value="Apple" data-testid="Apple">Apple</div>
					<div brnSelectItem value="Banana" data-testid="Banana">Banana</div>
					<div brnSelectItem value="Cherry" data-testid="Cherry">Cherry</div>
				</div>
			</div>
		</div>
	`,
})
class TextFieldHost {}

const highlighted = () => document.querySelector('[data-highlighted]')?.getAttribute('data-testid') ?? null;

async function opened(): Promise<ComponentFixture<TextFieldHost>> {
	const fixture = TestBed.createComponent(TextFieldHost);
	await settle(fixture);
	get('trigger').focus();
	await userEvent.keyboard('{ArrowDown}');
	await until(fixture, () => expect(focused()).toBe('Apple'));
	return fixture;
}

async function settled(fixture: ComponentFixture<TextFieldHost>): Promise<void> {
	await wait(100);
	await settle(fixture);
}

describe('a text field inside the select popup', () => {
	it('differs from Base UI (useTypeahead.ts:112), where the list takes the letters: a field nobody can type in is of no use', async () => {
		const fixture = await opened();
		await userEvent.click(get('input'));
		const before = highlighted();
		await userEvent.keyboard('cb');
		await settled(fixture);

		expect((get('input') as HTMLInputElement).value).toBe('cb');
		expect(highlighted()).toBe(before);
		expect(focused()).toBe('input');
	});

	it.each(['input', 'textarea', 'editable'])('keeps letters, arrows, Home and End: %s', async (field) => {
		const fixture = await opened();
		const element = get(field);
		await userEvent.click(element);
		const before = highlighted();
		const prevented: string[] = [];
		get('popup').addEventListener('keydown', (event) => {
			if (event.defaultPrevented) prevented.push(event.key);
		});
		await userEvent.keyboard('c{ArrowDown}{ArrowUp}{Home}{End} ');
		await settled(fixture);

		expect(prevented).toEqual([]);
		expect(highlighted()).toBe(before);
		expect(focused()).toBe(field);
		expect('value' in element ? element.value : element.textContent).toContain('c');
	});

	it('also when it is in a shadow root', async () => {
		const fixture = await opened();
		const input = document.createElement('input');
		get('shadow').attachShadow({ mode: 'open' }).append(input);
		await userEvent.click(input);
		await userEvent.keyboard('cb');
		await settled(fixture);

		expect(input.value).toBe('cb');
	});

	it.each(['{Escape}', '{Tab}'])('does not keep %s, which closes the popup', async (key) => {
		const fixture = await opened();
		await userEvent.click(get('input'));
		await userEvent.keyboard(key);
		await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('false'));
	});

	it('is not a checkbox: its letters go to the list, as in Base UI', async () => {
		const fixture = await opened();
		await userEvent.click(get('checkbox'));
		await userEvent.keyboard('c');
		await until(fixture, () => expect(highlighted()).toBe('Cherry'));
	});
});
