import {
	ChangeDetectionStrategy,
	Component,
	inject,
	InjectionToken,
	type OnDestroy,
	type Signal,
	type Type,
	viewChild,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnCollapsible, BrnCollapsibleImports, brnCollapsiblePanels } from '../index';
import { BRN_COLLAPSIBLE_SECOND_PANEL } from './brn-collapsible-dom';
import { settle } from './brn-collapsible-testing.test';

const STYLE = `
	.moves.moves { transition: opacity 300ms !important }
	.moves[data-starting-style], .moves[data-ending-style] { opacity: 0 }
`;
const broken = { now: false };
const LIVING_FIRST = new InjectionToken<boolean>('LIVING_FIRST');

@Component({ selector: 'brn-test-content', changeDetection: ChangeDetectionStrategy.OnPush, template: '' })
class Content implements OnDestroy {
	ngOnDestroy(): void {
		if (broken.now) throw new Error('content failed');
	}
}

@Component({
	imports: [BrnCollapsibleImports, Content],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCollapsible>
			<button brnCollapsibleTrigger data-press data-away>T</button>
			<div *brnCollapsiblePresence brnCollapsiblePanel class="moves"><brn-test-content /></div>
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

@Component({
	imports: [BrnCollapsibleImports, Content],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCollapsible #root="brnCollapsible" defaultOpen>
			<button brnCollapsibleTrigger data-press data-away>T</button>
			<ng-container *brnCollapsiblePresence>
				<div brnCollapsiblePanel class="moves"><brn-test-content /></div>
				<div brnCollapsiblePanel class="moves">Second</div>
			</ng-container>
		</div>
	`,
})
class TwoPanels {
	public readonly root = viewChild.required(BrnCollapsible);
}

@Component({
	imports: [BrnCollapsibleImports, Content],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCollapsible #root="brnCollapsible" defaultOpen>
			<button brnCollapsibleTrigger data-press data-away>T</button>
			@if (livingFirst) {
				<div brnCollapsiblePanel data-living>Living</div>
			}
			<div *brnCollapsiblePresence brnCollapsiblePanel class="moves"><brn-test-content /></div>
			@if (!livingFirst) {
				<div brnCollapsiblePanel data-living>Living</div>
			}
		</div>
	`,
})
class WithLivingPanel {
	public readonly root = viewChild.required(BrnCollapsible);
	public readonly livingFirst = inject(LIVING_FIRST);
}

describe('the panels that a collapsible holds after a removal throws', () => {
	afterEach(() => {
		broken.now = false;
		vi.restoreAllMocks();
	});

	async function removed(component: Type<{ readonly root: Signal<BrnCollapsible> }>): Promise<readonly HTMLElement[]> {
		const reported = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		const fixture = TestBed.createComponent(component);
		await settle(fixture);
		const root = fixture.componentInstance.root();
		expect(brnCollapsiblePanels(root.machine())).toHaveLength(2);
		expect(reported.mock.calls.map(([message]) => message)).toEqual([BRN_COLLAPSIBLE_SECOND_PANEL]);
		reported.mockClear();
		broken.now = true;
		pressed('data-away');
		await settle(fixture);
		await expect.poll(panels).toBe(0);
		await expect.poll(() => reported.mock.calls.map((call) => String(call.at(-1)))).toEqual(['Error: content failed']);
		return brnCollapsiblePanels(root.machine()).map((panel) => panel.element);
	}

	it('are none of those that were in the presence', async () => {
		expect(await removed(TwoPanels)).toEqual([]);
	});

	it.each([{ livingFirst: true }, { livingFirst: false }])(
		'are those outside the presence, the living one first: $livingFirst',
		async ({ livingFirst }) => {
			TestBed.configureTestingModule({ providers: [{ provide: LIVING_FIRST, useValue: livingFirst }] });
			const held = await removed(WithLivingPanel);
			expect(held).toEqual([document.querySelector('[data-living]')]);
		},
	);
});
