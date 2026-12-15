import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenubarImports } from '../index';
import { get, settle } from './brn-menubar-testing';

const MENU = 'display: block; min-width: 140px; background: white; border: 1px solid black';

@Component({
	imports: [BrnMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenubar data-testid="bar" style="display: flex; gap: 8px; width: max-content; margin: 60px 200px">
			<div brnMenubarMenu>
				<button brnMenubarTrigger data-testid="file">File</button>
				<div brnMenuContent *brnMenuPortal data-testid="file-menu" style="${MENU}">
					<div brnMenuItem>Open</div>
					<ng-container brnSubmenu>
						<div brnSubmenuTrigger data-testid="share">Share</div>
						<div brnMenuContent *brnMenuPortal data-testid="share-menu" style="${MENU}">
							<div brnMenuItem>Email</div>
						</div>
					</ng-container>
				</div>
			</div>
			<div brnMenubarMenu>
				<button brnMenubarTrigger data-testid="edit">Edit</button>
				<div brnMenuContent *brnMenuPortal data-testid="edit-menu" style="${MENU}">
					<div brnMenuItem>Undo</div>
				</div>
			</div>
		</div>
	`,
})
class Host {}

describe('BrnMenubar data-instant', () => {
	let fixture: ComponentFixture<Host>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function focus(id: string): Promise<void> {
		get(id).focus();
		await settle(fixture);
	}

	async function press(keys: string): Promise<void> {
		await userEvent.keyboard(keys);
		await settle(fixture);
	}

	it('keeps the group instant type when a contained menu is opened with an arrow key [mb-42]', async () => {
		await focus('file');
		await press('{ArrowDown}');
		expect(get('file-menu').getAttribute('data-instant')).toBe('group');
	});

	it('gives group to a menu opened with ArrowUp', async () => {
		await focus('file');
		await press('{ArrowUp}');
		expect(get('file-menu').getAttribute('data-instant')).toBe('group');
	});

	it('gives click to a menu opened with Enter or Space, as a press on the trigger', async () => {
		await focus('file');
		await press('{Enter}');
		expect(get('file-menu').getAttribute('data-instant')).toBe('click');
		await press('{Escape}');
		await press(' ');
		expect(get('file-menu').getAttribute('data-instant')).toBe('click');
	});

	it('gives nothing to a menu opened with a pointer click', async () => {
		await userEvent.click(get('file'));
		await settle(fixture);
		expect(get('file-menu').hasAttribute('data-instant')).toBe(false);
	});

	it('gives group to the menu the pointer moves to while another menu is open', async () => {
		await userEvent.click(get('file'));
		await settle(fixture);
		await userEvent.hover(get('edit'));
		await settle(fixture);
		expect(get('edit-menu').getAttribute('data-instant')).toBe('group');
	});

	it('gives group to the menu an arrow key moves to while another menu is open', async () => {
		await focus('file');
		await press('{ArrowDown}');
		await press('{ArrowRight}');
		expect(get('edit-menu').getAttribute('data-instant')).toBe('group');
	});

	it('gives a submenu the press rule: click when ArrowRight opens it', async () => {
		await focus('file');
		await press('{ArrowDown}');
		await press('{ArrowDown}');
		await press('{ArrowRight}');
		expect(get('share-menu').getAttribute('data-instant')).toBe('click');
	});
});
