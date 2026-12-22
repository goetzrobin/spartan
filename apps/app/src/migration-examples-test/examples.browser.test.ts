import type { Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

const EXAMPLES = import.meta.glob<Record<string, unknown>>('../migration-examples/**/*.after.ts');
const TRIGGERS = 'button, [hlmContextMenuTrigger]';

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

/** Shows an example, presses each of its triggers, and gives the errors and how many menus opened. */
async function use(example: Type<unknown>): Promise<{ errors: string[]; menus: number }> {
	const errors: string[] = [];
	const onError = (event: ErrorEvent) => {
		errors.push(event.message);
		event.preventDefault();
	};
	const logged = vi.spyOn(console, 'error').mockImplementation((...parts) => {
		errors.push(parts.map(String).join(' '));
	});
	window.addEventListener('error', onError);
	let menus = 0;
	try {
		const fixture = TestBed.createComponent(example);
		await settle(fixture);
		for (const trigger of Array.from((fixture.nativeElement as HTMLElement).querySelectorAll(TRIGGERS))) {
			press(trigger);
			await settle(fixture);
			menus += document.querySelectorAll('[role="menu"]').length;
		}
		fixture.destroy();
	} catch (error) {
		errors.push(String(error));
	} finally {
		window.removeEventListener('error', onError);
		logged.mockRestore();
	}
	return { errors, menus };
}

describe('the 2.0 examples of the migration guide', () => {
	it.each(Object.keys(EXAMPLES))('%s renders and opens without an error', async (file) => {
		const examples = Object.values(await EXAMPLES[file]()).filter(isComponent);

		for (const example of examples) expect((await use(example)).errors).toEqual([]);
	});

	it.each(['dropdown-menu', 'context-menu', 'menubar'])('the menu of the %s example opens', async (menu) => {
		const examples = Object.values(await EXAMPLES[`../migration-examples/${menu}/template-to-parts.after.ts`]()).filter(
			isComponent,
		);

		expect(examples).toHaveLength(1);
		expect((await use(examples[0])).menus).toBe(1);
	});
});
