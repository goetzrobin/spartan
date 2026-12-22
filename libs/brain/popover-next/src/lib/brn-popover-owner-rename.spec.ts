import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	ElementRef,
	type OnChanges,
	type OnDestroy,
	type OnInit,
	type SimpleChanges,
	inject,
	input,
	signal,
	untracked,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrnPopover, BrnPopoverImports } from '../index';
import { brnChangeDetectionModes } from './brn-popover-test-modes';
import { BrnPopoverTriggerCell } from './brn-popover-trigger-cell';
import { toBrnTriggerId } from './model/brn-popover-model';

const SWAPPED: ReadonlyMap<string, string> = new Map([
	['one', 'two'],
	['two', 'one'],
]);

@Directive({ selector: '[brnTestNames]' })
class TestNames implements OnChanges {
	public readonly brnTestNames = input.required<string>();
	public readonly swapped = input(false);
	private readonly _popover = inject(BrnPopover);

	/** The new id of an id that this owner gave: the new names, and `one` and `two` swapped or not. */
	private _renameAll(changes: SimpleChanges<TestNames>): void {
		const names = changes.brnTestNames?.previousValue ?? this.brnTestNames();
		const swaps = changes.swapped !== undefined;
		this._popover.owner().ownerRenamed((id) => {
			if (!id.startsWith(`${names}-`)) return id;
			const own = id.slice(names.length + 1);
			return toBrnTriggerId(`${this.brnTestNames()}-${swaps ? (SWAPPED.get(own) ?? own) : own}`);
		});
	}

	ngOnChanges(changes: SimpleChanges<TestNames>): void {
		if (changes.brnTestNames?.firstChange === false || changes.swapped?.firstChange === false) this._renameAll(changes);
	}
}

@Directive({
	selector: '[brnTestTrigger]',
	host: { '[id]': '_cell.id()', '[attr.aria-expanded]': 'expanded()', '(click)': 'press($event)' },
})
class TestTrigger implements OnChanges, OnInit, OnDestroy {
	public readonly brnTestTrigger = input.required<string>();
	private readonly _names = inject(TestNames);
	private readonly _popover = inject(BrnPopover);
	protected readonly _cell = new BrnPopoverTriggerCell({
		element: inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
		disabled: () => false,
		payload: () => undefined,
		closeDelay: () => 0,
		press: () => 'toggles',
		ownerRenamed: () => this._cell.rename(this._name(), 'owner'),
	});

	ngOnChanges(changes: SimpleChanges<TestTrigger>): void {
		if (changes.brnTestTrigger?.firstChange === false) this._cell.rename(this._name(), 'trigger');
	}

	ngOnInit(): void {
		this._cell.register(this._popover.owner(), this._name());
	}

	ngOnDestroy(): void {
		this._cell.unregister();
	}

	protected expanded(): boolean {
		return this._popover.isOpen() && this._popover.owner().triggerId() === this._cell.id();
	}

	protected press(event: MouseEvent): void {
		const trigger = this._cell.id();
		if (trigger === null) return;
		this._popover.send(
			{ type: 'trigger-press', trigger, input: 'mouse', action: 'activate', release: 'consumed' },
			event,
		);
	}

	private _name() {
		const own = untracked(this.brnTestTrigger);
		const name = untracked(this._names.swapped) ? (SWAPPED.get(own) ?? own) : own;
		return toBrnTriggerId(`${untracked(this._names.brnTestNames)}-${name}`);
	}
}

@Component({
	selector: 'brn-test-inner',
	imports: [TestTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<button brnTestTrigger="inner" data-testid="inner">Inner</button>
		}
	`,
})
class InnerTrigger {
	public readonly shown = input(true);
}

@Component({
	imports: [BrnPopoverImports, TestNames, TestTrigger, InnerTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnPopover
			[brnTestNames]="names()"
			[swapped]="swapped()"
			[triggerRenamed]="mode()"
			[triggerRemoved]="removed()"
			[triggerId]="wanted()"
		>
			@if (first()) {
				<button [brnTestTrigger]="one()" data-testid="one">One</button>
			}
			@if (second()) {
				<button brnTestTrigger="two" data-testid="two">Two</button>
			}
			@if (replaced()) {
				<button brnTestTrigger="one" data-testid="replacement">One</button>
			}
			<brn-test-inner [shown]="!takenOver()" />
			@if (takenOver()) {
				<button brnTestTrigger="inner" data-testid="successor">Inner</button>
			}
			@if (extra()) {
				<button brnTestTrigger="three">Three</button>
			}
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup">Popup</div>
		</div>
	`,
})
class NamedHost {
	public readonly names = signal('first');
	public readonly one = signal('one');
	public readonly mode = signal<'follow' | 'close'>('follow');
	public readonly extra = signal(true);
	public readonly first = signal(true);
	public readonly swapped = signal(false);
	public readonly replaced = signal(false);
	public readonly second = signal(true);
	public readonly takenOver = signal(false);
	public readonly wanted = signal<string | undefined>(undefined);
	public readonly removed = signal<'keep' | 'close'>('keep');
}

