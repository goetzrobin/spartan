import { ChangeDetectionStrategy, Component, ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { itemAt } from '@spartan-ng/brain/testing';
import { BrnPopoverImports, provideBrnPopoverObserver, type BrnPopoverTransition } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover id="observed">
			<button brnPopoverTrigger id="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal="let ctx" data-testid="content">Content</div>
		</div>
	`,
})
class ObservedHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover id="refusing" (openChangeDetails)="$event.cancel()">
			<button brnPopoverTrigger id="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal="let ctx" data-testid="content">Content</div>
		</div>
	`,
})
class RefusingHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover #popover="brnPopover" id="closing" (openChange)="$event && popover.api.close()">
			<button brnPopoverTrigger id="trigger">Open</button>
			<div brnPopoverContent *brnPopoverPortal="let ctx" data-testid="content">Content</div>
		</div>
	`,
})
class ClosingOnOpenHost {}

function press(element: HTMLElement): void {
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
}

describe.each(brnChangeDetectionModes)('BrnPopover observer (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('is not called when nothing provides it, and the popover still opens', async () => {
		const fixture = TestBed.createComponent(ObservedHost);
		await fixture.whenStable();
		press(document.getElementById('trigger') as HTMLElement);
		await fixture.whenStable();
		expect(document.querySelector('[data-testid="content"]')).not.toBeNull();
	});

	it('reports each transition with its event, the kinds before and after, and the open change', async () => {
		const seen: BrnPopoverTransition[] = [];
		TestBed.configureTestingModule({
			providers: [provideBrnPopoverObserver(() => (transition) => seen.push(transition))],
		});
		const fixture = TestBed.createComponent(ObservedHost);
		await fixture.whenStable();

		press(document.getElementById('trigger') as HTMLElement);
		await fixture.whenStable();
		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await fixture.whenStable();

		const granted = seen.filter((transition) => transition.outcome.kind === 'granted');
		expect(granted.map((transition) => [transition.event, transition.from, transition.to])).toEqual([
			['trigger-press', 'closed', 'open'],
			['escape-key', 'open', 'closing'],
		]);
		expect(granted.map((transition) => transition.outcome)).toEqual([
			{ kind: 'granted', change: expect.objectContaining({ open: true, reason: 'trigger-press' }) },
			{ kind: 'granted', change: expect.objectContaining({ open: false, reason: 'escape-key' }) },
		]);
		expect(seen.every((transition) => transition.popover === document.getElementById('observed'))).toBe(true);
	});

	it('reports a refused request with the change it asked for and none taken', async () => {
		const seen: BrnPopoverTransition[] = [];
		TestBed.configureTestingModule({
			providers: [provideBrnPopoverObserver(() => (transition) => seen.push(transition))],
		});
		const fixture = TestBed.createComponent(RefusingHost);
		await fixture.whenStable();

		press(document.getElementById('trigger') as HTMLElement);
		await fixture.whenStable();

		const refused = seen.filter((transition) => transition.outcome.kind === 'refused');
		expect(refused.map((transition) => [transition.event, transition.from, transition.to])).toEqual([
			['trigger-press', 'closed', 'closed'],
		]);
		expect(itemAt(refused, 0, 'refused').outcome).toEqual({
			kind: 'refused',
			requested: expect.objectContaining({ open: true, reason: 'trigger-press' }),
			fallback: 'unchanged',
		});
		expect(document.querySelector('[data-testid="content"]')).toBeNull();
	});

	it('reports a step started from an openChange handler after the step that caused it', async () => {
		const seen: BrnPopoverTransition[] = [];
		TestBed.configureTestingModule({
			providers: [provideBrnPopoverObserver(() => (transition) => seen.push(transition))],
		});
		const fixture = TestBed.createComponent(ClosingOnOpenHost);
		await fixture.whenStable();

		press(document.getElementById('trigger') as HTMLElement);
		await fixture.whenStable();

		const opened = seen.findIndex((transition) => transition.event === 'trigger-press');
		const closed = seen.findIndex((transition) => transition.event === 'program-close');
		expect(opened).toBeGreaterThanOrEqual(0);
		expect(closed).toBeGreaterThan(opened);
	});

	it('hands an error the observer throws to the ErrorHandler and still takes the step', async () => {
		const handled: unknown[] = [];
		TestBed.configureTestingModule({
			providers: [
				provideBrnPopoverObserver(() => () => {
					throw new Error('observer failed');
				}),
				{ provide: ErrorHandler, useValue: { handleError: (error: unknown) => handled.push(error) } },
			],
		});
		const fixture = TestBed.createComponent(ObservedHost);
		await fixture.whenStable();

		press(document.getElementById('trigger') as HTMLElement);
		await fixture.whenStable();

		expect(document.querySelector('[data-testid="content"]')).not.toBeNull();
		expect(handled.length).toBeGreaterThan(0);
	});

	it('reports nothing when the factory returns null', async () => {
		TestBed.configureTestingModule({ providers: [provideBrnPopoverObserver(() => null)] });
		const fixture = TestBed.createComponent(ObservedHost);
		await fixture.whenStable();
		press(document.getElementById('trigger') as HTMLElement);
		await fixture.whenStable();
		expect(document.querySelector('[data-testid="content"]')).not.toBeNull();
	});
});
