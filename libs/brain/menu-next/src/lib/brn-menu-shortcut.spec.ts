import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { get, hover, settle } from './brn-menu-testing';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [modal]="false">
			<button brnMenuTrigger data-testid="trigger">Edit</button>
			<div brnMenuContent *brnMenuPortal data-testid="menu">
				<button brnMenuItem data-testid="duplicate">
					Duplicate
					@if (showShortcut()) {
						<span brnMenuItemShortcut [brnMenuItemShortcutKeys]="keys()" data-testid="duplicate-keys">⌘D</span>
					}
				</button>
				<button brnMenuItem aria-describedby="archive-hint" data-testid="archive">
					Archive
					<span brnMenuItemShortcut id="archive-keys">⌘E</span>
				</button>
				<span id="archive-hint">Moves it out of the list</span>
				<button brnMenuItem aria-keyshortcuts="Meta+S" data-testid="save">
					Save
					<span brnMenuItemShortcut [brnMenuItemShortcutKeys]="saveKeys()">⌘S</span>
				</button>
				<button brnMenuItem aria-keyshortcuts="Meta+P" data-testid="print">
					Print
					<span brnMenuItemShortcut>⌘P</span>
				</button>
				<button brnMenuItem [aria-describedby]="hint()" [aria-keyshortcuts]="hintKeys()" data-testid="delete">
					Delete
				</button>
				<span id="delete-hint">Cannot be undone</span>
				<button brnMenuItem aria-describedby="trash-hint  trash-note" data-testid="trash">Trash</button>
				<span id="delete-hint-2">Moves it to the bin</span>
				<button brnMenuItem [aria-describedby]="hint()" data-testid="rename">
					Rename
					<span brnMenuItemShortcut id="rename-keys">⌘R</span>
				</button>
				<button brnMenuItem data-testid="copy">
					Copy
					@if (showFirstCopyShortcut()) {
						<span brnMenuItemShortcut brnMenuItemShortcutKeys="Meta+C">⌘C</span>
					}
					<span brnMenuItemShortcut brnMenuItemShortcutKeys="Meta+C">⌘C</span>
				</button>
				<button brnMenuItem data-testid="find">
					Find
					@if (showFirstFindShortcut()) {
						<span brnMenuItemShortcut brnMenuItemShortcutKeys="Control+F">Ctrl+F</span>
					}
					<span brnMenuItemShortcut brnMenuItemShortcutKeys="F3">F3</span>
				</button>
				<button brnMenuCheckboxItem data-testid="wrap">
					Wrap lines
					<span brnMenuItemShortcut brnMenuItemShortcutKeys="Alt+Z">⌥Z</span>
				</button>
				<div brnMenuRadioGroup>
					<button brnMenuRadioItem value="list" data-testid="list">
						List
						<span brnMenuItemShortcut>⌘1</span>
					</button>
				</div>
				<ng-container brnSubmenu>
					<button brnSubmenuTrigger data-testid="share">Share</button>
					<div brnMenuContent *brnMenuPortal data-testid="submenu">
						<button brnMenuCheckboxItem data-testid="notify">
							Notify me
							<span brnMenuItemShortcut [brnMenuItemShortcutKeys]="notifyKeys()">⌘N</span>
						</button>
						<button brnMenuCheckboxItem data-testid="mute">Mute</button>
						<button brnMenuItem data-testid="email">
							Email
							<span brnMenuItemShortcut [brnMenuItemShortcutKeys]="emailKeys()">⌘M</span>
						</button>
						<button brnMenuItem data-testid="link">
							Copy link
							<span brnMenuItemShortcut>⌘L</span>
						</button>
					</div>
				</ng-container>
			</div>
		</div>
	`,
})
class ShortcutHost {
	public readonly showShortcut = signal(true);
	public readonly keys = signal<string | undefined>('Meta+D');
	public readonly emailKeys = signal<string | undefined>(undefined);
	public readonly saveKeys = signal<string | undefined>('Meta+S');
	public readonly showFirstFindShortcut = signal(true);
	public readonly showFirstCopyShortcut = signal(true);
	public readonly hint = signal<string | null>('delete-hint');
	public readonly hintKeys = signal<string | null>('Meta+Backspace');
	public readonly notifyKeys = signal<string | undefined>(undefined);
}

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
			<div brnMenuContent *brnMenuPortal data-testid="menu">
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

describe('BrnMenuItemShortcut', () => {
	let fixture: ComponentFixture<ShortcutHost>;
	let host: ShortcutHost;

	const attr = (id: string, name: string) => get(id).getAttribute(name);
	const tokens = (id: string, name: string) => attr(id, name)?.split(' ').sort();

	beforeEach(async () => {
		fixture = TestBed.createComponent(ShortcutHost);
		host = fixture.componentInstance;
		await settle(fixture);
		get('trigger').click();
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function openSubmenu(): Promise<void> {
		hover(get('share'));
		await settle(fixture, 150);
	}

	it('describes its item and leaves the item named by its label [ngmenu-137]', async () => {
		await expect.element(page.getByTestId('duplicate')).toHaveAccessibleDescription('⌘D');
		await expect.element(page.getByTestId('duplicate')).toHaveAccessibleName('Duplicate');
		expect(attr('duplicate-keys', 'aria-hidden')).toBe('true');
	});

	it('sets the keys on the item as aria-keyshortcuts [ngmenu-138]', () => {
		expect(attr('duplicate', 'aria-keyshortcuts')).toBe('Meta+D');
		expect(attr('archive', 'aria-keyshortcuts')).toBeNull();
	});

	it('follows a change of keys and drops them with the shortcut [ngmenu-139]', async () => {
		host.keys.set('Control+D');
		await settle(fixture);
		expect(attr('duplicate', 'aria-keyshortcuts')).toBe('Control+D');

		host.keys.set(undefined);
		await settle(fixture);
		expect(attr('duplicate', 'aria-keyshortcuts')).toBeNull();

		host.keys.set('Meta+D');
		await settle(fixture);
		expect(attr('duplicate', 'aria-keyshortcuts')).toBe('Meta+D');
		host.showShortcut.set(false);
		await settle(fixture);
		expect(attr('duplicate', 'aria-describedby')).toBeNull();
		expect(attr('duplicate', 'aria-keyshortcuts')).toBeNull();
	});

	it('drops each of the alternative keys a shortcut no longer has [ngmenu-140]', async () => {
		host.keys.set('Control+D Meta+D');
		await settle(fixture);
		expect(attr('duplicate', 'aria-keyshortcuts')).toBe('Control+D Meta+D');

		host.keys.set('Meta+D');
		await settle(fixture);
		expect(attr('duplicate', 'aria-keyshortcuts')).toBe('Meta+D');
	});

	it('keeps keys set on the item when a shortcut with the same keys changes [ngmenu-141]', async () => {
		await expect.element(page.getByTestId('save')).toHaveAccessibleDescription('⌘S');
		expect(attr('save', 'aria-keyshortcuts')).toBe('Meta+S');

		host.saveKeys.set('Control+S');
		await settle(fixture);

		expect(tokens('save', 'aria-keyshortcuts')).toEqual(['Control+S', 'Meta+S']);
	});

	it('keeps an aria-keyshortcuts set on the item [ngmenu-142]', async () => {
		await expect.element(page.getByTestId('print')).toHaveAccessibleDescription('⌘P');
		expect(attr('print', 'aria-keyshortcuts')).toBe('Meta+P');
	});

	it('keeps the keys of the shortcut that remains when another one goes [ngmenu-143]', async () => {
		expect(tokens('find', 'aria-keyshortcuts')).toEqual(['Control+F', 'F3']);

		host.showFirstFindShortcut.set(false);
		await settle(fixture);

		await expect.element(page.getByTestId('find')).toHaveAccessibleDescription('F3');
		expect(attr('find', 'aria-keyshortcuts')).toBe('F3');
	});

	it('leaves the aria attributes a consumer binds on an item without a shortcut [ngmenu-144]', async () => {
		expect(attr('delete', 'aria-describedby')).toBe('delete-hint');
		expect(attr('delete', 'aria-keyshortcuts')).toBe('Meta+Backspace');

		host.hint.set('delete-hint-2');
		host.hintKeys.set(null);
		await settle(fixture);

		expect(attr('delete', 'aria-describedby')).toBe('delete-hint-2');
		expect(attr('delete', 'aria-keyshortcuts')).toBeNull();
	});

	it('leaves the value set on an item without a shortcut exactly as written [ngmenu-145]', () => {
		expect(attr('trash', 'aria-describedby')).toBe('trash-hint  trash-note');
	});

	it('adds the shortcut to an aria-describedby the consumer binds [ngmenu-146]', () => {
		expect(tokens('rename', 'aria-describedby')).toEqual(['delete-hint', 'rename-keys']);
	});

	it('keeps the shortcut when the aria-describedby the consumer binds changes [ngmenu-147]', async () => {
		host.hint.set('delete-hint-2');
		await settle(fixture);
		expect(tokens('rename', 'aria-describedby')).toEqual(['delete-hint-2', 'rename-keys']);

		host.hint.set(null);
		await settle(fixture);
		expect(tokens('rename', 'aria-describedby')).toEqual(['rename-keys']);
	});

	it('lists keys two shortcuts share once and keeps them when one goes [ngmenu-148]', async () => {
		expect(attr('copy', 'aria-keyshortcuts')).toBe('Meta+C');

		host.showFirstCopyShortcut.set(false);
		await settle(fixture);

		await expect.element(page.getByTestId('copy')).toHaveAccessibleDescription('⌘C');
		expect(attr('copy', 'aria-keyshortcuts')).toBe('Meta+C');
	});

	it('keeps an aria-describedby set on the item [ngmenu-149]', () => {
		expect(attr('archive', 'aria-describedby')).toBe('archive-hint archive-keys');
	});

	it('works in checkbox and radio items [ngmenu-150]', async () => {
		await expect.element(page.getByTestId('wrap')).toHaveAccessibleDescription('⌥Z');
		expect(attr('wrap', 'aria-keyshortcuts')).toBe('Alt+Z');
		await expect.element(page.getByTestId('list')).toHaveAccessibleDescription('⌘1');
	});

	it('describes its own item in a submenu [ngmenu-151]', async () => {
		await openSubmenu();

		await expect.element(page.getByTestId('email')).toHaveAccessibleDescription('⌘M');
		await expect.element(page.getByTestId('link')).toHaveAccessibleDescription('⌘L');
		expect(attr('share', 'aria-describedby')).toBeNull();
	});

	it('sets the keys of a submenu item on that item [ngmenu-152]', async () => {
		await openSubmenu();

		host.emailKeys.set('Meta+M');
		await settle(fixture);

		expect(attr('email', 'aria-keyshortcuts')).toBe('Meta+M');
		expect(attr('link', 'aria-keyshortcuts')).toBeNull();
		expect(attr('share', 'aria-keyshortcuts')).toBeNull();
	});

	it('sets the keys of a submenu checkbox item on that item [ngmenu-153]', async () => {
		await openSubmenu();

		host.notifyKeys.set('Meta+N');
		await settle(fixture);

		expect(attr('notify', 'aria-keyshortcuts')).toBe('Meta+N');
		expect(attr('mute', 'aria-keyshortcuts')).toBeNull();
		expect(attr('email', 'aria-keyshortcuts')).toBeNull();
	});
});
