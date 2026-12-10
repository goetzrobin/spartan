import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { HlmMenubarImports } from '../index';

@Component({
	imports: [HlmMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-menubar data-testid="bar" style="margin: 100px 300px; width: max-content">
			<ng-container hlmMenubarMenu (openChange)="opens.push('file:' + $event)">
				<button hlmMenubarTrigger data-testid="file">File</button>
				<hlm-menubar-content *hlmMenubarPortal data-testid="file-menu" style="display: block; width: 160px">
					<hlm-menubar-group data-testid="group">
						<hlm-menubar-label data-testid="label">Document</hlm-menubar-label>
						<button hlmMenubarItem data-testid="new" (click)="clicks.push('new')">
							New
							<hlm-menubar-shortcut data-testid="shortcut">⌘N</hlm-menubar-shortcut>
						</button>
						<button hlmMenubarItem variant="destructive" inset data-testid="delete">Delete</button>
					</hlm-menubar-group>
					<hlm-menubar-separator data-testid="separator" />
					<button hlmMenubarCheckboxItem data-testid="check" (checkedChange)="checks.push($event)">
						Ruler
						<hlm-menubar-checkbox-item-indicator data-testid="check-indicator" />
					</button>
					<hlm-menubar-radio-group defaultValue="a" (valueChange)="values.push($event)">
						<button hlmMenubarRadioItem value="a" data-testid="radio-a">
							A
							<hlm-menubar-radio-item-indicator data-testid="radio-indicator" />
						</button>
						<button hlmMenubarRadioItem value="b" data-testid="radio-b">B</button>
					</hlm-menubar-radio-group>
					<ng-container hlmMenubarSub>
						<button hlmMenubarSubTrigger data-testid="sub-trigger">
							Share
							<hlm-menubar-sub-trigger-indicator />
						</button>
						<hlm-menubar-sub-content *hlmMenubarPortal data-testid="sub-content" style="width: 120px">
							<button hlmMenubarItem data-testid="sub-item">Email</button>
						</hlm-menubar-sub-content>
					</ng-container>
				</hlm-menubar-content>
			</ng-container>
			<ng-container hlmMenubarMenu (openChange)="opens.push('edit:' + $event)">
				<button hlmMenubarTrigger data-testid="edit">Edit</button>
				<hlm-menubar-content *hlmMenubarPortal data-testid="edit-menu" style="width: 160px">
					<button hlmMenubarItem data-testid="undo">Undo</button>
				</hlm-menubar-content>
			</ng-container>
		</hlm-menubar>
	`,
})
class Host {
	public readonly opens: string[] = [];
	public readonly clicks: string[] = [];
	public readonly checks: boolean[] = [];
	public readonly values: unknown[] = [];
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	await new Promise<void>((resolve) => setTimeout(resolve, 20));
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function key(element: Element | null, name: string): void {
	element?.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

describe('HlmMenubar', () => {
	beforeEach(async () => {
		await page.viewport(1000, 700);
	});

	it('renders the bar and its triggers with their roles, slots and classes, with one tab stop', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);

		const bar = get('bar');
		expect(bar.getAttribute('role')).toBe('menubar');
		expect(bar.getAttribute('data-slot')).toBe('menubar');
		expect(bar.getAttribute('aria-orientation')).toBe('horizontal');
		expect(bar.className).toContain('spartan-menubar');
		expect(get('file').getAttribute('role')).toBe('menuitem');
		expect(get('file').getAttribute('data-slot')).toBe('menubar-trigger');
		expect(get('file').className).toContain('spartan-menubar-trigger');
		expect(get('file').getAttribute('tabindex')).toBe('0');
		expect(get('edit').getAttribute('tabindex')).toBe('-1');
		expect(get('edit').parentElement).toBe(bar);
		fixture.destroy();
	});

	it('opens a menu below its trigger with an 8px gap, 4px before its start, with the slots and classes on every part', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		get('file').click();
		await settle(fixture);

		const content = get('file-menu');
		const trigger = get('file').getBoundingClientRect();
		const box = content.getBoundingClientRect();
		expect(content.getAttribute('role')).toBe('menu');
		expect(content.getAttribute('data-slot')).toBe('menubar-content');
		expect(content.getAttribute('data-side')).toBe('bottom');
		expect(content.className).toContain('spartan-menubar-content');
		expect(content.className).toContain('spartan-menubar-content-logical');
		expect(Math.round(box.top - trigger.bottom)).toBe(8);
		expect(Math.round(box.left - trigger.left)).toBe(-4);
		expect(get('bar').hasAttribute('data-has-submenu-open')).toBe(true);
		expect(get('group').getAttribute('aria-labelledby')).toBe(get('label').id);
		expect(get('label').className).toContain('spartan-menubar-label');
		expect(get('new').className).toContain('spartan-menubar-item');
		expect(get('new').getAttribute('data-variant')).toBe('default');
		expect(get('shortcut').className).toContain('spartan-menubar-shortcut');
		expect(get('delete').getAttribute('data-variant')).toBe('destructive');
		expect(get('delete').hasAttribute('data-inset')).toBe(true);
		expect(get('separator').getAttribute('role')).toBe('separator');
		expect(get('separator').className).toContain('spartan-menubar-separator');
		expect(get('check').className).toContain('spartan-menubar-checkbox-item');
		expect(get('check-indicator').className).toContain('spartan-menubar-checkbox-item-indicator');
		expect(get('radio-a').className).toContain('spartan-menubar-radio-item');
		expect(get('radio-indicator').className).toContain('spartan-menubar-radio-item-indicator');
		expect(fixture.componentInstance.opens).toEqual(['file:true']);
		fixture.destroy();
	});

	it('forwards the checkbox and radio outputs and closes on an item click', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		get('file').click();
		await settle(fixture);

		expect(get('check-indicator').className).toContain('group-data-checked/menubar-checkbox:opacity-100');
		get('check').click();
		await settle(fixture);
		expect(get('check').getAttribute('aria-checked')).toBe('true');
		expect(fixture.componentInstance.checks).toEqual([true]);

		get('radio-b').click();
		await settle(fixture);
		expect(get('radio-b').getAttribute('aria-checked')).toBe('true');
		expect(fixture.componentInstance.values).toEqual(['b']);
		expect(document.querySelector('[data-testid="file-menu"]')).not.toBeNull();

		get('new').click();
		await settle(fixture);
		expect(fixture.componentInstance.clicks).toEqual(['new']);
		expect(fixture.componentInstance.opens).toEqual(['file:true', 'file:false']);
		expect(document.querySelector('[data-testid="file-menu"]')).toBeNull();
		fixture.destroy();
	});

	it('opens the submenu to the right of its trigger with ArrowRight and closes it with ArrowLeft', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		get('file').click();
		await settle(fixture);
		get('sub-trigger').focus();
		await settle(fixture);
		key(document.activeElement, 'ArrowRight');
		await settle(fixture);

		const sub = get('sub-content');
		expect(sub.getAttribute('data-slot')).toBe('menubar-sub-content');
		expect(sub.getAttribute('data-side')).toBe('inline-end');
		expect(sub.className).toContain('spartan-menubar-sub-content');
		expect(sub.className).toContain('spartan-menubar-content-logical');
		expect(get('sub-trigger').className).toContain('spartan-menubar-sub-trigger');
		expect(get('sub-trigger').hasAttribute('data-popup-open')).toBe(true);
		expect(document.activeElement).toBe(get('sub-item'));
		expect(sub.getBoundingClientRect().left).toBeGreaterThanOrEqual(
			get('sub-trigger').getBoundingClientRect().right - 1,
		);

		key(document.activeElement, 'ArrowLeft');
		await settle(fixture);
		expect(document.querySelector('[data-testid="sub-content"]')).toBeNull();
		expect(document.activeElement).toBe(get('sub-trigger'));
		fixture.destroy();
	});

	it('moves to the next menu with ArrowRight from an item, and to the next trigger once the menus are closed', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		get('file').focus();
		key(get('file'), 'ArrowDown');
		await settle(fixture);
		expect(document.activeElement).toBe(get('new'));

		key(document.activeElement, 'ArrowRight');
		await settle(fixture);
		expect(document.querySelector('[data-testid="file-menu"]')).toBeNull();
		expect(document.activeElement).toBe(get('edit-menu'));
		expect(get('edit').getAttribute('aria-expanded')).toBe('true');
		expect(fixture.componentInstance.opens).toEqual(['file:true', 'file:false', 'edit:true']);
		fixture.destroy();
	});
});
