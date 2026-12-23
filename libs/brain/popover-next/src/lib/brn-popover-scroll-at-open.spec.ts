import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="height: 3000px">
			<div brnPopover scrollBehavior="close" (openChangeDetails)="changes.push($event)">
				<button brnPopoverTrigger data-testid="trigger">Open</button>
				<div brnPopoverPopup *brnPopoverPortal data-testid="content">Content</div>
			</div>
		</div>
	`,
})
class ScrollAtOpenHost {
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

const content = () => document.querySelector('[data-testid="content"]');

function open(): void {
	const trigger = document.querySelector('[data-testid="trigger"]');
	trigger?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	trigger?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
}

async function frames(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 4; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

describe.each(brnChangeDetectionModes)(
	'BrnPopover with scrollBehavior close, scrolled while it opens (%s)',
	(_mode, providers) => {
		beforeEach(() => {
			TestBed.configureTestingModule({ providers });
		});

		afterEach(() => {
			window.scrollTo(0, 0);
		});

		it.each([
			{
				when: 'before',
				act: () => {
					window.scrollTo(0, 40);
					open();
				},
			},
			{
				when: 'after',
				act: () => {
					open();
					window.scrollTo(0, 40);
				},
			},
		])(
			'today ignores a scroll in the same task as the open, $when it, and closes on the next scroll',
			async ({ act }) => {
				const fixture = TestBed.createComponent(ScrollAtOpenHost);
				const changes = fixture.componentInstance.changes;
				await frames(fixture);
				const heard: boolean[] = [];
				const listen = () => heard.push(changes.length > 0);
				document.addEventListener('scroll', listen, { capture: true });

				act();
				await frames(fixture);
				expect(heard).toEqual([true]);
				expect(content()).not.toBeNull();
				expect(changes).toHaveLength(1);

				window.scrollTo(0, 80);
				await vi.waitFor(() => expect(changes.at(-1)).toMatchObject({ open: false, reason: 'scroll' }));
				document.removeEventListener('scroll', listen, { capture: true });
				fixture.destroy();
			},
		);
	},
);
