import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { BrnHoverCardImports, createBrnHoverCardHandle } from '../index';
import { find, get, isOpen, moveOver, pointer, settle } from './brn-hover-card-test-helpers';

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnHoverCard
			style="display: block; position: fixed; top: 150px"
			[style.left.px]="left()"
			[side]="side()"
			[align]="align()"
			[alignOffset]="alignOffset()"
			[collisionPadding]="12"
		>
			<a brnHoverCardTrigger href="#a" [delay]="0" [closeDelay]="0" data-testid="trigger">Link</a>
			<div
				brnHoverCardContent
				*brnHoverCardPortal
				style="width: 200px; background: silver"
				[style.height.px]="height()"
				data-testid="content"
			>
				<a href="#inside" data-testid="inside">Profile</a>
				<div brnHoverCardArrow style="width: 10px; height: 10px" data-testid="arrow"></div>
			</div>
		</div>
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class Host {
	public readonly left = signal(250);
	public readonly side = signal<'top' | 'bottom'>('bottom');
	public readonly align = signal<'start' | 'center'>('center');
	public readonly alignOffset = signal(0);
	public readonly height = signal(60);
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (wrapped()) {
			<p>
				<a brnHoverCardTrigger href="#a" id="one" [handle]="handle" [delay]="0" [closeDelay]="0" data-testid="one">
					One
				</a>
			</p>
		} @else {
			<a brnHoverCardTrigger href="#a" id="one" [handle]="handle" [delay]="0" [closeDelay]="0" data-testid="one">One</a>
		}
		@if (card()) {
			<div brnHoverCard [handle]="handle" [keepMounted]="keep()">
				<div
					brnHoverCardContent
					*brnHoverCardPortal="let card; handle: handle"
					style="width: 100px"
					data-testid="content"
				>
					Content
				</div>
			</div>
		}
		@if (late()) {
			<a
				brnHoverCardTrigger
				href="#b"
				id="two"
				[handle]="handle"
				[delay]="0"
				[closeDelay]="0"
				style="position: fixed; left: 200px; top: 200px"
				data-testid="two"
			>
				Two
			</a>
		}
		<button data-testid="after" style="position: fixed; right: 0; bottom: 0">After</button>
	`,
})
class DetachedHost {
	public readonly handle = createBrnHoverCardHandle();
	public readonly wrapped = signal(false);
	public readonly card = signal(true);
	public readonly late = signal(false);
	public readonly keep = signal(false);
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<a brnHoverCardTrigger href="#a">Lost</a>
	`,
})
class LoneTriggerHost {}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCardContent>Lost</div>
	`,
})
class LoneContentHost {}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard>
			<a brnHoverCardTrigger href="#a">Card</a>
			<div brnHoverCardContent>Outside the portal</div>
		</div>
	`,
})
class ContentWithoutPortalHost {}

