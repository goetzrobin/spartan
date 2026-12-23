import { ChangeDetectionStrategy, Component, type OnDestroy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnTabsImports } from '../index';
import { settle } from './brn-tabs-testing.test';

const STYLE = `
	.moves.moves { transition: opacity 300ms !important }
	.moves[data-starting-style], .moves[data-ending-style] { opacity: 0 }
`;
const broken = { now: false };

@Component({ selector: 'brn-test-content', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class Content implements OnDestroy {
	ngOnDestroy(): void {
		if (broken.now) throw new Error('content failed');
	}
}

@Component({
	imports: [BrnTabsImports, Content],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="a">
			<div brnTabsList aria-label="Tabs">
				<button brnTabsTrigger value="a" data-away>A</button>
				<button brnTabsTrigger value="b" data-press>B</button>
			</div>
			<div *brnTabsPresence="'b'" brnTabsPanel class="moves"><brn-test-content /></div>
		</div>
	`,
})
class Host {}

function pressed(mark: 'data-press' | 'data-away'): void {
	document.querySelector<HTMLElement>(`[${mark}]`)?.click();
}

function panels(): number {
	return document.querySelectorAll('.moves').length;
}

describe.each([{ throws: false }, { throws: true }])(
	'a panel that comes after one whose content threw while it was removed: $throws',
	({ throws }) => {
		const style = document.createElement('style');
		const errors: string[] = [];
		const ends: string[] = [];
		const failed = (event: ErrorEvent): void => {
			event.preventDefault();
			event.stopImmediatePropagation();
			errors.push(event.message);
		};
		const ended = (event: TransitionEvent): void => {
			ends.push(getComputedStyle(event.target as Element).opacity);
		};

		beforeEach(() => {
			style.textContent = STYLE;
			document.head.append(style);
			errors.length = 0;
			ends.length = 0;
			window.addEventListener('error', failed, { capture: true });
			document.addEventListener('transitionend', ended);
		});

		afterEach(() => {
			broken.now = false;
			style.remove();
			window.removeEventListener('error', failed, { capture: true });
			document.removeEventListener('transitionend', ended);
		});

		it('enters and leaves with its transitions, and nothing is reported', async () => {
			const fixture = TestBed.createComponent(Host);
			fixture.autoDetectChanges();
			await settle(fixture);
			pressed('data-press');
			await expect.poll(() => ends).toEqual(['1']);
			await settle(fixture);
			broken.now = throws;
			pressed('data-away');
			await expect.poll(panels).toBe(0);
			await settle(fixture);
			broken.now = false;
			const reported = vi.spyOn(console, 'error').mockImplementation(() => undefined);

			ends.length = 0;
			pressed('data-press');
			await expect.poll(() => ends).toEqual(['1']);
			await settle(fixture);
			pressed('data-away');
			await new Promise((resolve) => setTimeout(resolve, 150));
			expect(panels()).toBe(1);
			await expect.poll(panels).toBe(0);
			expect(reported.mock.calls).toEqual([]);
			reported.mockRestore();
		});
	},
);
