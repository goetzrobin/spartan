import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { press } from './brn-menu-filter-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [defaultOpen]="true" [modal]="false" [keepMounted]="true">
			<button brnMenuTrigger>Actions</button>
			<div brnMenuPopup *brnMenuPortal>
				<input brnMenuInput aria-label="Filter actions" data-testid="input" />
				<div brnMenuList>
					<div brnMenuGroup data-testid="organize">
						<div brnMenuGroupLabel>Organize</div>
						<div brnSubmenu brnMenuFilterProvider [keepMounted]="true">
							<div brnSubmenuTrigger data-testid="move">Move to</div>
							<div brnMenuPopup *brnMenuPortal data-testid="move-popup">
								<input brnMenuInput aria-label="Filter folders" data-testid="move-input" />
								<div brnMenuList>
									<div brnMenuGroup data-testid="folders">
										<div brnMenuGroupLabel>Folders</div>
										<div brnMenuItem data-testid="projects">Projects</div>
									</div>
								</div>
							</div>
						</div>
					</div>
					<div brnMenuGroup data-testid="other">
						<div brnMenuGroupLabel>Other</div>
						<div brnMenuItem data-testid="rename">Rename</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class KeptHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [open]="true" [modal]="false">
			<button brnMenuTrigger>Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter actions" data-testid="input" />
				<div brnMenuList>
					<div brnSubmenu brnMenuFilterProvider [open]="true">
						<div brnSubmenuTrigger>Move to</div>
						<div
							brnMenuPopup
							*brnMenuPortal="let ctx; container: inline"
							data-testid="move-popup"
							style="padding: 20px"
						>
							<input brnMenuInput aria-label="Filter folders" data-testid="move-input" />
						</div>
					</div>
				</div>
				<div #inline></div>
			</div>
		</div>
	`,
})
class InlineHost {}

async function render(type: Type<unknown>): Promise<ComponentFixture<unknown>> {
	const fixture = TestBed.createComponent(type);
	await settle(fixture);
	await until(fixture, () => expect(find('move-popup')).not.toBeNull());
	return fixture;
}

describe('a filterable submenu that stays in the page', () => {
	it('keeps its groups out of the query of the menu, which hides its own group [menu-147]', async () => {
		const fixture = await render(KeptHost);
		await until(fixture, () => expect(focused()).toBe('input'));
		expect(get('organize').hidden).toBe(false);
		await press(fixture, 'rena');
		expect(get('move').hidden).toBe(true);
		expect(get('organize').hidden).toBe(true);
		expect(get('other').hidden).toBe(false);
		expect(get('folders').hidden).toBe(false);
		expect(get('projects').hidden).toBe(false);
	});

	it('keeps the focus after the press of a screen reader opened it [menu-524]', async () => {
		const fixture = await render(KeptHost);
		await until(fixture, () => expect(focused()).toBe('input'));
		const contact = { pointerType: 'touch', width: 0.333, height: 0.333, pressure: 0 };
		get('move').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, ...contact }));
		get('move').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
		await until(fixture, () => expect(focused()).toBe('move-input'));
		await settle(fixture, 50);
		expect(focused()).toBe('move-input');
	});
});

it('takes the focus into a submenu whose popup is inside that of the menu [menu-764]', async () => {
	const fixture = await render(InlineHost);
	expect(get('popup').contains(get('move-popup'))).toBe(true);
	get('input').focus();
	await userEvent.hover(get('move-popup'), { position: { x: 5, y: 5 } });
	await settle(fixture);
	expect(focused()).toBe('move-input');
});
