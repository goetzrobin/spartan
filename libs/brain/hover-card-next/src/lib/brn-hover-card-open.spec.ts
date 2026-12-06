import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnHoverCardImports, createBrnHoverCardHandle } from '../index';
import { find, get, isOpen, moveOver, parkRealPointer, pointer, settle } from './brn-hover-card-test-helpers';

interface Change {
	open: boolean;
	reason: string;
	trigger: string | null;
	cancel(): void;
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard defaultOpen (openChangeDetails)="changes.push($event)">
			<a brnHoverCardTrigger href="#a" id="only" [delay]="0" [closeDelay]="30" data-testid="trigger">Link</a>
			<div brnHoverCardContent *brnHoverCardPortal data-testid="content">Content</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class DefaultOpenHost {
	public readonly changes: Change[] = [];
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard [open]="open()" (openChange)="requests.push($event)">
			<a brnHoverCardTrigger href="#a" [delay]="0" [closeDelay]="30" data-testid="trigger">Link</a>
			<div brnHoverCardContent *brnHoverCardPortal data-testid="content">Content</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class ControlledHost {
	public readonly open = signal(false);
	public readonly requests: boolean[] = [];
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<a brnHoverCardTrigger href="#a" id="first" [handle]="handle" payload="First" data-testid="first">First</a>
		<a brnHoverCardTrigger href="#b" id="second" [handle]="handle" payload="Second" data-testid="second">Second</a>
		<div brnHoverCard [handle]="handle" [open]="open()" [triggerId]="triggerId()">
			<div brnHoverCardContent *brnHoverCardPortal="let card; handle: handle" data-testid="content">
				{{ record(card.payload) }}
			</div>
		</div>
	`,
})
class ControlledTriggerHost {
	public readonly handle = createBrnHoverCardHandle<string>();
	public readonly open = signal(true);
	public readonly triggerId = signal<string | null>('first');
	public readonly payloads: (string | null)[] = [];

	protected record(payload: string | null): string | null {
		this.payloads.push(payload);
		return payload;
	}
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard [handle]="handle" defaultOpen defaultTriggerId="first" (openChangeDetails)="onChange($event)">
			@if (showFirst()) {
				<a brnHoverCardTrigger href="#a" id="first" payload="First" [delay]="0" data-testid="first">First</a>
			}
			<a brnHoverCardTrigger href="#b" id="second" payload="Second" [delay]="0" data-testid="second">Second</a>
			<div brnHoverCardContent *brnHoverCardPortal="let card; handle: handle" data-testid="content">
				{{ card.payload }}
			</div>
		</div>
	`,
})
class RemovedTriggerHost {
	public readonly handle = createBrnHoverCardHandle<string>();
	public readonly showFirst = signal(true);
	public readonly refuse = signal(false);
	public readonly changes: Change[] = [];

