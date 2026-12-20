import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import type { BrnMenuItemActivateDetails } from './brn-menu-item';
import { find, get, settle } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<input aria-label="Name" data-testid="name" [value]="name()" (input)="name.set(field.value)" #field />
				<div brnMenuItem data-testid="save" (activateDetails)="save($event)" (click)="events.push('click')">Save</div>
			</div>
		</div>
	`,
})
class ActivateHost {
	public readonly name = signal('');
	public readonly events: string[] = [];

	public save(details: BrnMenuItemActivateDetails): void {
		this.events.push(`details:${details.reason}:${details.event.type}`);
		if (this.name().trim() === '') details.cancel();
	}
}

describe('BrnMenu item activation details', () => {
	let fixture: ComponentFixture<ActivateHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(ActivateHost);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function enterOnSave(): Promise<void> {
		get('save').focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
	}

	it('does not close the menu when onClick prevents Base UI handler [menu-401]', async () => {
		await userEvent.click(get('save'));
		await settle(fixture);
		expect(fixture.componentInstance.events).toEqual(['details:item-press:click', 'click']);
		expect(find('menu')).not.toBeNull();
	});

	it('keeps the menu open when the handler cancels an Enter activation', async () => {
		await enterOnSave();
		expect(fixture.componentInstance.events).toEqual(['details:item-press:click', 'click']);
		expect(find('menu')).not.toBeNull();
	});

	it('closes the menu when the activation is not cancelled', async () => {
		await userEvent.fill(get('name'), 'Notes');
		await settle(fixture);
		await enterOnSave();
		expect(fixture.componentInstance.events).toEqual(['details:item-press:click', 'click']);
		expect(find('menu')).toBeNull();
	});
});
