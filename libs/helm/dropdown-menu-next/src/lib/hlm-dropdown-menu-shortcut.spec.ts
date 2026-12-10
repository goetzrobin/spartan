import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmContextMenuImports } from '@spartan-ng/helm/context-menu-next';
import { page } from 'vitest/browser';
import { HlmDropdownMenuImports } from '../index';

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>, ms = 20): Promise<void> {
	await new Promise<void>((resolve) => setTimeout(resolve, ms));
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function hover(element: HTMLElement): void {
	const box = element.getBoundingClientRect();
	const at = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2, pointerType: 'mouse' };
	element.dispatchEvent(new PointerEvent('pointerenter', at));
	element.dispatchEvent(new PointerEvent('pointermove', { ...at, movementX: 1, movementY: 1, bubbles: true }));
}

@Component({
	imports: [HlmDropdownMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmDropdownMenu>
			<button hlmDropdownMenuTrigger data-testid="trigger">Edit</button>
			<hlm-dropdown-menu-content *hlmDropdownMenuPortal data-testid="content">
				<button hlmDropdownMenuItem aria-describedby="copy-hint" data-testid="copy">
					Copy
					<hlm-dropdown-menu-shortcut keys="Meta+C" data-testid="copy-keys">⌘C</hlm-dropdown-menu-shortcut>
				</button>
				<span id="copy-hint">Copies the selection</span>
				<button hlmDropdownMenuCheckboxItem aria-describedby="wrap-hint" data-testid="wrap">
					Wrap lines
					<hlm-dropdown-menu-shortcut data-testid="wrap-keys">⌥Z</hlm-dropdown-menu-shortcut>
				</button>
				<span id="wrap-hint">Wraps long lines</span>
				<hlm-dropdown-menu-radio-group>
					<button hlmDropdownMenuRadioItem aria-describedby="list-hint" value="list" data-testid="list">List</button>
				</hlm-dropdown-menu-radio-group>
			</hlm-dropdown-menu-content>
		</ng-container>
	`,
})
class DropdownHost {}

@Component({
	imports: [HlmContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmContextMenu>
			<div
				hlmContextMenuTrigger
				data-testid="area"
				style="position: fixed; top: 50px; left: 50px; width: 300px; height: 200px"
			>
				Right-click me
			</div>
			<hlm-context-menu-content *hlmContextMenuPortal data-testid="menu" style="display: block; width: 160px">
				<button hlmContextMenuItem data-testid="copy">
					Copy
					<hlm-context-menu-shortcut keys="Control+C">Ctrl+C</hlm-context-menu-shortcut>
				</button>
				<button hlmContextMenuCheckboxItem data-testid="ruler">
					Show ruler
					<hlm-context-menu-shortcut>⌘R</hlm-context-menu-shortcut>
				</button>
				<hlm-context-menu-radio-group>
					<button hlmContextMenuRadioItem value="fit" data-testid="fit">
						Fit
						<hlm-context-menu-shortcut>⌘0</hlm-context-menu-shortcut>
					</button>
				</hlm-context-menu-radio-group>
				<ng-container hlmContextMenuSub>
					<button hlmContextMenuSubTrigger data-testid="share">Share</button>
					<hlm-context-menu-sub-content *hlmContextMenuPortal data-testid="submenu">
						<button hlmContextMenuItem data-testid="email">
							Email
							<hlm-context-menu-shortcut [keys]="emailKeys()">⌘M</hlm-context-menu-shortcut>
						</button>
						<button hlmContextMenuItem data-testid="link">Copy link</button>
					</hlm-context-menu-sub-content>
				</ng-container>
			</hlm-context-menu-content>
		</ng-container>
	`,
})
class ContextHost {
	public readonly emailKeys = signal<string | undefined>(undefined);
}

describe('HlmDropdownMenuShortcut', () => {
	it('describes its item with the keys it shows and adds them to the description the item has', async () => {
		const fixture = TestBed.createComponent(DropdownHost);
		await settle(fixture);
		get('trigger').click();
		await settle(fixture);

		await expect.element(page.getByTestId('copy')).toHaveAccessibleName('Copy');
		expect(get('copy').getAttribute('aria-describedby')).toBe(`copy-hint ${get('copy-keys').id}`);
		expect(get('copy').getAttribute('aria-keyshortcuts')).toBe('Meta+C');
		expect(get('copy-keys').getAttribute('data-slot')).toBe('dropdown-menu-shortcut');
		expect(get('wrap').getAttribute('aria-describedby')).toBe(`wrap-hint ${get('wrap-keys').id}`);
		expect(get('list').getAttribute('aria-describedby')).toBe('list-hint');
		fixture.destroy();
	});
});

describe('HlmContextMenuShortcut', () => {
	let fixture: ComponentFixture<ContextHost>;

	beforeEach(async () => {
		await page.viewport(1000, 700);
		fixture = TestBed.createComponent(ContextHost);
		await settle(fixture);
		get('area').dispatchEvent(
			new MouseEvent('contextmenu', { clientX: 120, clientY: 90, button: 2, bubbles: true, cancelable: true }),
		);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('works in a context menu item [ngmenu-154]', async () => {
		await expect.element(page.getByTestId('copy')).toHaveAccessibleDescription('Ctrl+C');
		expect(get('copy').getAttribute('aria-keyshortcuts')).toBe('Control+C');
		await expect.element(page.getByTestId('ruler')).toHaveAccessibleDescription('⌘R');
		await expect.element(page.getByTestId('fit')).toHaveAccessibleDescription('⌘0');
	});

	it('sets the keys of a context submenu item on that item [ngmenu-155]', async () => {
		hover(get('share'));
		await settle(fixture, 150);
		expect(get('submenu')).toBeTruthy();

		fixture.componentInstance.emailKeys.set('Meta+M');
		await settle(fixture);

		expect(get('email').getAttribute('aria-keyshortcuts')).toBe('Meta+M');
		expect(get('link').hasAttribute('aria-keyshortcuts')).toBe(false);
	});
});
