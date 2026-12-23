import { ChangeDetectionStrategy, Component, input, type OnDestroy, signal } from '@angular/core';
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
	selector: 'brn-test-wrapper',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<ng-content />
		}
	`,
})
class Wrapper {
	public readonly shown = input(false);
}

@Component({
	imports: [BrnTabsImports, Content, Wrapper],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs [(value)]="value">
			<div brnTabsList aria-label="Tabs">
				<button brnTabsTrigger value="a">A</button>
				<button brnTabsTrigger value="b">B</button>
				<button brnTabsTrigger value="c">C</button>
			</div>
			<div *brnTabsPresence="'b'" brnTabsPanel class="moves"><brn-test-content /></div>
			<brn-test-wrapper [shown]="shown()"><div brnTabsPanel value="c" data-testid="living">C</div></brn-test-wrapper>
		</div>
	`,
})
class WithLivingPanel {
	public readonly value = signal<unknown>('b');
	public readonly shown = signal(false);
}

afterEach(() => {
	broken.now = false;
	vi.restoreAllMocks();
});

it('leaves a panel that is not in the page but alive alone when the removal of another one throws', async () => {
	const fixture = TestBed.createComponent(WithLivingPanel);
	await settle(fixture);
	broken.now = true;
	fixture.componentInstance.value.set('a');
	const reported = vi.spyOn(console, 'error').mockImplementation(() => undefined);
	await settle(fixture);
	await expect.poll(panels).toBe(0);
	broken.now = false;
	const errors = reported.mock.calls.map(String);
	reported.mockRestore();
	expect(errors).toEqual(['Error: content failed']);

	fixture.componentInstance.shown.set(true);
	fixture.componentInstance.value.set('c');
	await settle(fixture);
	const living = document.querySelector('[data-testid="living"]');
	expect(living).not.toBeNull();
	expect(living).not.toHaveAttribute('hidden');
	expect(living).not.toHaveAttribute('inert');
});
