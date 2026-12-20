import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenubarImports } from '../index';
import { find, get, settle } from './brn-menubar-testing.test';

const MENU = 'display: block; min-width: 140px; background: white; border: 1px solid black';

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenubar data-testid="bar" style="display: flex; gap: 8px; width: max-content; margin: 60px 200px">
			<div brnMenubarMenu>
				<button brnMenubarTrigger data-testid="file">File</button>
				<div brnMenuPopup *brnMenuPortal data-testid="file-menu" style="${MENU}">
					<div brnMenuItem>Open</div>
				</div>
			</div>
			<div brnMenubarMenu>
				<button brnMenubarTrigger data-testid="edit">Edit</button>
				<div brnMenuPopup *brnMenuPortal data-testid="edit-menu" style="${MENU}">
					<div brnMenuItem>Undo</div>
				</div>
			</div>
		</div>
	`,
})
class Host {}

function portalOf(id: string): HTMLElement {
	const portal = get(id).closest<HTMLElement>('[data-brn-popover-positioner]');
	if (portal === null) throw new Error(`no portal around data-testid="${id}"`);
	return portal;
}

describe('BrnMenubar portal ownership', () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('renders contained top-level portal ownership as an allowed menubar child [mb-40]', async () => {
		expect(get('bar').querySelector('span[aria-owns]')).toBeNull();

		await userEvent.click(get('file'));
		await settle(fixture);

		const portalId = portalOf('file-menu').id;
		const owners = get('bar').querySelectorAll('span[aria-owns]');
		expect(portalId).not.toBe('');
		expect(document.body.contains(portalOf('file-menu'))).toBe(true);
		expect(get('bar').contains(portalOf('file-menu'))).toBe(false);
		expect(owners).toHaveLength(1);
		expect(owners[0]?.getAttribute('role')).toBe('group');
		expect(owners[0]?.hasAttribute('aria-hidden')).toBe(false);
		expect(owners[0]?.getAttribute('aria-owns')).toBe(portalId);

		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(find('file-menu')).toBeNull();
		expect(get('bar').querySelector('span[aria-owns]')).toBeNull();
	});
});
