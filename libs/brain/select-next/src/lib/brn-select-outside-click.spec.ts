import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { get, settle, until, wait } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [modal]="modal()" [alignItemWithTrigger]="false">
			<button brnSelectTrigger data-testid="trigger">Pick</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectItem value="a">a</div>
			</div>
		</div>
		<button
			data-testid="after"
			style="position: fixed; right: 0; bottom: 0"
			(pointerdown)="presses.push('pointerdown')"
			(click)="presses.push('click')"
		>
			After
		</button>
	`,
})
class OutsideClickHost {
	public readonly modal = signal(true);
	public readonly presses: string[] = [];
}

describe('SelectRoot.test.tsx › popupListConformanceTests on the rewrite, a real outside click', () => {
	it.each([
		{ modal: true, name: 'that the page underneath does not receive [sel-503]', received: [] },
		{
			modal: false,
			name: 'that reaches the page underneath, when it is not modal',
			received: ['pointerdown', 'click'],
		},
	])('closes on a real outside click $name', async ({ modal, received }) => {
		const fixture = TestBed.createComponent(OutsideClickHost);
		const { presses } = fixture.componentInstance;
		fixture.componentInstance.modal.set(modal);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(get('popup').checkVisibility()).toBe(true));
		await wait(50);
		await userEvent.click(get('after'), { force: true });
		await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('false'));
		await wait(50);

		expect(presses).toEqual(received);
	});
});
