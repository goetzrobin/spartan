import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [modal]="modal()" [open]="open()">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value placeholder="Select" /></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectItem value="apple" data-testid="apple">Apple</div>
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class ControlledSelectHost {
	public readonly modal = signal<boolean | 'trap-focus'>(false);
	public readonly open = signal(true);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
	}
}

const element = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

describe('Tab in a select that the app closes later', () => {
	it.each([
		{ modal: false, stays: false },
		{ modal: true, stays: false },
		{ modal: 'trap-focus', stays: true },
	] as const)('ends after the trigger, with modal $modal', async ({ modal, stays }) => {
		const fixture = TestBed.createComponent(ControlledSelectHost);
		fixture.componentInstance.modal.set(modal);
		await settle(fixture);
		element('apple')?.focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
		expect(element('popup')?.contains(document.activeElement)).toBe(stays);
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		await expect.poll(() => element('popup')?.checkVisibility() ?? false).toBe(false);
		expect(document.activeElement?.getAttribute('data-testid')).toBe('after');
		fixture.destroy();
	});
});
