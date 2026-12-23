import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnMenu [modal]="false" (openChangeDetails)="changed($event)">
			<button brnMenuTrigger data-testid="trigger">Menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup"><button brnMenuItem data-testid="item">Item</button></div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class MenuHost {
	public readonly reasons: string[] = [];

	protected changed(details: BrnPopoverChangeDetails): void {
		if (details.open) return;
		this.reasons.push(details.reason);
		details.cancel();
	}
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div brnMenu [modal]="modal()" [open]="open()">
			<button brnMenuTrigger data-testid="trigger">Menu</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup"><button brnMenuItem data-testid="item">Item</button></div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class ControlledMenuHost {
	public readonly modal = signal<boolean | 'trap-focus'>(false);
	public readonly open = signal(true);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
	}
}

describe('Tab in a menu that the app closes later', () => {
	it.each([false, true, 'trap-focus'] as const)('ends after the trigger, with modal %s', async (modal) => {
		const fixture = TestBed.createComponent(ControlledMenuHost);
		fixture.componentInstance.modal.set(modal);
		await settle(fixture);
		document.querySelector<HTMLElement>('[data-testid="item"]')?.focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture);
		fixture.componentInstance.open.set(false);
		await settle(fixture);
		expect(document.querySelector('[data-testid="popup"]')).toBeNull();
		expect(document.activeElement?.getAttribute('data-testid')).toBe('after');
		fixture.destroy();
	});
});

describe('Tab in a menu whose close the app cancels', () => {
	it.each([
		{ keys: '{Tab}', name: 'Tab moves on to the element after the trigger', to: 'after' },
		{ keys: '{Shift>}{Tab}{/Shift}', name: 'Shift+Tab stays in the menu', to: 'popup' },
	])('$name, and the app is asked once', async ({ keys, to }) => {
		const fixture = TestBed.createComponent(MenuHost);
		const focused = (): string | undefined =>
			document.activeElement?.closest<HTMLElement>('[data-testid="popup"], [data-testid="after"]')?.dataset['testid'];
		await settle(fixture);
		document.querySelector<HTMLElement>('[data-testid="trigger"]')?.focus();
		await userEvent.keyboard('{Enter}');
		await settle(fixture);
		expect(focused()).toBe('popup');
		await userEvent.keyboard(keys);
		await settle(fixture);
		expect(focused()).toBe(to);
		expect(fixture.componentInstance.reasons).toEqual(['focus-out']);
		expect(document.querySelector('[data-testid="popup"]')).not.toBeNull();
		fixture.destroy();
	});
});
