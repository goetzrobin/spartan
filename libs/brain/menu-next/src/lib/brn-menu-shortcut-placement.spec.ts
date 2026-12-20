import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnMenuImports } from '../index';
import { get, settle } from './brn-menu-testing.test';

@Component({
	selector: 'brn-test-keys',
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span brnMenuItemShortcut id="inner-keys">⌘I</span>
	`,
})
class KeysInTemplate {}

@Component({
	imports: [BrnMenuImports, KeysInTemplate],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Edit</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="undo">
					Undo
					<span brnMenuItemShortcut id="">⌘Z</span>
				</button>
				<button brnMenuItem data-testid="redo">
					Redo
					<span brnMenuItemShortcut id="">⇧⌘Z</span>
					<span brnMenuItemShortcut id="redo-keys">⇧⌘Z</span>
				</button>
				<button brnMenuItem data-testid="on-host">
					Italic
					<brn-test-keys brnMenuItemShortcut id="host-keys" />
				</button>
			</div>
		</div>
	`,
})
class IdlessShortcutHost {}

describe('BrnMenuItemShortcut without an id or inside a component', () => {
	let fixture: ComponentFixture<IdlessShortcutHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(IdlessShortcutHost);
		await settle(fixture);
		get('trigger').click();
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('describes nothing without an id [ngmenu-136]', () => {
		expect(get('undo').hasAttribute('aria-describedby')).toBe(false);
		expect(get('redo').getAttribute('aria-describedby')).toBe('redo-keys');
	});

	it('sees a shortcut on a component host but not one inside its template', () => {
		expect(get('on-host').getAttribute('aria-describedby')).toBe('host-keys');
	});
});
