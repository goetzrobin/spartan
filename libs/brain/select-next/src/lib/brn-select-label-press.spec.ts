import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnFieldImports } from '@spartan-ng/brain/field-next';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { cdp } from 'vitest/browser';
import { BrnSelect, BrnSelectImports } from '../index';
import { accessible, get, settle, until, wait } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField style="padding-top: 60px">
			<label brnFieldLabel data-testid="label" style="display: block; width: 80px">Font</label>
			<div data-testid="elsewhere" style="margin: 200px 0 0 250px; width: 80px">Elsewhere</div>
			<div brnSelect [modal]="modal()" (openChangeDetails)="reported($event)">
				<button brnSelectTrigger data-testid="trigger" style="width: 80px; height: 30px">
					<brn-select-value placeholder="Pick" />
				</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup" style="padding: 20px">
					<div brnSelectItem value="sans">Sans-serif</div>
					<div brnSelectItem value="serif">Serif</div>
				</div>
			</div>
		</div>
	`,
})
class PressHost {
	public readonly select = viewChild.required(BrnSelect);
	public readonly modal = signal(true);
	public readonly reports: (readonly [boolean, string])[] = [];

	public reported(details: BrnPopoverChangeDetails): void {
		this.reports.push([details.open, details.reason]);
	}
}

@Component({
	imports: [BrnSelectImports, BrnFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnField style="padding-top: 60px">
			<label brnFieldLabel data-testid="label" style="display: block; width: 80px">Font</label>
			<div brnSelect [modal]="false" [alignItemWithTrigger]="false">
				<button brnSelectTrigger id="first" data-testid="trigger">First</button>
				<button brnSelectTrigger id="second" data-testid="second" style="margin-left: 200px">Second</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<div brnSelectItem value="sans">Sans-serif</div>
				</div>
			</div>
		</div>
	`,
})
class TwoTriggersHost {}

type Fixture = ComponentFixture<unknown>;

function pointOf(element: Element): { x: number; y: number } {
	const frame = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0, width: window.innerWidth };
	const scale = window.innerWidth > 0 ? frame.width / window.innerWidth : 1;
	const rect = element.getBoundingClientRect();
	return {
		x: frame.left + (rect.left + rect.width / 2) * scale,
		y: frame.top + (rect.top + rect.height / 2) * scale,
	};
}

async function mouse(type: 'mouseMoved' | 'mousePressed' | 'mouseReleased', element: Element): Promise<void> {
	const held = type === 'mousePressed';
	await cdp().send('Input.dispatchMouseEvent', {
		type,
		...pointOf(element),
		button: type === 'mouseMoved' ? 'none' : 'left',
		buttons: held ? 1 : 0,
		clickCount: type === 'mouseMoved' ? 0 : 1,
	});
}

async function click(fixture: Fixture, element: Element): Promise<void> {
	await mouse('mouseMoved', element);
	await mouse('mousePressed', element);
	await mouse('mouseReleased', element);
	await settle(fixture, 50);
}

async function tap(fixture: Fixture, element: Element): Promise<void> {
	await cdp().send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pointOf(element)] });
	await cdp().send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
	await settle(fixture, 50);
}

async function render(modal = true): Promise<ComponentFixture<PressHost>> {
	const fixture = TestBed.createComponent(PressHost);
	fixture.componentInstance.modal.set(modal);
	await settle(fixture);
	return fixture;
}

async function opened(fixture: Fixture): Promise<void> {
	await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('true'));
	await until(fixture, () => expect(accessible('listbox')).not.toBeNull());
}

function side(): string | null {
	return get('popup').getAttribute('data-side');
}

describe('a real press on the label of a select', () => {
	it('opens aligned over the trigger for a mouse', async () => {
		const fixture = await render();
		await click(fixture, get('label'));
		await opened(fixture);
		await until(fixture, () => expect(side()).toBe('none'));
	});

	it('opens anchored to the trigger for a finger, as a tap on the trigger does', async () => {
		const fixture = await render();
		await tap(fixture, get('label'));
		await opened(fixture);
		await until(fixture, () => expect(['top', 'bottom']).toContain(side()));
	});

	it('closes a modal select, whose backdrop takes the press', async () => {
		const fixture = await render();
		await click(fixture, get('label'));
		await opened(fixture);

		await click(fixture, get('label'));
		await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('false'));
		expect(fixture.componentInstance.reports.map(([open]) => open)).toEqual([true, false]);
	});

	it('closes and opens a non-modal select again, as Base UI does', async () => {
		const fixture = await render(false);
		await click(fixture, get('label'));
		await opened(fixture);

		await click(fixture, get('label'));
		await until(fixture, () =>
			expect(fixture.componentInstance.reports).toEqual([
				[true, 'trigger-press'],
				[false, 'outside-press'],
				[true, 'trigger-press'],
			]),
		);
		expect(get('trigger').getAttribute('aria-expanded')).toBe('true');
	});

	it('opens after a press on the trigger that was released elsewhere', async () => {
		const fixture = await render();
		await mouse('mouseMoved', get('trigger'));
		await mouse('mousePressed', get('trigger'));
		await opened(fixture);
		await wait(450);
		await mouse('mouseReleased', get('elsewhere'));
		await settle(fixture, 50);
		await cdp().send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' });
		await cdp().send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' });
		await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('false'));
		await until(fixture, () => expect(accessible('listbox')).toBeNull());

		await click(fixture, get('label'));
		await opened(fixture);
	});

	it('keeps the select open after a click on its second trigger', async () => {
		const fixture = TestBed.createComponent(TwoTriggersHost);
		await settle(fixture);

		await click(fixture, get('second'));
		await until(fixture, () => expect(accessible('listbox')).not.toBeNull());
		await settle(fixture, 100);
		expect(get('second').getAttribute('aria-expanded')).toBe('true');
	});

	it('opens after a press on the trigger that never got its click', async () => {
		const fixture = await render();
		get('trigger').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
		get('trigger').dispatchEvent(new MouseEvent('mouseup', { bubbles: true, button: 0 }));
		await settle(fixture, 50);
		fixture.componentInstance.select().api.close();
		await until(fixture, () => expect(accessible('listbox')).toBeNull());

		await click(fixture, get('label'));
		await opened(fixture);
	});
});
