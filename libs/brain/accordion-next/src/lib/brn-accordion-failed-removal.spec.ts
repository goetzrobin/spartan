import { ChangeDetectionStrategy, Component, type OnDestroy } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnAccordionImports } from '../index';
import { settle } from './brn-accordion-testing.test';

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
	imports: [BrnAccordionImports, Content],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnAccordion>
			<div brnAccordionItem value="b">
				<h3 brnAccordionHeader><button brnAccordionTrigger data-press data-away>T</button></h3>
				<div *brnAccordionPresence brnAccordionPanel class="moves"><brn-test-content /></div>
			</div>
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
	'the panel after a removal in which content throws: $throws',
	({ throws }) => {
		const style = document.createElement('style');
		const ends: string[] = [];
		const ended = (event: TransitionEvent): void => {
			ends.push(getComputedStyle(event.target as Element).opacity);
		};
		const leaving: number[] = [];
		const ran = (event: TransitionEvent): void => {
			if ((event.target as Element).hasAttribute('data-ending-style')) leaving.push(panels());
		};

		beforeEach(() => {
			style.textContent = STYLE;
			document.head.append(style);
			ends.length = 0;
			leaving.length = 0;
			document.addEventListener('transitionend', ended);
			document.addEventListener('transitionrun', ran);
		});

		afterEach(() => {
			broken.now = false;
			style.remove();
			document.removeEventListener('transitionend', ended);
			document.removeEventListener('transitionrun', ran);
			vi.restoreAllMocks();
		});

		it('enters and leaves with its transitions, and only the error of the content is reported', async () => {
			const fixture = TestBed.createComponent(Host);
			fixture.autoDetectChanges();
			await settle(fixture);
			pressed('data-press');
			await expect.poll(() => ends).toEqual(['1']);
			await settle(fixture);
			broken.now = throws;
			const reported = vi.spyOn(console, 'error').mockImplementation(() => undefined);
			pressed('data-away');
			await expect.poll(panels).toBe(0);
			await settle(fixture);
			expect(reported.mock.calls.map(String)).toEqual(throws ? ['Error: content failed'] : []);
			reported.mockClear();
			broken.now = false;

			ends.length = 0;
			pressed('data-press');
			await expect.poll(() => ends).toEqual(['1']);
			await settle(fixture);
			leaving.length = 0;
			pressed('data-away');
			await expect.poll(() => leaving).toEqual([1]);
			await expect.poll(panels).toBe(0);
			expect(reported.mock.calls).toEqual([]);
		});
	},
);
