import { ChangeDetectionStrategy, Component, ErrorHandler, type Type, computed, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnDialogImports } from '@spartan-ng/brain/dialog-next';
import { onTestFinished, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { activeItem, field, press, renderFilterMenu, shownItems } from './brn-menu-filter-testing.test';
import { pressWithScreenReader } from './brn-menu-root-a-testing.test';
import { find, focused, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [defaultOpen]="true">
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup"><div brnMenuItem data-testid="delete">Delete</div></div>
		</div>
	`,
})
class PlainMenuHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu brnMenuFilterProvider [defaultOpen]="true" [modal]="false">
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter actions" data-testid="input" />
				<div brnMenuList>
					<div brnMenuItem data-testid="plain">Plain item</div>
					<div brnSubmenu>
						<div brnSubmenuTrigger [delay]="0" data-testid="more">More folders</div>
						<div brnMenuPopup *brnMenuPortal><div brnMenuItem>Archive</div></div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class WithSubmenuHost {}

@Component({
	imports: [BrnMenuImports, BrnDialogImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container brnDialog>
			<button brnDialogTrigger data-testid="open-palette">Open palette</button>
			<div brnDialogPopup *brnDialogPortal aria-label="Command palette">
				<div brnMenu brnMenuFilterProvider autoHighlight="always" [open]="true">
					<div brnMenuPopup *brnMenuPortal data-testid="popup">
						<input brnMenuInput aria-label="Search commands" data-testid="input" />
						<button brnDialogClose>Close palette</button>
						<div brnMenuList>
							<div brnMenuGroup>
								<div brnMenuGroupLabel>Suggestions</div>
								<div brnMenuItem data-testid="linear">Linear</div>
								<div brnMenuItem>Figma</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</ng-container>
	`,
})
class PaletteHost {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMenu
			brnMenuFilterProvider
			autoHighlight="always"
			[defaultOpen]="true"
			[filter]="matches"
			(itemHighlighted)="preview.set($event.label)"
		>
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input brnMenuInput aria-label="Filter actions" data-testid="input" />
				<div brnMenuViewport>
					<ng-template brnMenuViewportContent>
						<div brnMenuList>
							<div brnMenuItem (click)="activated('Rename')">Rename</div>
							<div brnMenuItem (click)="activated('Delete')">Delete</div>
						</div>
					</ng-template>
				</div>
				<div data-testid="preview">{{ preview() }}</div>
			</div>
		</div>
	`,
})
class PreviewHost {
	public readonly preview = signal<string | null>(null);
	public readonly activated = vi.fn<(item: string) => void>();
	public readonly matches = vi.fn((text: string, query: string) => text.includes(query));
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMenu
			brnMenuFilterProvider
			[filter]="null"
			[value]="query()"
			(valueChange)="query.set($event)"
			(valueChangeDetails)="changed($event.value, $event.reason)"
		>
			<button brnMenuTrigger data-testid="trigger">Fruit</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup" class="exits">
				<input brnMenuInput aria-label="Filter fruit" data-testid="input" />
				<div brnMenuList>
					@for (fruit of results(); track fruit) {
						<div brnMenuItem>{{ fruit }}</div>
					}
				</div>
			</div>
		</div>
	`,
})
class ExternalFilterHost {
	public readonly query = signal('');
	public readonly results = computed(() =>
		['Apple', 'Apricot', 'Banana'].filter((fruit) => fruit.toLowerCase().includes(this.query())),
	);
	public readonly changed = vi.fn<(value: string, reason: string) => void>();
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal><input brnMenuInput /></div>
		</div>
	`,
})
class InputInPlainMenu {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal><button brnMenuClear>x</button></div>
		</div>
	`,
})
class ClearInPlainMenu {}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu>
			<button brnMenuTrigger data-testid="trigger">Actions</button>
			<div brnMenuPopup *brnMenuPortal><div brnMenuEmpty></div></div>
		</div>
	`,
})
class EmptyInPlainMenu {}

const EXIT = `
	@keyframes brn-menu-filter-external-exit { to { opacity: 0; } }
	.exits[data-ending-style] { animation: brn-menu-filter-external-exit 10s linear forwards !important; }
