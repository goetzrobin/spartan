import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnTooltip, BrnTooltipImports, createBrnTooltipHandle, provideBrnTooltipConfig } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div style="margin: 150px; display: flex; gap: 32px">
			<span
				brnTooltip
				#tip="brnTooltip"
				(openChangeDetails)="details.push(($event.open ? 'open ' : 'close ') + $event.reason + ' ' + $event.trigger)"
			>
				<button brnTooltipTrigger id="a" delay="0" payload="Alpha" data-testid="a">A</button>
				<button brnTooltipTrigger id="b" delay="0" payload="Beta" [disabled]="bDisabled()" data-testid="b">B</button>
				<button brnTooltipTrigger id="c" delay="0" payload="Gamma" data-testid="c">C</button>
				<span brnTooltipContent *brnTooltipPortal data-testid="content">{{ tip.payload() }}</span>
			</span>
		</div>
		<button data-testid="after">After</button>
	`,
})
class InsideHost {
	public readonly tooltip = viewChild.required<BrnTooltip>('tip');
	public readonly bDisabled = signal(false);
	public readonly details: string[] = [];
}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="before">Before</button>
		<div style="margin: 150px; display: flex; gap: 32px">
			<button brnTooltipTrigger id="a" [handle]="handle" delay="0" payload="Alpha" data-testid="a">A</button>
			@if (wrapped()) {
				<span>
					<button brnTooltipTrigger id="b" [handle]="handle" delay="0" payload="Beta" data-testid="b">B</button>
				</span>
			} @else {
				<button brnTooltipTrigger id="b" [handle]="handle" delay="0" payload="Beta" data-testid="b">B</button>
			}
			<button brnTooltipTrigger id="c" [handle]="handle" delay="0" payload="Gamma" data-testid="c">C</button>
		</div>
		@if (tooltip()) {
			<span brnTooltip [handle]="handle">
				<span brnTooltipContent *brnTooltipPortal="let tip; handle: handle" data-testid="content">
					{{ tip.payload }}
				</span>
			</span>
		}
		@if (late()) {
			<button brnTooltipTrigger id="late" [handle]="handle" delay="0" payload="Late" data-testid="late">Late</button>
		}
		<button data-testid="after">After</button>
	`,
})
class OutsideHost {
	public readonly handle = createBrnTooltipHandle<string>();
	public readonly tooltip = signal(true);
	public readonly late = signal(false);
	public readonly wrapped = signal(false);
}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px; display: flex; gap: 32px">
			<button brnTooltipTrigger type="button" [handle]="handle" delay="0" payload="1" data-testid="a">Trigger 1</button>
			<button
				brnTooltipTrigger
				type="button"
				[attr.disabled]="''"
				[handle]="handle"
				delay="0"
				payload="2"
				data-testid="b"
			>
				Trigger 2
			</button>
		</div>
		<span brnTooltip [handle]="handle">
			<span brnTooltipContent *brnTooltipPortal="let tip; handle: handle" data-testid="content">{{ tip.payload }}</span>
		</span>
	`,
})
class NativeDisabledHost {
	public readonly handle = createBrnTooltipHandle<string>();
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
	target.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', relatedTarget }));
}

async function enter(fixture: ComponentFixture<unknown>, id: string): Promise<void> {
	pointer('pointerenter', get(id));
	await settle(fixture, 20);
}

async function leave(fixture: ComponentFixture<unknown>, id: string, to = 'after'): Promise<void> {
	pointer('pointerleave', get(id), get(to));
	document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
	await settle(fixture, 20);
}

function marked(): string[] {
	return ['a', 'b', 'c'].filter(
		(id) => get(id).hasAttribute('data-popup-open') && get(id).getAttribute('aria-describedby') === get('content').id,
	);
}

function watch(id: string): () => number {
	let changes = 0;
	const observer = new MutationObserver((records) => {
		changes += records.length;
	});
	observer.observe(get(id), { attributes: true });
	return () => {
		changes += observer.takeRecords().length;
		observer.disconnect();
		return changes;
	};
}

describe('BrnTooltip with several triggers inside it', () => {
	let fixture: ComponentFixture<InsideHost>;

	beforeEach(async () => {
		fixture = TestBed.createComponent(InsideHost);
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('reports no trigger in the change details when code opens and closes it', async () => {
		const host = fixture.componentInstance;
		host.tooltip().api.open();
		await settle(fixture, 20);
		host.tooltip().api.close();
		await settle(fixture, 20);
		expect(host.details).toEqual(['open imperative-action null', 'close imperative-action null']);
	});

	it('reports no trigger when code closes a tooltip a trigger opened, as Base UI does', async () => {
		const host = fixture.componentInstance;
		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		host.tooltip().api.close();
		await settle(fixture, 20);
		expect(host.details).toEqual(['open trigger-focus a', 'close imperative-action null']);
	});

	it('opens for the hovered trigger, marks only that one and shows its payload [tt-143, ngtt-3]', async () => {
		expect(get('a').hasAttribute('data-popup-open')).toBe(false);
		await enter(fixture, 'a');
		expect(marked()).toEqual(['a']);
		expect(get('content').textContent.trim()).toBe('Alpha');

		await leave(fixture, 'a');
		expect(find('content')).toBeNull();
		await enter(fixture, 'c');
		expect(marked()).toEqual(['c']);
		expect(get('content').textContent.trim()).toBe('Gamma');
	});

	it('moves to the next trigger with its payload when keyboard focus moves there, in the same element [tt-85, tt-147]', async () => {
		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(marked()).toEqual(['a']);
		const content = get('content');

		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(get('content')).toBe(content);
		expect(marked()).toEqual(['b']);
		expect(content.textContent.trim()).toBe('Beta');
		expect(fixture.componentInstance.details).toEqual(['open trigger-focus a', 'open trigger-focus b']);

		await userEvent.keyboard('{Tab}');
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
	});

	it('closes when focus moves to a disabled trigger [tt-88]', async () => {
		fixture.componentInstance.bDisabled.set(true);
		get('before').focus();
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(marked()).toEqual(['a']);

		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(document.activeElement).toBe(get('b'));
		expect(find('content')).toBeNull();
		expect(get('b').hasAttribute('data-popup-open')).toBe(false);
	});

	it('closes when the pointer moves to a disabled trigger [tt-90]', async () => {
		fixture.componentInstance.bDisabled.set(true);
		await enter(fixture, 'a');
		pointer('pointerleave', get('a'), get('b'));
		pointer('pointerenter', get('b'));
		const box = get('b').getBoundingClientRect();
		document.dispatchEvent(
			new PointerEvent('pointermove', { clientX: box.left + 2, clientY: box.bottom + 40, bubbles: true }),
		);
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(get('b').hasAttribute('data-popup-open')).toBe(false);
	});

	it('leaves a third trigger untouched while hover moves the tooltip between the other two [tt-83]', async () => {
		const changes = watch('c');
		await enter(fixture, 'a');
		pointer('pointerleave', get('a'), get('b'));
		await enter(fixture, 'b');
		expect(marked()).toEqual(['b']);
		await leave(fixture, 'b');
		expect(find('content')).toBeNull();
		expect(changes()).toBe(0);
	});

	it('leaves a third trigger untouched while focus opens and closes it twice [tt-82]', async () => {
		const changes = watch('c');
		for (let round = 0; round < 2; round++) {
			get('a').focus();
			await settle(fixture, 20);
			expect(marked()).toEqual(['a']);
			get('before').focus();
			await settle(fixture, 20);
			expect(find('content')).toBeNull();
		}
		expect(changes()).toBe(0);
	});
});

describe('BrnTooltip with triggers outside it', () => {
	let fixture: ComponentFixture<OutsideHost>;
	let host: OutsideHost;

	beforeEach(async () => {
		fixture = TestBed.createComponent(OutsideHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('shows the payload of the hovered trigger [tt-144]', async () => {
		await enter(fixture, 'b');
		expect(get('content').textContent.trim()).toBe('Beta');
		expect(marked()).toEqual(['b']);
		pointer('pointerleave', get('b'), get('c'));
		await enter(fixture, 'c');
		expect(get('content').textContent.trim()).toBe('Gamma');
		expect(marked()).toEqual(['c']);
	});

	it('leaves a third trigger untouched while the handle opens and closes it twice [tt-80]', async () => {
		const changes = watch('c');
		for (let round = 0; round < 2; round++) {
			host.handle.open('a');
			await settle(fixture, 20);
			expect(marked()).toEqual(['a']);
			host.handle.close();
			await settle(fixture, 20);
			expect(find('content')).toBeNull();
			expect(get('a').hasAttribute('data-popup-open')).toBe(false);
		}
		expect(changes()).toBe(0);
	});

	it('moves to another trigger when the handle opens it there, leaving a third trigger untouched [tt-81]', async () => {
		const changes = watch('c');
		host.handle.open('a');
		await settle(fixture, 20);
		expect(marked()).toEqual(['a']);
		host.handle.open('b');
		await settle(fixture, 20);
		expect(marked()).toEqual(['b']);
		expect(get('content').textContent.trim()).toBe('Beta');
		host.handle.close();
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
		expect(get('b').hasAttribute('data-popup-open')).toBe(false);
		expect(changes()).toBe(0);
	});

	it('opens nothing for a hover that started before a tooltip used the handle, and opens on the next one [tt-156]', async () => {
		host.tooltip.set(false);
		await settle(fixture);
		pointer('pointerenter', get('a'));
		host.tooltip.set(true);
		await settle(fixture, 50);
		expect(find('content')).toBeNull();

		await leave(fixture, 'a');
		await enter(fixture, 'a');
		expect(get('content').textContent.trim()).toBe('Alpha');
	});

	it('throws when the handle is asked to open for an id no trigger has [tt-154]', () => {
		expect(() => host.handle.open('nobody')).toThrowError('BrnPopover: no trigger uses the id "nobody".');
	});

	it('ignores the handle while no tooltip uses it, and follows the tooltip when it comes back [tt-155]', async () => {
		host.tooltip.set(false);
		await settle(fixture);
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		expect(() => host.handle.open('a')).not.toThrow();
		expect(() => host.handle.close()).not.toThrow();
		warn.mockRestore();
		await settle(fixture, 20);
		expect(find('content')).toBeNull();

		for (let round = 0; round < 2; round++) {
			host.tooltip.set(true);
			await settle(fixture);
			host.handle.open('a');
			await settle(fixture, 20);
			expect(get('content').textContent.trim()).toBe('Alpha');
			host.tooltip.set(false);
			await settle(fixture);
			expect(find('content')).toBeNull();
		}
	});

	it('opens for a trigger that was created after the tooltip [tt-157]', async () => {
		host.late.set(true);
		await settle(fixture);
		await enter(fixture, 'late');
		expect(get('content').textContent.trim()).toBe('Late');
		expect(get('late').hasAttribute('data-popup-open')).toBe(true);
	});

	it('keeps a trigger working after it moves into a wrapper and out again [tt-158]', async () => {
		for (const wrapped of [true, false]) {
			host.wrapped.set(wrapped);
			await settle(fixture);
			await enter(fixture, 'b');
			expect(get('content').textContent.trim()).toBe('Beta');
			await leave(fixture, 'b');
			expect(find('content')).toBeNull();
		}
	});
});

describe('BrnTooltip with a natively disabled button as a trigger', () => {
	it('moves to the disabled button the real pointer moves onto and shows its payload [tt-91]', async () => {
		const fixture = TestBed.createComponent(NativeDisabledHost);
		await settle(fixture);
		expect((get('b') as HTMLButtonElement).disabled).toBe(true);
		await userEvent.hover(get('a'));
		await settle(fixture, 20);
		expect(get('content').textContent.trim()).toBe('1');
		await userEvent.hover(get('b'));
		await settle(fixture, 20);
		expect(get('content').textContent.trim()).toBe('2');
		expect(get('b').hasAttribute('data-popup-open')).toBe(true);
		expect(get('a').hasAttribute('data-popup-open')).toBe(false);
		fixture.destroy();
	});
});

describe('BrnTooltip with spaced triggers in a group', () => {
	it('is open on each trigger as the pointer moves along them without a close delay [tt-49]', async () => {
		TestBed.configureTestingModule({ providers: [provideBrnTooltipConfig({ timeout: 400 })] });
		const fixture = TestBed.createComponent(OutsideHost);
		await settle(fixture);
		for (const id of ['a', 'b', 'c']) {
			pointer('pointerenter', get(id));
			await settle(fixture);
			expect(get('content').hasAttribute('data-open')).toBe(true);
			expect(marked()).toEqual([id]);
			pointer('pointerleave', get(id), document.body);
			document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
		}
		fixture.destroy();
	});
});
