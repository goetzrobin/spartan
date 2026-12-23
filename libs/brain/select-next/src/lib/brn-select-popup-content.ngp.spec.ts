import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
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
			<div brnSelectPopup *brnSelectPortal data-testid="popup" style="width: 300px">
				<div data-testid="toolbar" style="display: flex; gap: 60px; padding: 8px">
					<button type="button" data-testid="reset" (click)="resets.set(resets() + 1)">Reset</button>
					<button type="button" data-testid="other">Other</button>
				</div>
				<p data-testid="note">Pick one fruit</p>
				<input type="checkbox" data-testid="checkbox" aria-label="Only fresh" />
				<input data-testid="field" aria-label="Note" />
				<div brnSelectList>
					<div brnSelectItem value="Apple" data-testid="Apple">Apple</div>
					<div brnSelectItem value="Banana" data-testid="Banana">Banana</div>
				</div>
			</div>
		</div>
	`,
})
class ContentHost {
	public readonly resets = signal(0);
}

async function opened(): Promise<ComponentFixture<ContentHost>> {
	const fixture = TestBed.createComponent(ContentHost);
	await settle(fixture);
	get('trigger').focus();
	await userEvent.keyboard('{ArrowDown}');
	await until(fixture, () => expect(focused()).toBe('Apple'));
	return fixture;
}

async function expectStillOpen(fixture: ComponentFixture<ContentHost>): Promise<void> {
	await wait(100);
	await settle(fixture);
	expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	expect(get('popup').checkVisibility()).toBe(true);
}

describe('select-dropdown-press.test.ts › without an input', () => {
	it('stays open when non-focusable content is pressed, and the arrow keys still move the highlight [ngsel-15]', async () => {
		const fixture = await opened();

		await userEvent.click(get('note'));

		await expectStillOpen(fixture);
		expect(get('popup').contains(document.activeElement)).toBe(true);
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(get('Banana').hasAttribute('data-highlighted')).toBe(true));
	});

	it('stays open when the press lands between two buttons [ngsel-16]', async () => {
		const fixture = await opened();
		const reset = get('reset').getBoundingClientRect();
		const other = get('other').getBoundingClientRect();
		const toolbar = get('toolbar').getBoundingClientRect();
		const position = { x: (reset.right + other.left) / 2 - toolbar.left, y: toolbar.height / 2 };

		await userEvent.click(get('toolbar'), { position });

		await expectStillOpen(fixture);
		expect(fixture.componentInstance.resets()).toBe(0);
		expect(get('popup').contains(document.activeElement)).toBe(true);
	});

	it('runs a button and stays open, with the focus on the button [ngsel-17]', async () => {
		const fixture = await opened();

		await userEvent.click(get('reset'));

		await expectStillOpen(fixture);
		expect(fixture.componentInstance.resets()).toBe(1);
		expect(focused()).toBe('reset');
	});

	it('toggles a checkbox and stays open, with the focus on the checkbox [ngsel-18]', async () => {
		const fixture = await opened();

		await userEvent.click(get('checkbox'));

		await expectStillOpen(fixture);
		expect((get('checkbox') as HTMLInputElement).checked).toBe(true);
		expect(focused()).toBe('checkbox');
	});

	it('lets a text field inside the popup take focus [ngsel-19]', async () => {
		const fixture = await opened();

		await userEvent.click(get('field'));

		await expectStillOpen(fixture);
		expect(focused()).toBe('field');
	});

	it('leaves the keys of a text field to the field [ngsel-28]', async () => {
		const fixture = await opened();

		await userEvent.click(get('field'));
		await userEvent.keyboard('New York');

		await expectStillOpen(fixture);
		expect((get('field') as HTMLInputElement).value).toBe('New York');
		expect(focused()).toBe('field');
	});
});
