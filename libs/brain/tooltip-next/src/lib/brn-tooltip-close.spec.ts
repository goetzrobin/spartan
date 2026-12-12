import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { userEvent } from 'vitest/browser';
import { type BrnTooltipChangeDetails, BrnTooltip, BrnTooltipImports, createBrnTooltipHandle } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div style="margin: 150px">
			<span
				brnTooltip
				[defaultOpen]="defaultOpen()"
				[disabled]="disabled()"
				(openChangeDetails)="record($event)"
				(openChange)="opens.push($event)"
				(openChangeComplete)="completed.push($event)"
			>
				@if (shown()) {
					<button
						brnTooltipTrigger
						id="save"
						[delay]="delay()"
						[disabled]="triggerDisabled()"
						[closeDelay]="closeDelay()"
						data-testid="trigger"
					>
						Save
					</button>
				}
				<span brnTooltipContent *brnTooltipPortal data-testid="content">Save the file</span>
			</span>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly defaultOpen = signal(true);
	public readonly disabled = signal(false);
	public readonly triggerDisabled = signal(false);
	public readonly shown = signal(true);
	public readonly keep = signal(false);
	public readonly propagate = signal(false);
	public readonly closeDelay = signal(0);
	public readonly delay = signal(0);
	public readonly details: string[] = [];
	public readonly opens: boolean[] = [];
	public readonly completed: boolean[] = [];

	public record(details: BrnTooltipChangeDetails): void {
		this.details.push(`${details.open ? 'open' : 'close'} ${details.reason} ${details.trigger}`);
		if (this.keep()) details.cancel();
		if (this.propagate() && details.reason === 'escape-key') details.allowPropagation();
	}
}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px">
			@if (shown()) {
				<button brnTooltipTrigger id="one" [handle]="handle" data-testid="one">One</button>
			}
			<button brnTooltipTrigger id="two" [handle]="handle" data-testid="two">Two</button>
			<span
				brnTooltip
				[handle]="handle"
				defaultOpen
				defaultTriggerId="one"
				(openChangeDetails)="details.push($event.reason + ' ' + $event.trigger)"
			>
				<span brnTooltipContent *brnTooltipPortal data-testid="content">Text</span>
			</span>
		</div>
	`,
})
class DetachedHost {
	public readonly handle = createBrnTooltipHandle();
	public readonly shown = signal(true);
	public readonly details: string[] = [];
}

function find(id: string): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
}

function get(id: string): HTMLElement {
	const element = find(id);
	if (element === null) throw new Error(`no element with data-testid="${id}"`);
	return element;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function settle(fixture: ComponentFixture<unknown>, ms = 0): Promise<void> {
	if (ms > 0) await wait(ms);
	for (let pass = 0; pass < 3; pass++) {
		fixture.detectChanges();
		await fixture.whenStable();
		await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
	}
}

function pointer(type: string, target: Element, relatedTarget: Element | null = null): void {
	target.dispatchEvent(
		new PointerEvent(type, { pointerType: 'mouse', relatedTarget, bubbles: type === 'pointerdown' }),
	);
}

function leave(id: string): void {
	pointer('pointerleave', get(id), get('after'));
	document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
}

describe('BrnTooltip that code opened', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(() => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('marks its only trigger and closes when the pointer leaves it [tt-11]', async () => {
		await settle(fixture);
		const trigger = get('trigger');
		expect(trigger.getAttribute('aria-describedby')).toBe(get('content').id);
		expect(trigger.hasAttribute('data-popup-open')).toBe(true);

		leave('trigger');
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(trigger.hasAttribute('data-popup-open')).toBe(false);
		expect(host.details).toEqual(['close trigger-hover save']);
	});

	it('waits for the close delay of the trigger after the pointer leaves, and stays if it comes back', async () => {
		host.closeDelay.set(200);
		await settle(fixture);
		leave('trigger');
		await settle(fixture, 50);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 250);
		expect(get('content').hasAttribute('data-open')).toBe(true);

		leave('trigger');
		await settle(fixture, 250);
		expect(find('content')).toBeNull();
	});

	it('stays open while the pointer goes from the trigger to the tooltip, and closes when it leaves that', async () => {
		await settle(fixture);
		pointer('pointerleave', get('trigger'), get('content'));
		pointer('pointerenter', get('content'));
		await settle(fixture, 30);
		expect(get('content').hasAttribute('data-open')).toBe(true);

		pointer('pointerleave', get('content'), get('after'));
		await settle(fixture, 30);
		expect(find('content')).toBeNull();
	});

	it('names its only trigger when Escape closes it [tt-51]', async () => {
		await settle(fixture);
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(host.details).toEqual(['close escape-key save']);
	});

	async function escapeSeenByWindow(): Promise<{ readonly seen: readonly string[]; readonly stops: number }> {
		const stopPropagation = vi.spyOn(Event.prototype, 'stopPropagation');
		const seen: string[] = [];
		const listener = (event: KeyboardEvent) => seen.push(event.key);
		window.addEventListener('keydown', listener);
		try {
			await userEvent.keyboard('{Escape}');
			await settle(fixture, 20);
			return { seen, stops: stopPropagation.mock.calls.length };
		} finally {
			window.removeEventListener('keydown', listener);
			stopPropagation.mockRestore();
		}
	}

	it('stops the Escape that closes it from reaching listeners further up the page', async () => {
		await settle(fixture);
		const escape = await escapeSeenByWindow();
		expect(find('content')).toBeNull();
		expect(escape).toEqual({ seen: [], stops: 1 });
	});

	it('stops the Escape whose close was cancelled', async () => {
		host.keep.set(true);
		await settle(fixture);
		const escape = await escapeSeenByWindow();
		expect(find('content')).not.toBeNull();
		expect(escape).toEqual({ seen: [], stops: 1 });
	});

	it('allowPropagation() prevents stopPropagation on Escape while still closing [tt-33]', async () => {
		host.propagate.set(true);
		await settle(fixture);
		const escape = await escapeSeenByWindow();
		expect(find('content')).toBeNull();
		expect(escape).toEqual({ seen: ['Escape'], stops: 0 });
	});

	it('closes with the reason trigger-press when the trigger is pressed', async () => {
		await settle(fixture);
		pointer('pointerdown', get('trigger'));
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(host.details).toEqual(['close trigger-press save']);
	});

	it('closes with the reason trigger-focus when the trigger loses focus', async () => {
		await settle(fixture);
		get('trigger').focus();
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(host.details).toEqual([]);

		get('after').focus();
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(host.details).toEqual(['close trigger-focus save']);
	});

	it('closes with the reason disabled when its trigger becomes disabled', async () => {
		await settle(fixture);
		host.triggerDisabled.set(true);
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(host.details).toEqual(['close disabled save']);
	});

	it('closes with the reason disabled when the tooltip becomes disabled [tt-22]', async () => {
		await settle(fixture);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		host.disabled.set(true);
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(host.details).toEqual(['close disabled save']);
	});

	it('is open again after it is enabled when the close for disabled was cancelled [tt-23]', async () => {
		host.keep.set(true);
		await settle(fixture);
		host.disabled.set(true);
		await settle(fixture, 20);
		expect(host.details).toEqual(['close disabled save']);
		host.disabled.set(false);
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(host.opens).toEqual([]);
	});

	it('stays closed and reports nothing when it is disabled and open by default [tt-25]', async () => {
		host.disabled.set(true);
		await settle(fixture, 30);
		expect(find('content')).toBeNull();
		expect(get('trigger').hasAttribute('data-trigger-disabled')).toBe(true);
		expect(host.details).toEqual([]);
		expect(host.opens).toEqual([]);
		expect(host.completed).toEqual([]);
	});

	it('closes with the reason none when its active trigger is removed', async () => {
		await settle(fixture);
		host.shown.set(false);
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(host.details).toEqual(['close none save']);
	});

	it('stays open when the close for a removed trigger is cancelled, and a later close names no trigger [tt-87, tt-146]', async () => {
		host.keep.set(true);
		await settle(fixture);
		host.shown.set(false);
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(host.details).toEqual(['close none save']);

		host.keep.set(false);
		await userEvent.keyboard('{Escape}');
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(host.details).toEqual(['close none save', 'close escape-key null']);
	});

	it('stays open when focus moves between other elements', async () => {
		await settle(fixture);
		get('before').focus();
		get('after').focus();
		await settle(fixture, 30);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(host.details).toEqual([]);
	});

	it('does not throw when the page is destroyed while it is open', async () => {
		await settle(fixture);
		expect(() => fixture.destroy()).not.toThrow();
		expect(find('content')).toBeNull();
	});
});

describe('BrnTooltip opened by hover', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		host.defaultOpen.set(false);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('reports trigger-press for a click, stays closed under the resting pointer and opens on the next enter [tt-38, tt-40]', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		get('trigger').click();
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(host.details).toEqual(['open trigger-hover save', 'close trigger-press save']);

		get('trigger').dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse' }));
		await settle(fixture, 50);
		expect(find('content')).toBeNull();

		leave('trigger');
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-open')).toBe(true);
	});

	it('records a press as a dismissal, not as the end of the hover', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		const tooltip = fixture.debugElement.query(By.directive(BrnTooltip)).injector.get(BrnTooltip);
		pointer('pointerdown', get('trigger'));
		expect(tooltip.api.state()).toMatchObject({ kind: 'closing', reason: 'trigger-press', cause: 'dismissed' });
		await settle(fixture, 20);
		expect(host.details).toEqual(['open trigger-hover save', 'close trigger-press save']);
	});

	it('waits for its delay when the trigger is hovered again during the exit after a press, without a group', async () => {
		const style = document.createElement('style');
		style.textContent = `
			[data-testid='content'] { transition: opacity 2000ms !important; }
			[data-testid='content'][data-ending-style] { opacity: 0; }
		`;
		document.head.append(style);
		host.delay.set(150);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 200);
		expect(get('content').hasAttribute('data-open')).toBe(true);

		pointer('pointerdown', get('trigger'));
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-ending-style')).toBe(true);
		leave('trigger');
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 60);
		expect(get('content').hasAttribute('data-open')).toBe(false);

		await settle(fixture, 150);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		expect(host.details).toEqual(['open trigger-hover save', 'close trigger-press save', 'open trigger-hover save']);
		style.remove();
	});

	it('closes at once on a press during the close delay', async () => {
		host.closeDelay.set(5000);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		leave('trigger');
		await settle(fixture, 20);
		expect(get('content').hasAttribute('data-open')).toBe(true);
		pointer('pointerdown', get('trigger'));
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
	});

	it('closes with the reason disabled when its trigger becomes disabled', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		host.triggerDisabled.set(true);
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(host.details).toEqual(['open trigger-hover save', 'close disabled save']);
	});

	it('opens nothing when the hovered trigger is removed during the delay [tt-3]', async () => {
		host.delay.set(100);
		await settle(fixture);
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		host.shown.set(false);
		await settle(fixture, 200);
		expect(find('content')).toBeNull();
		expect(host.details).toEqual([]);
	});

	it('closes with the reason none when its trigger is removed', async () => {
		pointer('pointerenter', get('trigger'));
		await settle(fixture, 20);
		host.shown.set(false);
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(host.details).toEqual(['open trigger-hover save', 'close none save']);
	});
});

describe('BrnTooltip with triggers outside it', () => {
	it('closes when the active trigger is removed and marks no other trigger [tt-86, tt-89]', async () => {
		const fixture = TestBed.createComponent(DetachedHost);
		await settle(fixture);
		expect(get('one').hasAttribute('data-popup-open')).toBe(true);
		fixture.componentInstance.shown.set(false);
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(get('two').hasAttribute('data-popup-open')).toBe(false);
		expect(fixture.componentInstance.details).toEqual(['none one']);
		fixture.destroy();
	});
});
