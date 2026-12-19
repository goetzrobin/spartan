import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="opener" (click)="open.set(true)">Open menu programmatically</button>
		<div brnMenu [open]="open()" triggerId="menu-trigger" (openChange)="open.set($event)">
			<button brnMenuTrigger id="menu-trigger">Menu trigger</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<div brnMenuItem data-testid="close-item">Close menu</div>
			</div>
		</div>
	`,
})
class ProgrammaticOpenHost {
	public readonly open = signal(false);
}

describe('BrnMenu root opened programmatically', () => {
	let fixture: ComponentFixture<ProgrammaticOpenHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ProgrammaticOpenHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('returns focus to the opener when a menu is opened programmatically [menu-56]', async () => {
		const opener = get('opener');
		await userEvent.click(opener);
		await until(fixture, () => expect(find('menu')).not.toBeNull());

		await userEvent.click(get('close-item'));
		await until(fixture, () => expect(find('menu')).toBeNull());
		expect(document.activeElement).toBe(opener);
	});
});