const get = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`);

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function popover(fixture: ComponentFixture<unknown>): BrnPopover {
	return fixture.debugElement.query(By.directive(BrnPopover)).injector.get(BrnPopover);
}

function owner(fixture: ComponentFixture<unknown>): string | null {
	return popover(fixture).owner().triggerId();
}

describe.each(brnChangeDetectionModes)('BrnPopover whose owner renames its triggers (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	async function open(trigger: string, mode: 'follow' | 'close' = 'follow'): Promise<ComponentFixture<NamedHost>> {
		const fixture = TestBed.createComponent(NamedHost);
		fixture.componentInstance.mode.set(mode);
		await settle(fixture);
		get(trigger)?.click();
		await settle(fixture);
		expect(get('popup')).not.toBeNull();
		expect(get(trigger)?.getAttribute('aria-expanded')).toBe('true');
		return fixture;
	}

	it.each(['one', 'two'])('stays with trigger %s when all of them get a new id in one pass', async (trigger) => {
		const fixture = await open(trigger);
		fixture.componentInstance.names.set('second');
		await settle(fixture);

		expect([get('one')?.id, get('two')?.id]).toEqual(['second-one', 'second-two']);
		expect(get(trigger)?.getAttribute('aria-expanded')).toBe('true');
		expect(get('popup')?.parentElement?.hasAttribute('data-anchor-hidden')).toBe(false);

		get(trigger)?.click();
		await settle(fixture);
		expect(get('popup')).toBeNull();
	});

	it('stays with its trigger when another one is removed in the same pass', async () => {
		const fixture = await open('one');
		fixture.componentInstance.names.set('second');
		fixture.componentInstance.extra.set(false);
		await settle(fixture);

		expect(get('one')?.getAttribute('aria-expanded')).toBe('true');
		get('one')?.click();
		await settle(fixture);
		expect(get('popup')).toBeNull();
	});

	it('stays with its element when the owner swaps the ids of two triggers', async () => {
		const fixture = await open('one');
		fixture.componentInstance.swapped.set(true);
		await settle(fixture);

		expect([get('one')?.id, get('two')?.id]).toEqual(['first-two', 'first-one']);
		expect([get('one'), get('two')].map((trigger) => trigger?.getAttribute('aria-expanded'))).toEqual([
			'true',
			'false',
		]);
		get('one')?.click();
		await settle(fixture);
		expect(get('popup')).toBeNull();
	});

	describe.each([
		['with a rename in the same pass', 'second'],
		['without a rename', 'first'],
	])('%s', (_name, names) => {
		it('lets go of a trigger that is removed', async () => {
			const fixture = await open('one');
			fixture.componentInstance.names.set(names);
			fixture.componentInstance.first.set(false);
			await settle(fixture);

			expect(get('popup')).not.toBeNull();
			expect(owner(fixture)).toBeNull();
		});

		it('lets go of a trigger that is removed before another takes its place', async () => {
			const fixture = await open('one');
			fixture.componentInstance.names.set(names);
			fixture.componentInstance.first.set(false);
			fixture.componentInstance.replaced.set(true);
			await settle(fixture);

			expect(get('popup')).not.toBeNull();
			expect(owner(fixture)).toBeNull();
			expect(get('replacement')?.id).toBe(`${names}-one`);
			expect(get('replacement')?.getAttribute('aria-expanded')).toBe('false');
			expect(get('popup')?.parentElement?.hasAttribute('data-anchor-hidden')).toBe(false);
		});

		it('moves to a trigger that takes the place of its own before that one is removed', async () => {
			const fixture = await open('inner');
			fixture.componentInstance.names.set(names);
			fixture.componentInstance.takenOver.set(true);
			await settle(fixture);

			expect(get('inner')).toBeNull();
			expect(owner(fixture)).toBe(`${names}-inner`);
			expect(get('successor')?.getAttribute('aria-expanded')).toBe('true');
		});

		it('closes with its trigger when triggerRemoved is close', async () => {
			const fixture = await open('one');
			fixture.componentInstance.removed.set('close');
			await settle(fixture);
			fixture.componentInstance.names.set(names);
			fixture.componentInstance.first.set(false);
			await settle(fixture);

			expect(get('popup')).toBeNull();
		});
	});

	it('lets go of a trigger that waited for its new id and is removed', async () => {
		const fixture = await open('one');
		fixture.componentInstance.wanted.set('second-one');
		await settle(fixture);
		fixture.componentInstance.names.set('second');
		fixture.componentInstance.first.set(false);
		await settle(fixture);

		expect(owner(fixture)).toBeNull();
	});

	it('does not land on the trigger that got the old id when its own is removed', async () => {
		const fixture = await open('one');
		fixture.componentInstance.swapped.set(true);
		fixture.componentInstance.first.set(false);
		await settle(fixture);

		expect(get('two')?.id).toBe('first-one');
		expect(owner(fixture)).toBeNull();
		expect(get('popup')?.parentElement?.hasAttribute('data-anchor-hidden')).toBe(true);
	});

	it('closes when its trigger is renamed and removed, and triggerRenamed is close', async () => {
		const fixture = await open('one', 'close');
		fixture.componentInstance.names.set('second');
		fixture.componentInstance.first.set(false);
		await settle(fixture);

		expect(get('popup')).toBeNull();
	});

	it('stays with its element when the trigger it swapped ids with is removed', async () => {
		const fixture = await open('one');
		fixture.componentInstance.swapped.set(true);
		fixture.componentInstance.second.set(false);
		await settle(fixture);

		expect(get('one')?.id).toBe('first-two');
		expect(get('one')?.getAttribute('aria-expanded')).toBe('true');
	});

	it('stays with a trigger that changes its own name in the same pass', async () => {
		const fixture = await open('one');
		fixture.componentInstance.names.set('second');
		fixture.componentInstance.one.set('uno');
		await settle(fixture);

		expect([get('one')?.id, get('two')?.id]).toEqual(['second-uno', 'second-two']);
		expect(get('one')?.getAttribute('aria-expanded')).toBe('true');
		get('one')?.click();
		await settle(fixture);
		expect(get('popup')).toBeNull();
	});

	it('keeps the popup at the trigger that took the place of the removed one', async () => {
		const fixture = await open('one');
		fixture.componentInstance.first.set(false);
		fixture.componentInstance.replaced.set(true);
		await settle(fixture);
		fixture.componentInstance.names.set('second');
		await settle(fixture);

		expect(get('replacement')?.id).toBe('second-one');
		expect(owner(fixture)).toBeNull();
		expect(get('popup')?.parentElement?.hasAttribute('data-anchor-hidden')).toBe(false);
	});

	it('keeps a popup without a trigger at the first one when only that one is renamed', async () => {
		const fixture = TestBed.createComponent(NamedHost);
		await settle(fixture);
		fixture.debugElement.query(By.directive(BrnPopover)).injector.get(BrnPopover).owner().open(null);
		await settle(fixture);
		const before = get('popup')?.getBoundingClientRect().toJSON();
		expect(before).toBeDefined();

		fixture.componentInstance.one.set('uno');
		await settle(fixture);
		expect(get('one')?.id).toBe('first-uno');
		expect(get('popup')?.getBoundingClientRect().toJSON()).toEqual(before);
	});

	it('stays with a trigger that took the name of another one and then gets its own', async () => {
		const fixture = TestBed.createComponent(NamedHost);
		await settle(fixture);
		fixture.componentInstance.one.set('two');
		await settle(fixture);
		get('one')?.click();
		await settle(fixture);
		expect(owner(fixture)).toBe('first-two');
		fixture.componentInstance.one.set('uno');
		await settle(fixture);

		expect(owner(fixture)).toBe('first-uno');
		expect(get('one')?.getAttribute('aria-expanded')).toBe('true');
		expect(get('two')?.getAttribute('aria-expanded')).toBe('false');
	});

	describe('two triggers of one id: the one that took it last evicts the other, as in Base UI (popupTriggerMap.ts:59)', () => {
		async function openWithEvicted(): Promise<ComponentFixture<NamedHost>> {
			const fixture = TestBed.createComponent(NamedHost);
			await settle(fixture);
			fixture.componentInstance.one.set('two');
			await settle(fixture);
			get('one')?.click();
			await settle(fixture);
			expect(get('popup')).not.toBeNull();
			return fixture;
		}

		it('a press on the evicted trigger is an outside press and closes (useDismiss.ts:410)', async () => {
			const fixture = await openWithEvicted();
			get('two')?.parentElement?.addEventListener('click', (event) => event.stopPropagation(), { capture: true });
			get('two')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' }));
			get('two')?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
			await settle(fixture);

			expect(get('popup')).toBeNull();
		});

		it('only the holder is among the trigger elements', async () => {
			const fixture = TestBed.createComponent(NamedHost);
			await settle(fixture);
			fixture.componentInstance.second.set(false);
			await settle(fixture);
			fixture.componentInstance.second.set(true);
			fixture.componentInstance.one.set('two');
			await settle(fixture);
			fixture.componentInstance.one.set('three');
			await settle(fixture);

			const elements = popover(fixture).parts.triggerElements();
			expect(elements).toContain(get('one'));
			expect(elements.filter((element) => element.id === 'first-three')).toEqual([get('one')]);
		});
	});

	it('keeps a popup without a trigger at the place of the first one when another takes that place', async () => {
		const fixture = TestBed.createComponent(NamedHost);
		fixture.componentInstance.first.set(false);
		fixture.componentInstance.second.set(false);
		await settle(fixture);
		fixture.componentInstance.extra.set(false);
		await settle(fixture);
		fixture.componentInstance.extra.set(true);
		await settle(fixture);
		fixture.debugElement.query(By.directive(BrnPopover)).injector.get(BrnPopover).owner().open(null);
		await settle(fixture);
		fixture.componentInstance.takenOver.set(true);
		await settle(fixture);

		const [first] = fixture.debugElement
			.query(By.directive(BrnPopover))
			.injector.get(BrnPopover)
			.owner()
			.triggers()
			.keys();
		expect(first).toBe('first-inner');
	});

	it('stays with the trigger that holds the name when an evicted one is renamed too, and then removed', async () => {
		const fixture = TestBed.createComponent(NamedHost);
		await settle(fixture);
		fixture.componentInstance.replaced.set(true);
		await settle(fixture);
		get('replacement')?.click();
		await settle(fixture);
		fixture.componentInstance.names.set('second');
		await settle(fixture);
		fixture.componentInstance.first.set(false);
		await settle(fixture);

		expect(owner(fixture)).toBe('second-one');
		expect(popover(fixture).parts.triggerElement(toBrnTriggerId('second-one'))).toBe(get('replacement'));
	});

	it('lets go of a trigger that takes the name of another one and is removed', async () => {
		const fixture = await open('one');
		fixture.componentInstance.one.set('two');
		fixture.detectChanges();
		fixture.componentInstance.first.set(false);
		fixture.detectChanges();
		await settle(fixture);

		expect(owner(fixture)).toBeNull();
		expect(get('two')?.getAttribute('aria-expanded')).toBe('false');
	});

	it('stays with a trigger that got its own name just before the owner gave the old one to another', async () => {
		const fixture = await open('one');
		fixture.componentInstance.one.set('uno');
		fixture.detectChanges();
		fixture.componentInstance.swapped.set(true);
		fixture.detectChanges();
		await settle(fixture);

		expect([get('one')?.id, get('two')?.id]).toEqual(['first-uno', 'first-one']);
		expect(owner(fixture)).toBe('first-uno');
	});

	it('stays with a trigger that changed its own name just before', async () => {
		const fixture = await open('one');
		fixture.componentInstance.one.set('uno');
		fixture.detectChanges();
		fixture.componentInstance.names.set('second');
		fixture.detectChanges();
		await settle(fixture);

		expect(get('one')?.id).toBe('second-uno');
		expect(owner(fixture)).toBe('second-uno');
	});

	it('stays open with triggerRenamed close when the id of its own trigger is not among the new ones', async () => {
		const fixture = await open('inner', 'close');
		fixture.componentInstance.swapped.set(true);
		await settle(fixture);

		expect(get('one')?.id).toBe('first-two');
		expect(owner(fixture)).toBe('first-inner');
	});

	it('closes when triggerRenamed is close', async () => {
		const fixture = await open('one', 'close');
		fixture.componentInstance.names.set('second');
		await settle(fixture);

		expect(get('popup')).toBeNull();
	});
});
