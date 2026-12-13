import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnMenuCheckboxItemChangeDetails, BrnMenuRadioGroupChangeDetails } from '@spartan-ng/brain/menu-next';
import { HlmDropdownMenuImports } from '../index';

@Component({
	imports: [HlmDropdownMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #target data-testid="target"></div>
		<ng-container hlmDropdownMenu [open]="true" [modal]="false">
			<button hlmDropdownMenuTrigger>Open</button>
			<hlm-dropdown-menu-content *hlmDropdownMenuPortal="let ctx; container: target" data-testid="menu">
				<hlm-dropdown-menu-group>
					<hlm-dropdown-menu-label aria-hidden="false" data-testid="label">Group</hlm-dropdown-menu-label>
					<button hlmDropdownMenuItem disabled [focusableWhenDisabled]="false" data-testid="item">Item</button>
				</hlm-dropdown-menu-group>
				<hlm-dropdown-menu-separator orientation="vertical" data-testid="separator" />
				<button hlmDropdownMenuCheckboxItem data-testid="check" (checkedChangeDetails)="cancelChecked($event)">
					Ruler
				</button>
				<hlm-dropdown-menu-radio-group defaultValue="a" (valueChangeDetails)="cancelValue($event)">
					<button hlmDropdownMenuRadioItem value="a" data-testid="radio-a">A</button>
					<button hlmDropdownMenuRadioItem value="b" data-testid="radio-b">B</button>
				</hlm-dropdown-menu-radio-group>
			</hlm-dropdown-menu-content>
		</ng-container>
		<ng-container hlmDropdownMenu disabled [modal]="false">
			<button hlmDropdownMenuTrigger data-testid="disabled-trigger">Disabled</button>
			<hlm-dropdown-menu-content *hlmDropdownMenuPortal data-testid="disabled-menu">
				<button hlmDropdownMenuItem>Never</button>
			</hlm-dropdown-menu-content>
		</ng-container>
	`,
})
class ForwardsHost {
	public readonly events: string[] = [];

	public cancelChecked(details: BrnMenuCheckboxItemChangeDetails): void {
		this.events.push(`checked:${details.checked}`);
		details.cancel();
	}

	public cancelValue(details: BrnMenuRadioGroupChangeDetails<unknown>): void {
		this.events.push(`value:${String(details.value)}`);
		details.cancel();
	}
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

async function render(): Promise<ComponentFixture<ForwardsHost>> {
	const fixture = TestBed.createComponent(ForwardsHost);
	await settle(fixture);
	return fixture;
}

describe('HlmDropdownMenu forwards', () => {
	it('forwards the portal container, label aria-hidden, separator orientation and item focusableWhenDisabled', async () => {
		const fixture = await render();
		expect(get('target').contains(get('menu'))).toBe(true);
		expect(get('label').getAttribute('aria-hidden')).toBe('false');
		expect(get('separator').getAttribute('aria-orientation')).toBe('vertical');
		expect(get('item').hasAttribute('disabled')).toBe(true);
		fixture.destroy();
	});

	it('forwards checkedChangeDetails and valueChangeDetails', async () => {
		const fixture = await render();
		get('check').click();
		get('radio-b').click();
		await settle(fixture);
		expect(fixture.componentInstance.events).toEqual(['checked:true', 'value:b']);
		expect(get('check').getAttribute('aria-checked')).toBe('false');
		expect(get('radio-a').getAttribute('aria-checked')).toBe('true');
		fixture.destroy();
	});

	it('forwards disabled on the menu root', async () => {
		const fixture = await render();
		get('disabled-trigger').click();
		await settle(fixture);
		expect(document.querySelector('[data-testid="disabled-menu"]')).toBeNull();
		fixture.destroy();
	});
});
