import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="open()" [keepMounted]="true" (openChange)="open.set($event)">
			<button brnMenuTrigger data-testid="trigger">Trigger</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<div brnMenuItem>Item</div>
			</div>
		</div>
	`,
})
class ControlledMenuHost {
	public readonly open = signal(false);
}

describe('BrnMenu data-instant with a controlled open input', () => {
	let fixture: ComponentFixture<ControlledMenuHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ControlledMenuHost);
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard('[Enter]');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-open')).toBe(true);
		});
		expect(get('popup').getAttribute('data-instant')).toBe('click');
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function setOpen(open: boolean): Promise<void> {
		fixture.componentInstance.open.set(open);
		await settle(fixture);
	}

	it('keeps the instant type of a close request the parent accepts [menu-109]', async () => {
		await userEvent.keyboard('[Escape]');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-open')).toBe(false);
		});
		expect(get('popup').getAttribute('data-instant')).toBe('dismiss');
	});

	it('drops the instant type of the open request when the input closes the popup [menu-110]', async () => {
		await setOpen(false);
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-open')).toBe(false);
		});
		expect(get('popup').hasAttribute('data-instant')).toBe(false);
	});

	it('drops the instant type of a dismissal when the input reopens the popup [menu-111]', async () => {
		await userEvent.keyboard('[Escape]');
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-open')).toBe(false);
		});

		await setOpen(true);
		await until(fixture, () => {
			expect(get('popup').hasAttribute('data-open')).toBe(true);
		});
		expect(get('popup').hasAttribute('data-instant')).toBe(false);
	});
});
