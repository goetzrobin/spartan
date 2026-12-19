import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [defaultOpen]="true">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="content">Content</div>
		</div>
	`,
})
class OpenHost {}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
	}
}

function trackStartingStyle(): { seen: () => boolean; stop: () => void } {
	const selector = '[data-testid="content"][data-starting-style]';
	let seen = document.querySelector(selector) !== null;
	const observer = new MutationObserver(() => {
		if (document.querySelector(selector) !== null) seen = true;
	});
	observer.observe(document.body, { subtree: true, childList: true, attributes: true });
	return {
		seen: () => seen,
		stop: () => {
			observer.disconnect();
		},
	};
}

describe.each(brnChangeDetectionModes)('BrnPopover open on the first render (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it('mounts a defaultOpen popup without data-starting-style, and gives a later open one', async () => {
		const tracker = trackStartingStyle();
		const fixture = TestBed.createComponent(OpenHost);
		try {
			await settle(fixture);
			expect(document.querySelector('[data-testid="content"]')).not.toBeNull();
			expect(tracker.seen()).toBe(false);

			document.querySelector<HTMLElement>('[data-testid="trigger"]')?.click();
			await settle(fixture);
			expect(document.querySelector('[data-testid="content"]')).toBeNull();

			document.querySelector<HTMLElement>('[data-testid="trigger"]')?.click();
			await settle(fixture);
			expect(document.querySelector('[data-testid="content"]')).not.toBeNull();
			expect(tracker.seen()).toBe(true);
		} finally {
			tracker.stop();
			fixture.destroy();
		}
	});
});