describe('BrnHoverCard parts', () => {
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

	async function hover(id: string): Promise<void> {
		pointer('pointerenter', get(id));
		await settle(fixture, 20);
	}

	async function leave(id: string): Promise<void> {
		pointer('pointerleave', get(id), get('after'));
		moveOver(document);
		await settle(fixture, 20);
	}

	it('a trigger with no hover card around it and no handle throws [pc-43]', () => {
		fixture = TestBed.createComponent(LoneTriggerHost);
		expect(() => {
			fixture.detectChanges();
		}).toThrow('brnHoverCardTrigger must be placed inside an element with brnHoverCard, or given a handle.');
	});

	it('content with no hover card around it throws [pc-45]', () => {
		expect(() => TestBed.createComponent(LoneContentHost)).toThrow(
			'brnHoverCardContent must be placed inside an element with brnHoverCard.',
		);
		fixture = TestBed.createComponent(Host);
	});

	it('content outside its own portal throws [pc-132, pc-133]', () => {
		expect(() => TestBed.createComponent(ContentWithoutPortalHost)).toThrow(
			'BrnHoverCard: brnHoverCardContent must be placed inside an element with *brnHoverCardPortal.',
		);
		fixture = TestBed.createComponent(Host);
	});

	it('links the trigger to the card with no ARIA attribute, and marks it only while open [ngpc-29, ngpc-33]', async () => {
		await create(Host);
		const trigger = get('trigger');
		expect(trigger.hasAttribute('data-popup-open')).toBe(false);
		await hover('trigger');
		expect(isOpen('content')).toBe(true);
		expect(trigger.hasAttribute('data-popup-open')).toBe(true);
		for (const attribute of ['aria-describedby', 'aria-controls', 'aria-expanded', 'aria-haspopup', 'role']) {
			expect(trigger.hasAttribute(attribute), attribute).toBe(false);
		}
		await leave('trigger');
		expect(find('content')).toBeNull();
		expect(trigger.hasAttribute('data-popup-open')).toBe(false);
	});

	it('keeps the card itself out of the tab order and leaves what is inside it alone [ngpc-30, ngpc-31]', async () => {
		await create(Host);
		await hover('trigger');
		expect(get('content').getAttribute('tabindex')).toBe('-1');
		expect(get('inside').hasAttribute('tabindex')).toBe(false);
		expect(get('inside').tabIndex).toBe(0);
	});

	it('tells the arrow the side the card ended on and centres it on the trigger [ngpc-34, ngpc-35]', async () => {
		const { componentInstance } = await create(Host);
		for (const side of ['bottom', 'top'] as const) {
			componentInstance.side.set(side);
			await settle(fixture);
			await hover('trigger');
			const arrow = get('arrow');
			const box = arrow.getBoundingClientRect();
			const trigger = get('trigger').getBoundingClientRect();
			expect(arrow.dataset['side']).toBe(side);
			expect(get('content').dataset['side']).toBe(side);
			expect(arrow.getAttribute('aria-hidden')).toBe('true');
			expect(Math.abs(box.left + box.width / 2 - (trigger.left + trigger.width / 2))).toBeLessThan(1);
			await leave('trigger');
		}
	});

	it('moves along the trigger by alignOffset [pc-115]', async () => {
		const { componentInstance } = await create(Host);
		componentInstance.align.set('start');
		componentInstance.left.set(50);
		componentInstance.alignOffset.set(14);
		await settle(fixture);
		await hover('trigger');
		const card = get('content').getBoundingClientRect();
		const trigger = get('trigger').getBoundingClientRect();
		expect(Math.round(card.left - trigger.left)).toBe(14);
	});

	it('rests at collisionPadding from the edge it would cross [pc-118]', async () => {
		const { componentInstance } = await create(Host);
		componentInstance.left.set(20);
		await settle(fixture);
		await hover('trigger');
		expect(Math.round(get('content').getBoundingClientRect().left)).toBe(12);
	});

	it('stays above or below a trigger when it fits on neither side, and does not go beside it [pc-120]', async () => {
		const { componentInstance } = await create(Host);
		componentInstance.height.set(window.innerHeight - 40);
		await settle(fixture);
		await hover('trigger');
		expect(['top', 'bottom']).toContain(get('content').dataset['side']);
	});

	it('lines a kept-mounted card up with the trigger it reopens from [pc-37]', async () => {
		const { componentInstance } = await create(DetachedHost);
		componentInstance.keep.set(true);
		componentInstance.late.set(true);
		await settle(fixture);
		await hover('one');
		const centre = (id: string) => {
			const box = get(id).getBoundingClientRect();
			return Math.round(box.left + box.width / 2);
		};
		const first = centre('content');
		await leave('one');
		expect(get('content').parentElement?.hidden).toBe(true);
		await hover('two');
		expect(isOpen('content')).toBe(true);
		expect(Math.abs(centre('content') - centre('two'))).toBeLessThanOrEqual(1);
		expect(centre('content')).not.toBe(first);
	});

	it('forgets a hover made before a hover card used the handle, and opens on the next one [pc-101]', async () => {
		const created = TestBed.createComponent(DetachedHost);
		fixture = created;
		created.componentInstance.card.set(false);
		await settle(created);
		pointer('pointerenter', get('one'));
		created.componentInstance.card.set(true);
		await settle(created, 40);
		expect(find('content')).toBeNull();
		pointer('pointerleave', get('one'), get('after'));
		await hover('one');
		expect(isOpen('content')).toBe(true);
	});

	it('opens from a trigger created after its hover card [pc-102]', async () => {
		const { componentInstance } = await create(DetachedHost);
		componentInstance.late.set(true);
		await settle(fixture);
		await hover('two');
		expect(isOpen('content')).toBe(true);
		expect(get('two').hasAttribute('data-popup-open')).toBe(true);
	});

	it('keeps a trigger working when an element is put around it and taken away again [pc-103]', async () => {
		const { componentInstance } = await create(DetachedHost);
		for (const wrapped of [true, false, true]) {
			componentInstance.wrapped.set(wrapped);
			await settle(fixture);
			await hover('one');
			expect(isOpen('content')).toBe(true);
			await leave('one');
			expect(find('content')).toBeNull();
		}
	});
});
