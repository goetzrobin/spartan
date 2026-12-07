import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopoverImports, provideBrnPopoverObserver, type BrnPopoverTransition } from '../index';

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

function press(element: HTMLElement): void {
	element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
	element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
}

describe('BrnPopover observer', () => {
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

		const changes = seen.filter((transition) => transition.change !== null);
		expect(changes.map((transition) => [transition.event, transition.from, transition.to])).toEqual([
			['trigger-press', 'closed', 'open'],
			['escape-key', 'open', 'closing'],
		]);
		expect(changes.map((transition) => [transition.change?.open, transition.change?.reason])).toEqual([
			[true, 'trigger-press'],
			[false, 'escape-key'],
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

		const refused = seen.filter((transition) => transition.requested !== null);
		expect(refused.map((transition) => [transition.event, transition.from, transition.to, transition.change])).toEqual([
			['trigger-press', 'closed', 'closed', null],
		]);
		expect(refused[0].requested).toEqual(expect.objectContaining({ open: true, reason: 'trigger-press' }));
		expect(document.querySelector('[data-testid="content"]')).toBeNull();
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
