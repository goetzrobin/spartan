import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { page } from 'vitest/browser';
import { HlmDropdownMenuImports } from '../index';

@Component({
	imports: [HlmDropdownMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 100px 300px">
			<ng-container hlmDropdownMenu (openChange)="opens.push($event)">
				<button hlmDropdownMenuTrigger data-testid="trigger">Open</button>
				<hlm-dropdown-menu-content *hlmDropdownMenuPortal data-testid="content" style="display: block; width: 160px">
					<hlm-dropdown-menu-group data-testid="group">
						<hlm-dropdown-menu-label data-testid="label">Account</hlm-dropdown-menu-label>
						<button hlmDropdownMenuItem data-testid="profile" (click)="clicks.push('profile')">Profile</button>
						<button hlmDropdownMenuItem variant="destructive" inset data-testid="delete">Delete</button>
					</hlm-dropdown-menu-group>
					<hlm-dropdown-menu-separator data-testid="separator" />
					<button hlmDropdownMenuCheckboxItem data-testid="check" (checkedChange)="checks.push($event)">
						Bar
						<hlm-dropdown-menu-checkbox-item-indicator data-testid="check-indicator" />
					</button>
					<hlm-dropdown-menu-radio-group defaultValue="a" (valueChange)="values.push($event)">
						<button hlmDropdownMenuRadioItem value="a" data-testid="radio-a">A</button>
						<button hlmDropdownMenuRadioItem value="b" data-testid="radio-b">B</button>
					</hlm-dropdown-menu-radio-group>
					<ng-container hlmDropdownMenuSub>
						<button hlmDropdownMenuSubTrigger data-testid="sub-trigger">
							More
							<hlm-dropdown-menu-sub-trigger-indicator />
						</button>
						<hlm-dropdown-menu-sub-content
							*hlmDropdownMenuPortal
							data-testid="sub-content"
							style="display: block; width: 120px"
						>
							<button hlmDropdownMenuItem data-testid="sub-item">Sub item</button>
						</hlm-dropdown-menu-sub-content>
					</ng-container>
				</hlm-dropdown-menu-content>
			</ng-container>
		</div>
	`,
})
class Host {
	public readonly opens: boolean[] = [];
	public readonly clicks: string[] = [];
	public readonly checks: boolean[] = [];
	public readonly values: unknown[] = [];
}

@Component({
	imports: [HlmDropdownMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<ng-container hlmDropdownMenu>
			<button hlmDropdownMenuTrigger data-testid="trigger">Open</button>
			<hlm-dropdown-menu-content *hlmDropdownMenuPortal data-testid="content">
				<button hlmDropdownMenuItem [disabled]="false" data-testid="github">GitHub</button>
				<button hlmDropdownMenuItem [disabled]="true" data-testid="support">Support</button>
			</hlm-dropdown-menu-content>
		</ng-container>
	`,
})
class BoundDisabledHost {}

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

describe('HlmDropdownMenu', () => {
	beforeEach(async () => {
		await page.viewport(1000, 700);
	});

	it('opens below the trigger, aligned to its start with a 4px gap, with the slots and classes on every part [old-menu-1]', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		get('trigger').click();
		await settle(fixture);

		const content = get('content');
		const trigger = get('trigger').getBoundingClientRect();
		const box = content.getBoundingClientRect();
		expect(content.getAttribute('role')).toBe('menu');
		expect(content.getAttribute('data-slot')).toBe('dropdown-menu-content');
		expect(content.getAttribute('data-side')).toBe('bottom');
		expect(content.className).toContain('spartan-dropdown-menu-content');
		expect(content.className).toContain('spartan-dropdown-menu-content-logical');
		expect(Math.round(box.top - trigger.bottom)).toBe(4);
		expect(Math.round(box.left - trigger.left)).toBe(0);
		expect(get('trigger').getAttribute('data-slot')).toBe('dropdown-menu-trigger');
		expect(get('group').getAttribute('aria-labelledby')).toBe(get('label').id);
		expect(get('label').className).toContain('spartan-dropdown-menu-label');
		expect(get('profile').className).toContain('spartan-dropdown-menu-item');
		expect(get('profile').getAttribute('data-variant')).toBe('default');
		expect(get('delete').getAttribute('data-variant')).toBe('destructive');
		expect(get('delete').hasAttribute('data-inset')).toBe(true);
		expect(get('separator').getAttribute('role')).toBe('separator');
		expect(get('check').className).toContain('spartan-dropdown-menu-checkbox-item');
		expect(get('radio-a').className).toContain('spartan-dropdown-menu-radio-item');
		expect(fixture.componentInstance.opens).toEqual([true]);
		fixture.destroy();
	});

	it('forwards the checkbox and radio outputs and closes on an item click', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		get('trigger').click();
		await settle(fixture);

		expect(get('check-indicator').className).toContain('group-data-checked/dropdown-menu-checkbox:opacity-100');
		get('check').click();
		await settle(fixture);
		expect(get('check').getAttribute('aria-checked')).toBe('true');
		expect(fixture.componentInstance.checks).toEqual([true]);

		expect(get('radio-a').getAttribute('aria-checked')).toBe('true');
		get('radio-b').click();
		await settle(fixture);
		expect(get('radio-b').getAttribute('aria-checked')).toBe('true');
		expect(fixture.componentInstance.values).toEqual(['b']);
		expect(document.querySelector('[data-testid="content"]')).not.toBeNull();

		get('profile').click();
		await settle(fixture);
		expect(fixture.componentInstance.clicks).toEqual(['profile']);
		expect(fixture.componentInstance.opens).toEqual([true, false]);
		expect(document.querySelector('[data-testid="content"]')).toBeNull();
		fixture.destroy();
	});

	it('opens the submenu to the right of its trigger with ArrowRight and closes it with ArrowLeft', async () => {
		const fixture = TestBed.createComponent(Host);
		await settle(fixture);
		get('trigger').click();
		await settle(fixture);
		get('sub-trigger').focus();
		await settle(fixture);
		key(document.activeElement, 'ArrowRight');
		await settle(fixture);

		const sub = get('sub-content');
		expect(sub.getAttribute('data-slot')).toBe('dropdown-menu-sub-content');
		expect(sub.getAttribute('data-side')).toBe('inline-end');
		expect(sub.className).toContain('spartan-dropdown-menu-sub-content');
		expect(sub.className).toContain('spartan-dropdown-menu-content-logical');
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

	it('leaves an item bound to [disabled]="false" enabled, and marks one bound to true with aria-disabled [old-menu-6]', async () => {
		const fixture = TestBed.createComponent(BoundDisabledHost);
		await settle(fixture);
		get('trigger').click();
		await settle(fixture);

		expect(get('github').hasAttribute('disabled')).toBe(false);
		expect(get('github').hasAttribute('aria-disabled')).toBe(false);
		expect(get('github').hasAttribute('data-disabled')).toBe(false);
		expect(get('support').hasAttribute('disabled')).toBe(false);
		expect(get('support').getAttribute('aria-disabled')).toBe('true');
		expect(get('support').hasAttribute('data-disabled')).toBe(true);
		fixture.destroy();
	});
});
