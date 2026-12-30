import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnMenuCheckboxItemChangeDetails, BrnMenuRadioGroupChangeDetails } from '@spartan-ng/brain/menu-next';
import { HlmContextMenuImports } from '../index';

@Component({
	imports: [HlmContextMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div #target data-testid="target"></div>
		<ng-container hlmContextMenu [open]="true">
			<div hlmContextMenuTrigger style="height: 40px">Area</div>
			<hlm-context-menu-content *hlmContextMenuPortal="let ctx; container: target" data-testid="menu">
				<hlm-context-menu-group>
					<hlm-context-menu-label aria-hidden="false" data-testid="label">Group</hlm-context-menu-label>
					<button hlmContextMenuItem disabled [focusableWhenDisabled]="false" data-testid="item">Item</button>
				</hlm-context-menu-group>
				<hlm-context-menu-group [hidden]="true" data-testid="hidden-group">
					<button hlmContextMenuItem>Never</button>
				</hlm-context-menu-group>
				<button hlmContextMenuItem [hidden]="true" data-testid="hidden-item">Never</button>
				<button hlmContextMenuItem hidden data-testid="hidden-statically">Never</button>
				<hlm-context-menu-separator orientation="vertical" data-testid="separator" />
				<button hlmContextMenuCheckboxItem data-testid="check" (checkedChangeDetails)="cancelChecked($event)">
					Ruler
				</button>
				<hlm-context-menu-radio-group defaultValue="a" (valueChangeDetails)="cancelValue($event)">
					<button hlmContextMenuRadioItem value="a" data-testid="radio-a">A</button>
					<button hlmContextMenuRadioItem value="b" data-testid="radio-b">B</button>
				</hlm-context-menu-radio-group>
			</hlm-context-menu-content>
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

describe('HlmContextMenu forwards', () => {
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
