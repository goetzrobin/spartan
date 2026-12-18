import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { createBrnMenuHandle } from '@spartan-ng/brain/menu-next';
import { HlmDropdownMenuImports } from '../index';

@Component({
	imports: [HlmDropdownMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button hlmDropdownMenuTrigger [handle]="handle" id="detached" data-testid="detached" [payload]="'detached'">
			Detached
		</button>
		<button hlmDropdownMenuTrigger [handle]="handle" id="second" data-testid="second" [payload]="'second'">
			Second
		</button>
		<ng-container hlmDropdownMenu #menu="hlmDropdownMenu" [handle]="handle" [modal]="false">
			<hlm-dropdown-menu-content *hlmDropdownMenuPortal data-testid="menu">
				<button hlmDropdownMenuItem data-testid="item">{{ menu.payload() ?? 'none' }}</button>
			</hlm-dropdown-menu-content>
		</ng-container>
		<ng-container hlmDropdownMenu #contained="hlmDropdownMenu" [modal]="false">
			<button hlmDropdownMenuTrigger data-testid="contained-a" [payload]="'a'">A</button>
			<button hlmDropdownMenuTrigger data-testid="contained-b" [payload]="'b'">B</button>
			<hlm-dropdown-menu-content *hlmDropdownMenuPortal data-testid="contained-menu">
				<button hlmDropdownMenuItem data-testid="contained-item">{{ contained.payload() ?? 'none' }}</button>
			</hlm-dropdown-menu-content>
		</ng-container>
	`,
})
class HandleHost {
	public readonly handle = createBrnMenuHandle<string>();
}

function get(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	fixture.detectChanges();
	await fixture.whenStable();
	fixture.detectChanges();
}

async function render(): Promise<ComponentFixture<HandleHost>> {
	const fixture = TestBed.createComponent(HandleHost);
	await settle(fixture);
	return fixture;
}

describe('HlmDropdownMenu handle and payload', () => {
	it('opens the menu from a detached trigger and shows its payload', async () => {
		const fixture = await render();
		get('detached').click();
		await settle(fixture);
		expect(get('item').textContent?.trim()).toBe('detached');
		expect(get('detached').getAttribute('aria-expanded')).toBe('true');
		expect(get('detached').getAttribute('aria-controls')).toBe(get('menu').id);
		expect(get('second').getAttribute('aria-expanded')).toBe('false');
		fixture.destroy();
	});

	it('moves to the payload of another detached trigger', async () => {
		const fixture = await render();
		get('detached').click();
		await settle(fixture);
		get('second').click();
		await settle(fixture);
		expect(get('item').textContent?.trim()).toBe('second');
		expect(get('second').getAttribute('aria-expanded')).toBe('true');
		expect(get('detached').getAttribute('aria-expanded')).toBe('false');
		fixture.destroy();
	});

	it('opens and closes the menu through the handle', async () => {
		const fixture = await render();
		fixture.componentInstance.handle.open('second');
		await settle(fixture);
		expect(get('item').textContent?.trim()).toBe('second');
		fixture.componentInstance.handle.close();
		await settle(fixture);
		expect(document.querySelector('[data-testid="menu"]')?.hasAttribute('data-closed') ?? true).toBe(true);
		expect(get('second').getAttribute('aria-expanded')).toBe('false');
		fixture.destroy();
	});

	it('shows the payload of the contained trigger that opened the menu', async () => {
		const fixture = await render();
		get('contained-b').click();
		await settle(fixture);
		expect(get('contained-item').textContent?.trim()).toBe('b');
		get('contained-a').click();
		await settle(fixture);
		expect(get('contained-item').textContent?.trim()).toBe('a');
		fixture.destroy();
	});
});