	protected onChange(change: Change): void {
		this.changes.push(change);
		if (!change.open && this.refuse()) change.cancel();
	}
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (showFirst()) {
			<a brnHoverCardTrigger href="#a" id="first" [handle]="handle" [delay]="0" data-testid="first">First</a>
		}
		<a brnHoverCardTrigger href="#b" id="second" [handle]="handle" [delay]="0" data-testid="second">Second</a>
		<div brnHoverCard [handle]="handle" defaultOpen defaultTriggerId="first" (openChangeDetails)="changes.push($event)">
			<div brnHoverCardContent *brnHoverCardPortal="let card; handle: handle" data-testid="content">Content</div>
		</div>
	`,
})
class RemovedDetachedTriggerHost {
	public readonly handle = createBrnHoverCardHandle();
	public readonly showFirst = signal(true);
	public readonly changes: Change[] = [];
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard (openChangeDetails)="$event.cancel()">
			<a brnHoverCardTrigger href="#a" [delay]="0" data-testid="trigger">Link</a>
			<div brnHoverCardContent *brnHoverCardPortal data-testid="content">Content</div>
		</div>
	`,
})
class RefusingHost {}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard defaultOpen [open]="open">
			<a brnHoverCardTrigger href="#a">Link</a>
			<div brnHoverCardContent *brnHoverCardPortal>Content</div>
		</div>
	`,
})
class BothHost {
	public open = false;
}

describe('BrnHoverCard opened without a hover', () => {
	beforeEach(parkRealPointer);

	let fixture: ComponentFixture<unknown>;

	afterEach(() => {
		fixture.destroy();
	});

	async function create<T>(host: new () => T): Promise<ComponentFixture<T>> {
		const created = TestBed.createComponent(host);
		fixture = created;
		await settle(created);
		return created;
	}

	describe('by defaultOpen', () => {
		it('closes when the pointer leaves the trigger [pc-12]', async () => {
			await create(DefaultOpenHost);
			expect(isOpen('content')).toBe(true);
			pointer('pointerleave', get('trigger'), get('after'));
			moveOver(document);
			await settle(fixture, 80);
			expect(find('content')).toBeNull();
		});

		it('stays open when the pointer enters and leaves the card [pc-13]', async () => {
			await create(DefaultOpenHost);
			pointer('pointerenter', get('content'));
			pointer('pointerleave', get('content'), get('after'));
			moveOver(document);
			await settle(fixture, 80);
			expect(isOpen('content')).toBe(true);
		});

		it('stays open when the pointer leaves the trigger for the card and then leaves the card', async () => {
			await create(DefaultOpenHost);
			pointer('pointerenter', get('trigger'));
			pointer('pointerleave', get('trigger'), get('content'));
			pointer('pointerenter', get('content'));
			pointer('pointerleave', get('content'), get('after'));
			moveOver(document);
			await settle(fixture, 80);
			expect(isOpen('content')).toBe(true);
		});

		it('marks its only trigger and names it in an Escape close [pc-24]', async () => {
			const { componentInstance } = await create(DefaultOpenHost);
			expect(get('trigger').hasAttribute('data-popup-open')).toBe(true);
			await userEvent.keyboard('{Escape}');
			await settle(fixture);
			expect(find('content')).toBeNull();
			expect(componentInstance.changes.map(({ open, reason, trigger }) => ({ open, reason, trigger }))).toEqual([
				{ open: false, reason: 'escape-key', trigger: 'only' },
			]);
		});

		it('throws when [open] is set as well, false or true [pc-65, pc-66]', async () => {
			for (const open of [false, true]) {
				const created = TestBed.createComponent(BothHost);
				fixture = created;
				created.componentInstance.open = open;
				expect(() => {
					created.detectChanges();
				}).toThrow('use either [open] (controlled) or defaultOpen (uncontrolled), not both');
			}
		});
	});

	describe('by its parent', () => {
		it('asks the parent on hover and on leave, and changes nothing itself [pc-8]', async () => {
			const { componentInstance } = await create(ControlledHost);
			pointer('pointerenter', get('trigger'));
			await settle(fixture, 20);
			expect(componentInstance.requests).toEqual([true]);
			expect(find('content')).toBeNull();
			componentInstance.open.set(true);
			await settle(fixture);
			expect(isOpen('content')).toBe(true);
			pointer('pointerleave', get('trigger'), get('after'));
			moveOver(document);
			await settle(fixture, 80);
			expect(componentInstance.requests).toEqual([true, false]);
			expect(isOpen('content')).toBe(true);
			componentInstance.open.set(false);
			await settle(fixture);
			expect(find('content')).toBeNull();
		});

		it('stays open, and asks nothing, when the pointer enters and leaves a card the parent opened [pc-9]', async () => {
			const { componentInstance } = await create(ControlledHost);
			componentInstance.open.set(true);
			await settle(fixture);
			pointer('pointerenter', get('content'));
			pointer('pointerleave', get('content'), get('after'));
			moveOver(document);
			await settle(fixture, 80);
			expect(isOpen('content')).toBe(true);
			expect(componentInstance.requests).toEqual([]);
		});

		it('marks the trigger named by [triggerId] [pc-93]', async () => {
			const { componentInstance } = await create(ControlledTriggerHost);
			expect(get('first').hasAttribute('data-popup-open')).toBe(true);
			expect(get('second').hasAttribute('data-popup-open')).toBe(false);
			componentInstance.triggerId.set('second');
			await settle(fixture);
			expect(get('first').hasAttribute('data-popup-open')).toBe(false);
			expect(get('second').hasAttribute('data-popup-open')).toBe(true);
		});

		it('never shows an empty payload when it reopens on another trigger [pc-1]', async () => {
			const { componentInstance } = await create(ControlledTriggerHost);
			componentInstance.open.set(false);
			componentInstance.triggerId.set(null);
			await settle(fixture);
			expect(find('content')).toBeNull();
			componentInstance.payloads.length = 0;
			componentInstance.open.set(true);
			componentInstance.triggerId.set('second');
			await settle(fixture);
			expect(componentInstance.payloads).not.toContain(null);
			expect(componentInstance.payloads.at(-1)).toBe('Second');
		});

		it('stays closed when the open request is cancelled [pc-68]', async () => {
			await create(RefusingHost);
			pointer('pointerenter', get('trigger'));
			await settle(fixture, 40);
			expect(find('content')).toBeNull();
			expect(get('trigger').hasAttribute('data-popup-open')).toBe(false);
		});
	});

	describe('when its trigger is removed', () => {
		it('closes, and marks no other trigger [pc-35]', async () => {
			const { componentInstance } = await create(RemovedTriggerHost);
			expect(get('content').textContent.trim()).toBe('First');
			componentInstance.showFirst.set(false);
			await settle(fixture);
			expect(find('content')).toBeNull();
			expect(get('second').hasAttribute('data-popup-open')).toBe(false);
			expect(componentInstance.changes.map(({ open, reason }) => ({ open, reason }))).toEqual([
				{ open: false, reason: 'none' },
			]);
		});

		it('stays open with what it showed when that close is cancelled [pc-36]', async () => {
			const { componentInstance } = await create(RemovedTriggerHost);
			componentInstance.refuse.set(true);
			componentInstance.showFirst.set(false);
			await settle(fixture);
			expect(componentInstance.changes.map(({ open, reason }) => ({ open, reason }))).toEqual([
				{ open: false, reason: 'none' },
			]);
			expect(isOpen('content')).toBe(true);
			expect(get('content').textContent.trim()).toBe('First');
			expect(get('second').hasAttribute('data-popup-open')).toBe(false);
		});

		it('closes when the removed trigger sits outside the hover card, and the close names no trigger [pc-38, pc-91]', async () => {
			const { componentInstance } = await create(RemovedDetachedTriggerHost);
			expect(isOpen('content')).toBe(true);
			expect(get('first').hasAttribute('data-popup-open')).toBe(true);
			componentInstance.showFirst.set(false);
			await settle(fixture);
			expect(find('content')).toBeNull();
			expect(get('second').hasAttribute('data-popup-open')).toBe(false);
			expect(componentInstance.changes.map(({ open, reason, trigger }) => ({ open, reason, trigger }))).toEqual([
				{ open: false, reason: 'none', trigger: null },
			]);
		});
	});
});