`;

const hiddenFromAssistiveTechnology = (element: Element) => element.closest('[aria-hidden="true"], [inert]') !== null;

describe('a menu with brnMenuFilterProvider', () => {
	async function render<Host>(type: Type<Host>): Promise<ComponentFixture<Host>> {
		const fixture = TestBed.createComponent(type);
		await settle(fixture);
		return fixture;
	}

	it('is a dialog with an input and a menu, announced by its trigger [menu-159]', async () => {
		await renderFilterMenu();
		expect(get('trigger').getAttribute('aria-haspopup')).toBe('dialog');
		expect(get('popup').getAttribute('role')).toBe('dialog');
		expect(get('popup').getAttribute('aria-labelledby')).toBe(get('trigger').id);
		expect(get('popup').contains(get('input'))).toBe(true);
		expect(get('popup').contains(get('list'))).toBe(true);
		expect(get('list').getAttribute('role')).toBe('menu');
		expect(shownItems()).toHaveLength(3);
	});

	it('keeps an item the query filters out in the DOM, hidden, where Base UI removes it', async () => {
		const fixture = await renderFilterMenu();
		const rename = get('item-0');
		await press(fixture, 'del');
		expect(shownItems()).toEqual(['Delete']);
		expect(get('item-0')).toBe(rename);
		expect(rename.hidden).toBe(true);
		expect(rename.checkVisibility()).toBe(false);
	});

	it('keeps plain items and submenu triggers out of the tab order [menu-262]', async () => {
		const fixture = await render(WithSubmenuHost);
		await until(fixture, () => expect(focused()).toBe('input'));
		await press(fixture, '{ArrowDown}{ArrowDown}');
		expect(get('more').hasAttribute('data-highlighted')).toBe(true);
		expect(get('plain').getAttribute('tabindex')).toBe('-1');
		expect(get('plain').hasAttribute('aria-expanded')).toBe(false);
		expect(get('more').getAttribute('tabindex')).toBe('-1');
		expect(get('more').getAttribute('aria-expanded')).toBe('false');
		expect(focused()).toBe('input');
	});

	it('leaves a plain menu untouched [menu-163]', async () => {
		await render(PlainMenuHost);
		expect(get('trigger').getAttribute('aria-haspopup')).toBe('menu');
		expect(get('popup').getAttribute('role')).toBe('menu');
		expect(get('popup').checkVisibility()).toBe(true);
	});

	for (const [part, type] of [
		['brnMenuInput', InputInPlainMenu],
		['brnMenuClear', ClearInPlainMenu],
		['brnMenuEmpty', EmptyInPlainMenu],
	] as const) {
		it(`is required by ${part} [menu-150]`, async () => {
			const handleError = vi.fn<(error: unknown) => void>();
			TestBed.configureTestingModule({
				providers: [{ provide: ErrorHandler, useValue: { handleError } }],
				rethrowApplicationErrors: false,
			});
			const fixture = await render<unknown>(type);
			get('trigger').click();
			await settle(fixture);
			const message = `BrnMenu: ${part} must be placed in the popup of a menu with brnMenuFilterProvider.`;
			expect(handleError).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining(message) }));
			fixture.destroy();
		});
	}

	describe('that opens without a press', () => {
		it('does not trap the focus of a popup opened on hover [menu-186]', async () => {
			const fixture = await renderFilterMenu((host) => {
				host.defaultOpen.set(false);
				host.openOnHover.set(true);
			});
			await userEvent.hover(get('trigger'));
			await until(fixture, () => expect(find('popup')).not.toBeNull());
			await settle(fixture);
			expect(hiddenFromAssistiveTechnology(get('trigger'))).toBe(false);
		});

		it('does not trap the focus of a popup a screen reader opened [menu-187]', async () => {
			const fixture = await renderFilterMenu((host) => {
				host.defaultOpen.set(false);
			});
			pressWithScreenReader(get('trigger'));
			await until(fixture, () => expect(find('popup')).not.toBeNull());
			await settle(fixture);
			expect(hiddenFromAssistiveTechnology(get('trigger'))).toBe(false);
		});
	});

	it('highlights its first item always when it is mounted in an opened dialog [menu-204]', async () => {
		const fixture = await render(PaletteHost);
		await userEvent.click(get('open-palette'));
		await until(fixture, () => expect(find('linear')?.hasAttribute('data-highlighted')).toBe(true));
		expect(field().getAttribute('aria-activedescendant')).toBe(get('linear').id);
	});

	it('navigates in a viewport with an inline filter and a preview of the item [menu-210, menu-332]', async () => {
		const fixture = await render(PreviewHost);
		await until(fixture, () => expect(focused()).toBe('input'));
		await until(fixture, () => expect(get('preview').textContent).toBe('Rename'));
		await press(fixture, '{ArrowDown}');
		expect(focused()).toBe('input');
		expect(activeItem()).toBe('Delete');
		expect(get('preview').textContent).toBe('Delete');
		await press(fixture, '{Enter}');
		expect(fixture.componentInstance.activated).toHaveBeenCalledExactlyOnceWith('Delete');
	});

	it('does not match again when the highlight moves past hidden items [menu-338]', async () => {
		const filter = vi.fn((text: string, query: string) => text.includes(query));
		const fixture = await renderFilterMenu((host) => {
			host.filter.set(filter);
			host.autoHighlight.set('always');
			host.defaultValue.set('Match');
			host.items.set(Array.from({ length: 20 }, (_, index) => `${index < 2 ? 'Match' : 'Hidden'} ${index}`));
		});
		await until(fixture, () => expect(shownItems()).toEqual(['Match 0', 'Match 1']));
		filter.mockClear();
		await press(fixture, '{ArrowDown}');
		expect(activeItem()).toBe('Match 1');
		expect(filter).not.toHaveBeenCalled();
	});

	it('does not match again when the popup shows more about the highlighted item', async () => {
		const fixture = await render(PreviewHost);
		await until(fixture, () => expect(focused()).toBe('input'));
		await press(fixture, 'e');
		expect(fixture.componentInstance.matches).toHaveBeenCalled();
		fixture.componentInstance.matches.mockClear();
		await press(fixture, '{ArrowDown}');
		expect(activeItem()).toBe('Delete');
		expect(fixture.componentInstance.matches).not.toHaveBeenCalled();
	});

	it('lets a key listener of the app opt out of navigation and activation [menu-320]', async () => {
		const fixture = await renderFilterMenu();
		field().addEventListener(
			'keydown',
			(event) => {
				if (event.key === 'ArrowUp' || event.key === 'Enter') event.preventDefault();
			},
			true,
		);
		await press(fixture, '{ArrowDown}');
		expect(activeItem()).toBe('Rename');
		await press(fixture, '{ArrowUp}{Enter}');
		expect(activeItem()).toBe('Rename');
		expect(fixture.componentInstance.chosen).not.toHaveBeenCalled();
	});

	for (const [name, close] of [
		['Escape', () => userEvent.keyboard('{Escape}')],
		['a press outside', () => userEvent.click(document.body, { position: { x: 5, y: 400 } })],
	] as const) {
		it(`keeps the items the app matched while the popup animates out after ${name} [menu-298]`, async () => {
			const style = document.createElement('style');
			style.textContent = EXIT;
			document.head.append(style);
			onTestFinished(() => {
				style.remove();
			});
			const fixture = await render(ExternalFilterHost);
			const host = fixture.componentInstance;
			await userEvent.click(get('trigger'));
			await until(fixture, () => expect(focused()).toBe('input'));
			await press(fixture, 'ap');
			expect(shownItems()).toEqual(['Apple', 'Apricot']);

			await close();
			await until(fixture, () => expect(get('popup').hasAttribute('data-ending-style')).toBe(true));
			expect(shownItems()).toEqual(['Apple', 'Apricot']);
			expect(field().value).toBe('ap');
			expect(host.changed).not.toHaveBeenCalledWith('', 'popup-close');

			for (const animation of get('popup').getAnimations()) animation.finish();
			await until(fixture, () => expect(find('popup')).toBeNull());
			await until(fixture, () => expect(host.changed).toHaveBeenLastCalledWith('', 'popup-close'));
		});
	}
});
