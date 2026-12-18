import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover keepMounted>
			<button brnPopoverTrigger id="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="content">Content</div>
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
			<div brnPopoverPopup *brnPopoverPortal data-testid="content">Content</div>
		</div>
	`,
})
class ToggledHost {
	public readonly keep = signal(false);
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [keepMounted]="keep()">
			<button brnPopoverTrigger id="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="content">Content</div>
		</div>
	`,
})
class BehaviorHost {
	public readonly keep = signal(false);
	public readonly wanted = signal(false);
	public readonly popover = viewChild.required(BrnPopover);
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

	it('mounts the popup hidden when a behavior starts to keep it mounted, and removes it when it stops', async () => {
		const fixture = TestBed.createComponent(BehaviorHost);
		const host = fixture.componentInstance;
		const content = () => document.querySelector<HTMLElement>('[data-testid="content"]');
		try {
			await settle(fixture);
			host.popover().behavior.use({ keepsMounted: () => host.wanted() });
			expect(content()).toBeNull();
			host.wanted.set(true);
			host.popover().send({ type: 'behavior-keep-changed', keep: true });
			await settle(fixture);
			expect(content()?.checkVisibility()).toBe(false);
			host.wanted.set(false);
			host.popover().send({ type: 'behavior-keep-changed', keep: false });
			await settle(fixture);
			expect(content()).toBeNull();
		} finally {
			fixture.destroy();
		}
	});

	it('keeps the popup mounted after it closes while a behavior keeps it, whatever the input says', async () => {
		const fixture = TestBed.createComponent(BehaviorHost);
		const host = fixture.componentInstance;
		const content = () => document.querySelector<HTMLElement>('[data-testid="content"]');
		try {
			await settle(fixture);
			host.popover().behavior.use({ keepsMounted: () => true });
			host.popover().api.open();
			await settle(fixture);
			expect(content()?.checkVisibility()).toBe(true);
			host.popover().api.close();
			await settle(fixture);
			expect(content()?.checkVisibility()).toBe(false);
		} finally {
			fixture.destroy();
		}
	});

	it('does not unmount a popup that a behavior keeps when the keepMounted input turns off', async () => {
		const fixture = TestBed.createComponent(BehaviorHost);
		const host = fixture.componentInstance;
		const content = () => document.querySelector<HTMLElement>('[data-testid="content"]');
		try {
			host.keep.set(true);
			await settle(fixture);
			host.popover().behavior.use({ keepsMounted: () => true });
			host.keep.set(false);
			await settle(fixture);
			expect(content()?.checkVisibility()).toBe(false);
		} finally {
			fixture.destroy();
		}
	});

	it('tells an announcing behavior that the popup is mounted, once its content is in the document', async () => {
		const fixture = TestBed.createComponent(BehaviorHost);
		const host = fixture.componentInstance;
		const content = () => document.querySelector<HTMLElement>('[data-testid="content"]');
		const mounts: boolean[] = [];
		try {
			await settle(fixture);
			host.popover().behavior.use({
				announces: () => true,
				keepsMounted: () => host.wanted(),
				mounted: () => mounts.push(content() !== null),
			});
			host.wanted.set(true);
			host.popover().send({ type: 'behavior-keep-changed', keep: true });
			expect(mounts).toEqual([true]);
			host.popover().api.open();
			await settle(fixture);
			host.popover().api.close();
			await settle(fixture);
			expect(mounts).toEqual([true]);
		} finally {
			fixture.destroy();
		}
	});

	it('tells an announcing behavior about the mount that an open makes', async () => {
		const fixture = TestBed.createComponent(BehaviorHost);
		const host = fixture.componentInstance;
		const mounts: boolean[] = [];
		try {
			await settle(fixture);
			host.popover().behavior.use({
				announces: () => true,
				mounted: () => mounts.push(document.querySelector('[data-testid="content"]') !== null),
			});
			host.popover().api.open();
			expect(mounts).toEqual([true]);
		} finally {
			fixture.destroy();
		}
	});
});
