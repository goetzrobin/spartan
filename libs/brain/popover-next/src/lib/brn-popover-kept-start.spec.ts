import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover keepMounted>
			<button brnPopoverTrigger id="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">Content</div>
		</div>
	`,
})
class KeptHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [keepMounted]="keep()">
			<button brnPopoverTrigger id="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">Content</div>
		</div>
	`,
})
class ToggledHost {
	public readonly keep = signal(false);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

describe.each(brnChangeDetectionModes)('BrnPopover keepMounted (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('renders the popup hidden before it is first opened, as Base UI does', async () => {
		const fixture = TestBed.createComponent(KeptHost);
		try {
			await settle(fixture);
			const content = document.querySelector<HTMLElement>('[data-testid="content"]');
			expect(content).not.toBeNull();
			expect(content?.hasAttribute('data-open')).toBe(false);
			expect(content?.checkVisibility()).toBe(false);
		} finally {
			fixture.destroy();
		}
	});

	it('mounts the popup hidden when keepMounted turns on while closed, and removes it when it turns off', async () => {
		const fixture = TestBed.createComponent(ToggledHost);
		const content = () => document.querySelector<HTMLElement>('[data-testid="content"]');
		try {
			await settle(fixture);
			expect(content()).toBeNull();
			fixture.componentInstance.keep.set(true);
			await settle(fixture);
			expect(content()?.checkVisibility()).toBe(false);
			fixture.componentInstance.keep.set(false);
			await settle(fixture);
			expect(content()).toBeNull();
		} finally {
			fixture.destroy();
		}
	});
});
