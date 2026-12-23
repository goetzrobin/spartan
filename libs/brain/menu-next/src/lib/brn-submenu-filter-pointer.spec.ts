import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, pointer, settle, until } from './brn-menu-testing.test';
import { pointedAt, renderFilterParent, renderPlainParent } from './brn-submenu-filter-testing.test';

/** A filterable menu with another control beside its input, and two filterable submenus. */
@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [defaultOpen]="true" [modal]="false">
			<button brnMenuTrigger>Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter actions" size="4" data-testid="input" />
				<button data-testid="extra">More</button>
				<div brnMenuList>
					@for (name of ['first', 'second']; track name) {
						<div brnSubmenu brnMenuFilterProvider>
							<div
								brnSubmenuTrigger
								[delay]="name === 'first' ? 0 : 50"
								[closeDelay]="10"
								[attr.data-testid]="name + '-trigger'"
							>
								{{ name }}
							</div>
							<div brnMenuPopup *brnMenuPortal [attr.data-testid]="name + '-popup'">
								<input brnMenuInput aria-label="Filter options" size="4" [attr.data-testid]="name + '-input'" />
								<div brnMenuList><div brnMenuItem>Option</div></div>
							</div>
						</div>
					}
				</div>
			</div>
		</div>
	`,
})
class SiblingsHost {}

async function renderSiblings(): Promise<ComponentFixture<SiblingsHost>> {
	const fixture = TestBed.createComponent(SiblingsHost);
	await settle(fixture);
	await until(fixture, () => expect(focused()).toBe('input'));
	return fixture;
}

async function hoverOver(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	await userEvent.hover(get(id));
	await settle(fixture);
}

async function openByHover(fixture: ComponentFixture<unknown>, name: string): Promise<void> {
	await hoverOver(fixture, `${name}-trigger`);
	await until(fixture, () => expect(find(`${name}-popup`)).not.toBeNull());
	await settle(fixture);
}

describe('the pointer in a filterable menu with submenus', () => {
	beforeEach(async () => {
		await userEvent.unhover(document.body);
	});

	it('opens a submenu, keeps its trigger highlighted and leaves the focus in the input [menu-263]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		expect(focused()).toBe('input');
		expect(pointedAt('input')).toBe('folder-trigger');
	});

	it('moves the focus into the input of the submenu once it enters that input [menu-250]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		expect(focused()).toBe('input');
		await hoverOver(fixture, 'folder-input');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		expect(get('folder-input').hasAttribute('data-highlighted')).toBe(true);
		expect(pointedAt('folder-input')).toBeNull();
		expect(pointedAt('input')).toBe('folder-trigger');
	});

	it('leaves a submenu it opened to the close key [menu-251]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		await hoverOver(fixture, 'folder-input');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await press(fixture, '{ArrowLeft}');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		expect(focused()).toBe('input');
		expect(pointedAt('input')).toBe('folder-trigger');
	});

	it('leaves a plain submenu it opened to the open key, which focuses the first item [menu-252]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'share');
		expect(focused()).toBe('input');
		await press(fixture, '{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('email'));
	});

	it('closes the submenu when it moves to another item [menu-293]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		await hoverOver(fixture, 'rename');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		expect(pointedAt('input')).toBe('rename');
	});

	it('closes the submenu when it leaves its popup for another item [menu-294]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		await hoverOver(fixture, 'documents');
		await hoverOver(fixture, 'rename');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
	});

	it('empties the query of a submenu it left [menu-295]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		await hoverOver(fixture, 'folder-input');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await press(fixture, 'doc');
		await hoverOver(fixture, 'rename');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		await openByHover(fixture, 'folder');
		expect((get('folder-input') as HTMLInputElement).value).toBe('');
	});

	it('gives the focus back as soon as it closes a plain submenu, before its exit ends [menu-173]', async () => {
		const fixture = await renderFilterParent((host) => {
			host.exiting.set('exiting');
		});
		await openByHover(fixture, 'share');
		await hoverOver(fixture, 'email');
		await until(fixture, () => expect(focused()).toBe('email'));
		await hoverOver(fixture, 'rename');
		await until(fixture, () => {
			expect(get('share-popup').hasAttribute('data-ending-style')).toBe(true);
			expect(focused()).toBe('input');
		});
	});

	it('moves the focus into the input of a submenu once it is over its popup [menu-326, menu-763]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		await settle(fixture, 50);
		expect(focused()).toBe('input');
		pointer('pointermove', get('folder-popup'));
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		expect(get('folder-input').hasAttribute('data-highlighted')).toBe(true);
	});

	it('gives the focus back when it returns from the clicked input to the trigger [menu-322]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		await userEvent.click(get('folder-input'));
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await hoverOver(fixture, 'folder-trigger');
		expect(focused()).toBe('input');
		expect(get('input').hasAttribute('data-highlighted')).toBe(true);
		expect(get('folder-input').hasAttribute('data-highlighted')).toBe(false);
		expect(get('folder-popup').checkVisibility()).toBe(true);
	});

	it('gives the focus back when a mouse enters the trigger after a tap in the submenu [menu-323]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		pointer('pointerdown', get('folder-input'), undefined, null, 'touch');
		get('folder-input').focus();
		expect(focused()).toBe('folder-input');
		pointer('pointerenter', get('folder-trigger'));
		expect(focused()).toBe('input');
	});

	it('leaves the focus in the submenu while a finger is on the trigger', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		get('folder-input').focus();
		pointer('pointerenter', get('folder-trigger'), undefined, null, 'touch');
		expect(focused()).toBe('folder-input');
	});

	it('gives the focus and the highlight back when it returns from a plain submenu [menu-324]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'share');
		await hoverOver(fixture, 'email');
		await until(fixture, () => expect(focused()).toBe('email'));
		expect(get('input').hasAttribute('data-highlighted')).toBe(false);
		await hoverOver(fixture, 'share-trigger');
		expect(focused()).toBe('input');
		expect(get('input').hasAttribute('data-highlighted')).toBe(true);
	});

	it('leaves the focus in the input once a submenu it opened is gone [menu-325]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		await hoverOver(fixture, 'folder-input');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await hoverOver(fixture, 'rename');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		expect(focused()).toBe('input');
		expect(get('input').hasAttribute('data-highlighted')).toBe(true);
	});

	it('takes the focus along between two filterable submenus [menu-327]', async () => {
		const fixture = await renderSiblings();
		await openByHover(fixture, 'first');
		pointer('pointermove', get('first-popup'));
		await until(fixture, () => expect(focused()).toBe('first-input'));
		await hoverOver(fixture, 'second-trigger');
		await until(fixture, () => expect(focused()).toBe('input'));
		await until(fixture, () => expect(find('second-popup')).not.toBeNull());
		await settle(fixture, 50);
		expect(focused()).toBe('input');
		pointer('pointermove', get('second-popup'));
		expect(focused()).toBe('second-input');
	});

	it('leaves the focus on another control in the popup [menu-321]', async () => {
		await renderSiblings();
		get('extra').focus();
		pointer('pointermove', get('popup'));
		expect(focused()).toBe('extra');
	});

	it('closes a submenu it opened when a key moves the highlight on', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		await press(fixture, '{ArrowDown}');
		expect(pointedAt('input')).toBe('share-trigger');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
	});
});

describe('the pointer in a plain menu with a filterable submenu', () => {
	it('leaves the focus in the submenu input when it crosses the trigger again [menu-378]', async () => {
		const fixture = await renderPlainParent();
		await openByHover(fixture, 'folder');
		await hoverOver(fixture, 'folder-input');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await press(fixture, 'do');
		await hoverOver(fixture, 'folder-trigger');
		await settle(fixture, 50);
		expect(focused()).toBe('folder-input');
		await press(fixture, 'c');
		expect((get('folder-input') as HTMLInputElement).value).toBe('doc');
		expect(get('documents').hidden).toBe(false);
	});
});

describe('the query of a menu with submenus', () => {
	it('filters the triggers of its submenus like items [menu-258, menu-259, menu-261, menu-166]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, 'rename');
		expect(get('rename').hidden).toBe(false);
		expect(get('folder-trigger').hidden).toBe(true);
		expect(get('share-trigger').hidden).toBe(true);
		await userEvent.clear(get('input'));
		await press(fixture, 'move');
		expect(get('rename').hidden).toBe(true);
		expect(get('folder-trigger').hidden).toBe(false);
		await userEvent.clear(get('input'));
		await press(fixture, 'share');
		expect(get('share-trigger').hidden).toBe(false);
	});

	it('leaves the triggers out of the tab order [menu-262]', async () => {
		const fixture = await renderFilterParent();
		await press(fixture, '{ArrowDown}');
		expect(get('folder-trigger').getAttribute('tabindex')).toBe('-1');
		expect(get('folder-trigger').getAttribute('aria-expanded')).toBe('false');
		expect(get('rename').hasAttribute('aria-expanded')).toBe(false);
		expect(focused()).toBe('input');
	});

	it('closes a submenu when it filters its trigger out [menu-264]', async () => {
		const fixture = await renderFilterParent();
		await openByHover(fixture, 'folder');
		expect(focused()).toBe('input');
		await press(fixture, 'rename');
		await until(fixture, () => expect(find('folder-popup')).toBeNull());
		expect(get('folder-trigger').hidden).toBe(true);
		expect(get('rename').hidden).toBe(false);
	});

	it('is kept apart from the query of a submenu [menu-167]', async () => {
		const fixture = await renderFilterParent();
		expect(get('folder-trigger').getAttribute('aria-haspopup')).toBe('dialog');
		expect(get('share-trigger').getAttribute('aria-haspopup')).toBe('menu');
		await press(fixture, '{ArrowDown}{ArrowRight}');
		await until(fixture, () => expect(focused()).toBe('folder-input'));
		await press(fixture, 'more');
		expect(get('documents').hidden).toBe(true);
		expect(get('more-trigger').hidden).toBe(false);
		expect(get('rename').hidden).toBe(false);
	});
});
