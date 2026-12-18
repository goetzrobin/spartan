import { ChangeDetectionStrategy, Component, getDebugNode } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports, BrnSubmenu } from '../index';
import { BrnMenuStore } from './brn-menu-store';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="new">New</button>
				<ng-container brnSubmenu>
					<div brnSubmenuTrigger data-testid="recent">Recent</div>
					<div brnMenuPopup *brnMenuPortal data-testid="recent-menu">
						<button brnMenuItem>Notes</button>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class OriginHost {}

function storeAt(id: string): BrnMenuStore {
	const store = getDebugNode(get(id))?.injector.get(BrnMenuStore);
	if (store === undefined) throw new Error(`no menu store at "${id}"`);
	return store;
}

describe('BrnMenu highlight origin', () => {
	let fixture: ComponentFixture<OriginHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(OriginHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('does not release a submenu for the item a keyboard open highlights, and does once the highlight moves', async () => {
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(focused()).toBe('new'));
		const sent = vi.spyOn(storeAt('recent').popover, 'send');

		get('new').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
		expect(sent).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'trigger-unhighlighted' }));

		await userEvent.keyboard('{ArrowUp}');
		await until(fixture, () => expect(focused()).toBe('recent'));
		await userEvent.keyboard('{ArrowUp}');
		await until(fixture, () => expect(focused()).toBe('new'));
		expect(sent).toHaveBeenCalledWith(expect.objectContaining({ type: 'trigger-unhighlighted' }));
	});

	it('releases a submenu on the highlight move its menu saw, not on a focusin event in the document', async () => {
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(focused()).toBe('new'));
		await userEvent.keyboard('{ArrowUp}');
		await until(fixture, () => expect(focused()).toBe('recent'));
		await userEvent.keyboard('{ArrowUp}');
		await until(fixture, () => expect(focused()).toBe('new'));
		const sent = vi.spyOn(storeAt('recent').popover, 'send');

		get('new').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
		expect(sent).not.toHaveBeenCalled();
	});

	it('does not send a release to a submenu opened by program when the highlight of its parent moves', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		getDebugNode(get('recent'))?.injector.get(BrnSubmenu).api.open();
		await until(fixture, () => expect(focused()).toBe('recent-menu'));
		const sent = vi.spyOn(storeAt('recent').popover, 'send');

		get('new').focus();
		await settle(fixture, 50);
		expect(focused()).toBe('new');
		const heard = sent.mock.calls.map(([event]) => event.type);
		expect(heard).not.toContain('trigger-unhighlighted');
		expect(heard).toContain('focus-out');
	});

	it('tells the menu model that the popover closed', async () => {
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(find('menu')).not.toBeNull());
		const sent = vi.spyOn(storeAt('new'), 'send');

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(find('menu')).toBeNull());

		expect(sent).toHaveBeenCalledWith({ type: 'closed' });
	});
});
