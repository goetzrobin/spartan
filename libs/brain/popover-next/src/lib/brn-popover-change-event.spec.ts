import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopover, BrnPopoverImports } from '../index';
import type { BrnPopoverChangeDetails } from './brn-popover-api';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="outside">Outside</button>
		<p data-testid="page">Page</p>
		<div brnPopover #popover="brnPopover" [modal]="false" (openChangeDetails)="changes.push($event)">
			<button brnPopoverTrigger data-testid="trigger">Toggle</button>
			<div brnPopoverContent *brnPopoverPortal data-testid="content">
				<button brnPopoverClose data-testid="close">Close</button>
			</div>
		</div>
	`,
})
class ChangeEventHost {
	public readonly popover = viewChild.required<BrnPopover>('popover');
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

async function until(fixture: ComponentFixture<unknown>, done: () => boolean): Promise<void> {
	for (let attempt = 0; attempt < 40 && !done(); attempt++) {
		await new Promise((resolve) => setTimeout(resolve, 25));
		await settle(fixture);
	}
	expect(done()).toBe(true);
}

describe.each(brnChangeDetectionModes)('BrnPopover change details event (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<ChangeEventHost>;
	let host: ChangeEventHost;
	let seen: Event[];
	const record = (event: Event) => {
		seen.push(event);
	};
	const last = (type: string) => seen.filter((event) => event.type === type).at(-1);

	beforeEach(async () => {
		TestBed.configureTestingModule({ providers });
		seen = [];
		document.addEventListener('click', record, { capture: true });
		document.addEventListener('keydown', record, { capture: true });
		document.addEventListener('focusin', record, { capture: true });
		fixture = TestBed.createComponent(ChangeEventHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
		document.removeEventListener('click', record, { capture: true });
		document.removeEventListener('keydown', record, { capture: true });
		document.removeEventListener('focusin', record, { capture: true });
	});

	it('carries the click that pressed the trigger and the click that pressed the close part', async () => {
		await userEvent.click(get('trigger'));
		await settle(fixture);
		const opened = last('click');
		await userEvent.click(get('close'));
		await until(fixture, () => find('content') === null);
		expect(host.changes.map(({ reason }) => reason)).toEqual(['trigger-press', 'close-press']);
		expect(opened).toBeInstanceOf(MouseEvent);
		expect(host.changes[0]?.event).toBe(opened);
		expect(host.changes[1]?.event).toBe(last('click'));
	});

	it('carries the Escape keydown, the outside click and the focus move that close the popover', async () => {
		await userEvent.click(get('trigger'));
		await settle(fixture);
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => find('content') === null);
		const escape = last('keydown');
		expect(escape).toBeInstanceOf(KeyboardEvent);
		expect(host.changes[1]).toMatchObject({ open: false, reason: 'escape-key' });
		expect(host.changes[1]?.event).toBe(escape);

		await userEvent.click(get('trigger'));
		await settle(fixture);
		await userEvent.click(get('page'));
		await until(fixture, () => find('content') === null);
		const outside = last('click');
		expect(outside).toBeInstanceOf(MouseEvent);
		expect(outside?.target).toBe(get('page'));
		expect(host.changes[3]).toMatchObject({ open: false, reason: 'outside-press' });
		expect(host.changes[3]?.event).toBe(outside);

		await userEvent.click(get('trigger'));
		await settle(fixture);
		get('outside').focus();
		await until(fixture, () => find('content') === null);
		const focus = last('focusin');
		expect(focus).toBeInstanceOf(FocusEvent);
		expect(focus?.target).toBe(get('outside'));
		expect(host.changes[5]).toMatchObject({ open: false, reason: 'focus-out' });
		expect(host.changes[5]?.event).toBe(focus);
	});

	it('creates an event of type brn-popover for a change no event caused, as Base UI creates one of type base-ui', async () => {
		host.popover().api.open();
		await settle(fixture);
		host.popover().api.close();
		await until(fixture, () => find('content') === null);
		expect(host.changes.map(({ open, reason }) => ({ open, reason }))).toEqual([
			{ open: true, reason: 'imperative-action' },
			{ open: false, reason: 'imperative-action' },
		]);
		for (const change of host.changes) {
			expect(change.event).toBeInstanceOf(Event);
			expect(change.event.type).toBe('brn-popover');
			expect(change.event.isTrusted).toBe(false);
			expect(seen).not.toContain(change.event);
		}
		expect(host.changes[0]?.event).not.toBe(host.changes[1]?.event);
	});
});
