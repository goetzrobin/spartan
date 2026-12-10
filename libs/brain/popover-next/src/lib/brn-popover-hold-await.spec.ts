import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails } from '../index';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

const PARENT_WAIT_MS = 50;
const AFTER_CLOSE_MS = 100;
const EXIT_ANIMATION_MS = 200;
const AFTER_EXIT_MS = 400;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [open]="open()" (openChangeDetails)="details($event)" (openChangeComplete)="completed.push($event)">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="popup">Content</div>
		</div>
	`,
})
class ControlledHoldHost {
	public readonly open = signal(true);
	public synchronous = false;
	public closeCalls = 0;
	public readonly completed: boolean[] = [];
	private _busy = false;

	public async details(details: BrnPopoverChangeDetails): Promise<void> {
		if (details.open) {
			this.open.set(true);
			return;
		}
		this.closeCalls++;
		if (this._busy) return;
		this._busy = true;
		if (this.synchronous) details.preventUnmountOnClose();
		await wait(PARENT_WAIT_MS);
		if (!this.synchronous) details.preventUnmountOnClose();
		this.open.set(false);
	}
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnPopover
			[defaultOpen]="true"
			(openChangeDetails)="details($event)"
			(openChangeComplete)="completed.push($event)"
		>
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal class="hold-exit" data-testid="popup">Content</div>
		</div>
	`,
})
class LateHoldHost {
	public readonly completed: boolean[] = [];

	public async details(details: BrnPopoverChangeDetails): Promise<void> {
		if (details.open) return;
		await Promise.resolve();
		details.preventUnmountOnClose();
	}
}

const css = `
	@keyframes brn-hold-exit { to { opacity: 0; } }
	.hold-exit[data-ending-style] { animation: brn-hold-exit ${EXIT_ANIMATION_MS}ms !important; }
`;

const popup = () => document.querySelector<HTMLElement>('[data-testid="popup"]');
const trigger = () => document.querySelector<HTMLElement>('[data-testid="trigger"]');

async function frames(fixture: ComponentFixture<unknown>, count = 3): Promise<void> {
	for (let pass = 0; pass < count; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function pressEscape(): void {
	const target = popup() ?? document.body;
	target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
}

describe.each(brnChangeDetectionModes)('BrnPopover hold after an await (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	const style = document.createElement('style');

	beforeAll(() => {
		style.textContent = css;
		document.head.append(style);
	});

	afterAll(() => {
		style.remove();
	});

	it.each([
		{ name: 'one close', closes: 1, synchronous: false },
		{ name: 'a second close during the wait', closes: 2, synchronous: false },
		{ name: 'a synchronous request and a second close during the wait', closes: 2, synchronous: true },
	])(
		'keeps a controlled popup from finishing its close when it prevents unmounting after an await, with $name [conformance-15-17]',
		async ({ closes, synchronous }) => {
			const fixture = TestBed.createComponent(ControlledHoldHost);
			const host = fixture.componentInstance;
			host.synchronous = synchronous;
			await frames(fixture);
			expect(popup()).not.toBeNull();

			pressEscape();
			if (closes === 2) pressEscape();
			expect(host.closeCalls).toBe(closes);

			await vi.waitFor(
				async () => {
					await frames(fixture, 1);
					expect(trigger()?.hasAttribute('data-popup-open')).toBe(false);
				},
				{ timeout: 2000, interval: 10 },
			);
			await wait(AFTER_CLOSE_MS);
			await frames(fixture);

			expect(host.completed).not.toContain(false);
			expect(popup()).not.toBeNull();
			fixture.destroy();
		},
	);

	it('does not report a close as complete when the handler prevents unmounting after an await [conformance-27]', async () => {
		const fixture = TestBed.createComponent(LateHoldHost);
		const host = fixture.componentInstance;
		await frames(fixture);
		expect(popup()).not.toBeNull();

		pressEscape();
		await vi.waitFor(
			async () => {
				await frames(fixture, 1);
				expect(popup()?.hasAttribute('data-ending-style')).toBe(true);
			},
			{ timeout: 2000, interval: 10 },
		);
		await wait(AFTER_EXIT_MS);
		await frames(fixture);

		expect(host.completed).not.toContain(false);
		expect(popup()).not.toBeNull();
		fixture.destroy();
	});
});
