import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnPopoverImports } from '../index';
import { BrnPopover } from './brn-popover';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import type { BrnPopoverOwnerChange } from './model/brn-popover-derived';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover>
			<button brnPopoverTrigger id="first">First</button>
			<button brnPopoverTrigger id="second">Second</button>
			<div brnPopoverContent *brnPopoverPortal="let ctx">Content</div>
		</div>
	`,
})
class OwnerHost {
	public readonly popover = viewChild.required(BrnPopover);
}

const byId = (id: string) => document.getElementById(id);

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function press(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	const target = byId(id);
	target?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true, pointerType: 'mouse' }));
	target?.focus();
	target?.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true, detail: 1 }));
	await settle(fixture);
}

describe.each(brnChangeDetectionModes)('BrnPopover ownerChanged behaviour (%s)', (_mode, providers) => {
	it('reports the trigger whose content is shown on open, switch and close', async () => {
		TestBed.configureTestingModule({ providers });
		const fixture = TestBed.createComponent(OwnerHost);
		await settle(fixture);
		const changes: BrnPopoverOwnerChange[] = [];
		fixture.componentInstance.popover().behavior.use({ ownerChanged: (change) => changes.push(change) });

		await press(fixture, 'first');
		await press(fixture, 'second');
		await press(fixture, 'second');
		expect(changes.map((change) => [change.from === null, change.to === null])).toEqual([
			[true, false],
			[false, false],
			[false, true],
		]);
		expect(changes[1]?.from).toBe(changes[0]?.to);
		expect(changes[2]?.from).toBe(changes[1]?.to);
		expect(changes[1]?.to).not.toBe(changes[0]?.to);
	});
});
