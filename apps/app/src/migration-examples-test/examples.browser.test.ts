import type { Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

const EXAMPLES = import.meta.glob<Record<string, unknown>>('../migration-examples/**/*.after.ts');
const TRIGGERS = 'button, [hlmContextMenuTrigger]';
const MENU = '[role="menu"]';
const DIALOG = '[role="dialog"], [role="alertdialog"]';
/** What the examples with a popup open, one after the other: the popup, and how many are open after each step. */
const POPUPS: [string, string, number[]][] = [
	['dropdown-menu/template-to-parts', MENU, [1, 2]],
	['context-menu/template-to-parts', MENU, [1, 2]],
	['menubar/template-to-parts', MENU, [1, 2]],
	['dialog/brain-parts', DIALOG, [1, 1]],
	['dialog/root-ref', DIALOG, [1, 1]],
	['sheet/brain-parts', DIALOG, [1]],
	['sheet/root-ref', DIALOG, [1]],
	['popover/brain-parts', '[brnPopoverPopup]', [1]],
];

const isComponent = (value: unknown): value is Type<unknown> => typeof value === 'function' && 'ɵcmp' in value;

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

/** What a mouse sends for a click, and for a right click on the trigger of a context menu. */
function press(trigger: Element): void {
	const isContextMenu = trigger.matches('[hlmContextMenuTrigger]');
	const init = { bubbles: true, cancelable: true, button: isContextMenu ? 2 : 0 };
	trigger.dispatchEvent(new PointerEvent('pointerdown', { ...init, pointerType: 'mouse' }));
	trigger.dispatchEvent(new MouseEvent('mousedown', init));
	trigger.dispatchEvent(new PointerEvent(isContextMenu ? 'contextmenu' : 'click', { ...init, pointerType: 'mouse' }));
}

/** Opens the submenus of the open menu with the keyboard. */
async function openSubmenus(fixture: ComponentFixture<unknown>, opened: () => void): Promise<void> {
	for (const trigger of Array.from(document.querySelectorAll<HTMLElement>(`${MENU} [aria-haspopup="menu"]`))) {
		trigger.focus();
		trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
		await settle(fixture);
		opened();
	}
}

/** Shows an example, opens all it has, and gives the errors and how many of `popup` were open after each step. */
async function use(example: Type<unknown>, popup = MENU): Promise<{ errors: string[]; open: number[] }> {
	const errors: string[] = [];
	const onError = (event: ErrorEvent) => {
		errors.push(event.message);
		event.preventDefault();
	};
	const logged = vi.spyOn(console, 'error').mockImplementation((...parts) => {
		errors.push(parts.map(String).join(' '));
	});
	window.addEventListener('error', onError);
	const open: number[] = [];
	const count = () => open.push(document.querySelectorAll(popup).length);
	const fixture = TestBed.createComponent(example);
	try {
		await settle(fixture);
		for (const trigger of Array.from((fixture.nativeElement as HTMLElement).querySelectorAll(TRIGGERS))) {
			press(trigger);
			await settle(fixture);
			count();
			await openSubmenus(fixture, count);
			document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
			await settle(fixture);
		}
	} catch (error) {
		errors.push(String(error));
	} finally {
		fixture.destroy();
		window.removeEventListener('error', onError);
		logged.mockRestore();
	}
	return { errors, open };
}

const componentsOf = async (file: string) => Object.values(await EXAMPLES[file]()).filter(isComponent);

describe('the 2.0 examples of the migration guide', () => {
	it.each(Object.keys(EXAMPLES))('%s loads, and a component of it renders and opens without an error', async (file) => {
		for (const example of await componentsOf(file)) expect((await use(example)).errors).toEqual([]);
	});

	it.each(POPUPS)('%s opens its popups', async (name, popup, open) => {
		const examples = await componentsOf(`../migration-examples/${name}.after.ts`);

		expect(examples).toHaveLength(1);
		expect((await use(examples[0], popup)).open).toEqual(open);
	});
});
