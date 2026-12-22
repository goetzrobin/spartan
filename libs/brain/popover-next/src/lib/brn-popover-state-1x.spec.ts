import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverContent, BrnPopoverTrigger } from '@spartan-ng/brain/popover';
import { BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

interface Host {
	readonly changes: unknown[];
}

@Component({
	imports: [BrnPopover, BrnPopoverContent, BrnPopoverTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover state="open" (stateChanged)="changes.push($event)">
			<button brnPopoverTrigger>Trigger</button>
			<div *brnPopoverContent data-testid="content">Content</div>
		</div>
	`,
})
class StateOpenHost implements Host {
	public readonly changes: unknown[] = [];
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [open]="true" (openChange)="changes.push($event)">
			<button brnPopoverTrigger>Trigger</button>
			<div *brnPopoverPortal brnPopoverPopup data-testid="content">Content</div>
		</div>
	`,
})
class BoundOpenHost implements Host {
	public readonly changes: unknown[] = [];
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover defaultOpen (openChange)="changes.push($event)">
			<button brnPopoverTrigger>Trigger</button>
			<div *brnPopoverPortal brnPopoverPopup data-testid="content">Content</div>
		</div>
	`,
})
class DefaultOpenHost implements Host {
	public readonly changes: unknown[] = [];
}

const isOpen = () => document.querySelector('[data-testid="content"]') !== null;

async function settle(fixture: ComponentFixture<Host>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

const DISMISSALS: [string, () => void][] = [
	[
		'an outside press',
		() => {
			const at = { bubbles: true, cancelable: true, clientX: 900, clientY: 900 };
			document.body.dispatchEvent(new PointerEvent('pointerdown', at));
			document.body.dispatchEvent(new MouseEvent('mousedown', at));
			document.body.dispatchEvent(new PointerEvent('pointerup', at));
			document.body.dispatchEvent(new MouseEvent('mouseup', at));
			document.body.dispatchEvent(new MouseEvent('click', at));
		},
	],
	[
		'Escape',
		() => {
			const target = document.activeElement ?? document.body;
			const init = { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true };
			target.dispatchEvent(new KeyboardEvent('keydown', init));
		},
	],
];

describe.each(brnChangeDetectionModes)('A popover that starts open (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	describe.each(DISMISSALS)('after %s', (_, dismiss) => {
		it.each<[string, Type<Host>, unknown[], boolean]>([
			['closes with state="open" of 1.x', StateOpenHost, ['open', 'closed'], false],
			['closes with defaultOpen, which replaces it', DefaultOpenHost, [false], false],
			['stays open with a bound open that nobody writes back', BoundOpenHost, [false], true],
		])('%s', async (_name, host, changes, staysOpen) => {
			const fixture = TestBed.createComponent(host);
			await settle(fixture);
			expect(isOpen()).toBe(true);

			dismiss();
			await vi.waitFor(() => expect(fixture.componentInstance.changes).toEqual(changes));
			await settle(fixture);

			await vi.waitFor(() => expect(isOpen()).toBe(staysOpen));
			expect(fixture.componentInstance.changes).toEqual(changes);
			fixture.destroy();
		});
	});
});
