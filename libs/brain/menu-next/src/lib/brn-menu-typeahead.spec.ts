import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, focused, get, settle } from './brn-menu-testing.test';
import { BRN_TYPEAHEAD_RESET_MS } from './model/brn-menu-typeahead';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="rename">Rename</button>
				<button brnMenuItem data-testid="delete" (click)="clicks.push('delete')">Delete</button>
				<button brnMenuItem data-testid="duplicate">Duplicate</button>
				<button brnMenuItem data-testid="archive">Archive</button>
				<div brnMenuItem [closeOnClick]="false" data-testid="name-item">
					Name
					<input aria-label="Name" data-testid="name" />
				</div>
			</div>
		</div>
	`,
})
class TypeaheadHost {
	public readonly clicks: string[] = [];
}

describe('BrnMenu typeahead keys', () => {
	let fixture: ComponentFixture<TypeaheadHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(TypeaheadHost);
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(focused()).toBe('rename');
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('lets Space activate the focused item once a search is over [ngmenu-259]', async () => {
		await userEvent.keyboard('d');
		await settle(fixture);
		expect(focused()).toBe('delete');
		await settle(fixture, BRN_TYPEAHEAD_RESET_MS + 100);
		await userEvent.keyboard(' ');
		await settle(fixture);
		expect(fixture.componentInstance.clicks).toEqual(['delete']);
		expect(find('menu')).toBeNull();
	});

	it('leaves typing in a field inside an item alone [ngmenu-262]', async () => {
		const field = get('name') as HTMLInputElement;
		field.focus();
		await userEvent.keyboard('ad');
		await settle(fixture);
		expect(focused()).toBe('name');
		expect(field.value).toBe('ad');
	});

	it('types a character entered with AltGr [ngmenu-263]', async () => {
		const event = new KeyboardEvent('keydown', {
			key: 'a',
			ctrlKey: true,
			altKey: true,
			modifierAltGraph: true,
			bubbles: true,
			cancelable: true,
		});
		get('rename').dispatchEvent(event);
		await settle(fixture);
		expect(focused()).toBe('archive');
		expect(event.defaultPrevented).toBe(true);
	});
});
