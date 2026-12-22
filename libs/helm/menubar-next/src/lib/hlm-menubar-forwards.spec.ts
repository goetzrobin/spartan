import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnMenuCheckboxItemChangeDetails, BrnMenuRadioGroupChangeDetails } from '@spartan-ng/brain/menu-next';
import { HlmMenubarImports } from '../index';

@Component({
	imports: [HlmMenubarImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #target data-testid="target"></div>
		<hlm-menubar>
			<ng-container hlmMenubarMenu [open]="true" [modal]="false">
				<button hlmMenubarTrigger>File</button>
				<hlm-menubar-content *hlmMenubarPortal="let ctx; container: target" data-testid="menu">
					<hlm-menubar-group>
						<hlm-menubar-label aria-hidden="false" data-testid="label">Group</hlm-menubar-label>
						<button hlmMenubarItem disabled [focusableWhenDisabled]="false" data-testid="item">Item</button>
					</hlm-menubar-group>
					<hlm-menubar-group [hidden]="true" data-testid="hidden-group">
						<button hlmMenubarItem>Never</button>
					</hlm-menubar-group>
					<button hlmMenubarItem [hidden]="true" data-testid="hidden-item">Never</button>
					<button hlmMenubarItem hidden data-testid="hidden-statically">Never</button>
					<hlm-menubar-separator orientation="vertical" data-testid="separator" />
					<button hlmMenubarCheckboxItem data-testid="check" (checkedChangeDetails)="cancelChecked($event)">
						Ruler
					</button>
					<hlm-menubar-radio-group defaultValue="a" (valueChangeDetails)="cancelValue($event)">
						<button hlmMenubarRadioItem value="a" data-testid="radio-a">A</button>
						<button hlmMenubarRadioItem value="b" data-testid="radio-b">B</button>
					</hlm-menubar-radio-group>
				</hlm-menubar-content>
			</ng-container>
		</hlm-menubar>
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

describe('HlmMenubar forwards', () => {
	it('forwards the portal container, label aria-hidden, separator orientation and item focusableWhenDisabled', async () => {
		const fixture = await render();
		expect(get('target').contains(get('menu'))).toBe(true);
		expect(get('label').getAttribute('aria-hidden')).toBe('false');
		expect(get('separator').getAttribute('aria-orientation')).toBe('vertical');
		expect(get('item').hasAttribute('disabled')).toBe(true);
		fixture.destroy();
	});

	it('keeps an item and a group the app hides hidden', async () => {
		const fixture = await render();
		for (const id of ['hidden-group', 'hidden-item', 'hidden-statically']) {
			expect(get(id).hidden, id).toBe(true);
			expect(get(id).checkVisibility(), id).toBe(false);
		}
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
});
