import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnTooltipChangeDetails, BrnTooltipImports } from '../index';

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="margin: 150px; display: flex; gap: 32px">
			<span
				brnTooltip
				#tip="brnTooltip"
				[open]="open()"
				[triggerId]="triggerId()"
				[keepMounted]="keepMounted()"
				[disabled]="disabled()"
				(openChange)="changed($event)"
				(openChangeDetails)="details($event)"
				(openChangeComplete)="completed.push($event)"
			>
				<button brnTooltipTrigger id="a" [delay]="delay()" payload="Alpha" data-testid="a">A</button>
				<button brnTooltipTrigger id="b" [delay]="delay()" payload="Beta" data-testid="b">B</button>
				<span brnTooltipContent *brnTooltipPortal data-testid="content">{{ tip.payload() ?? 'none' }}</span>
			</span>
		</div>
		<button data-testid="after">After</button>
	`,
})
class Host {
	public readonly open = signal<boolean | undefined>(false);
	public readonly triggerId = signal<string | null | undefined>(undefined);
	public readonly keepMounted = signal(false);
	public readonly disabled = signal(false);
	public readonly delay = signal(0);
	public readonly follow = signal(false);
	public readonly cancel = signal(false);
	public readonly changes: boolean[] = [];
	public readonly completed: boolean[] = [];
	public readonly seen: string[] = [];

	public changed(open: boolean): void {
		this.changes.push(open);
		if (this.follow()) this.open.set(open);
	}

	public details(details: BrnTooltipChangeDetails): void {
		if (this.cancel()) details.cancel();
	}
}

@Component({
	imports: [BrnTooltipImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<span brnTooltip [open]="open()" defaultOpen>
			<button brnTooltipTrigger>Save</button>
			<span brnTooltipContent *brnTooltipPortal data-testid="content">Save the file</span>
		</span>
	`,
})
class BothHost {
	public readonly open = signal(false);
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

function leave(id: string): void {
	pointer('pointerleave', get(id), get('after'));
	document.dispatchEvent(new PointerEvent('pointermove', { clientX: 0, clientY: 2000, bubbles: true }));
}

const isOpen = () => find('content')?.hasAttribute('data-open') === true;

describe('BrnTooltip with the open input', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;

	beforeEach(async () => {
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('asks to close once for a mouse click, which is a pointer down and a click', async () => {
		host.open.set(true);
		await settle(fixture, 20);
		get('a').dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', button: 0 }));
		get('a').dispatchEvent(new PointerEvent('click', { pointerType: 'mouse', detail: 1 }));
		await settle(fixture);
		expect(host.changes).toEqual([false]);
	});

	it('asks nothing for a pointer down of another button', async () => {
		host.open.set(true);
		await settle(fixture, 20);
		get('a').dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', button: 2 }));
		await settle(fixture);
		expect(host.changes).toEqual([]);
	});

	it('asks to open on hover and to close on leave, and changes nothing itself [tt-9]', async () => {
		pointer('pointerenter', get('a'));
		await settle(fixture, 30);
		expect(host.changes).toEqual([true]);
		expect(find('content')).toBeNull();

		host.open.set(true);
		await settle(fixture, 20);
		expect(isOpen()).toBe(true);
		leave('a');
		await settle(fixture, 30);
		expect(host.changes).toEqual([true, false]);
		expect(isOpen()).toBe(true);

		host.open.set(false);
		await settle(fixture, 20);
		expect(find('content')).toBeNull();
	});

	it('does not ask again when the pointer enters the trigger of an open tooltip a second time [tt-10]', async () => {
		host.follow.set(true);
		pointer('pointerenter', get('a'));
		await settle(fixture, 30);
		expect(isOpen()).toBe(true);
		pointer('pointerenter', get('a'));
		get('a').dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse' }));
		await settle(fixture, 30);
		expect(host.changes).toEqual([true]);
	});

	it('marks the trigger its triggerId input names [tt-148]', async () => {
		host.triggerId.set('b');
		host.open.set(true);
		await settle(fixture, 20);
		expect(get('b').hasAttribute('data-popup-open')).toBe(true);
		expect(get('b').getAttribute('aria-describedby')).toBe(get('content').id);
		expect(get('a').hasAttribute('data-popup-open')).toBe(false);
		expect(get('a').hasAttribute('aria-describedby')).toBe(false);
	});

	it('shows the payload of the new trigger when it reopens on another trigger [tt-1]', async () => {
		host.triggerId.set('a');
		host.open.set(true);
		await settle(fixture, 20);
		expect(get('content').textContent.trim()).toBe('Alpha');
		host.open.set(false);
		await settle(fixture, 20);
		expect(find('content')).toBeNull();

		const texts: string[] = [];
		const observer = new MutationObserver(() => {
			const text = find('content')?.textContent.trim();
			if (text !== undefined) texts.push(text);
		});
		observer.observe(document.body, { childList: true, subtree: true, characterData: true });
		host.triggerId.set('b');
		host.open.set(true);
		await settle(fixture, 20);
		observer.disconnect();
		expect(get('content').textContent.trim()).toBe('Beta');
		expect(texts.every((text) => text === 'Beta')).toBe(true);
	});

	it('does not ask to open when the pointer is on the trigger of a tooltip that is open without a trigger [tt-105]', async () => {
		host.open.set(true);
		await settle(fixture, 20);
		expect(isOpen()).toBe(true);
		pointer('pointerenter', get('a'));
		get('a').dispatchEvent(new PointerEvent('pointermove', { pointerType: 'mouse' }));
		await settle(fixture, 50);
		expect(host.changes).toEqual([]);
	});

	it('stays closed and unmarked when the request to open is cancelled [tt-124]', async () => {
		host.open.set(undefined);
		host.cancel.set(true);
		await settle(fixture);
		pointer('pointerenter', get('a'));
		await settle(fixture, 30);
		expect(find('content')).toBeNull();
		expect(get('a').hasAttribute('aria-describedby')).toBe(false);
		expect(host.changes).toEqual([]);
	});

	it('reports nothing when the pointer leaves before the delay ends [tt-131]', async () => {
		host.open.set(undefined);
		host.delay.set(100);
		await settle(fixture);
		pointer('pointerenter', get('a'));
		await settle(fixture, 30);
		leave('a');
		await settle(fixture, 200);
		expect(find('content')).toBeNull();
		expect(host.changes).toEqual([]);
	});

	it('does not report the open as complete again when disabled goes on and off on a kept open tooltip [tt-24]', async () => {
		host.keepMounted.set(true);
		host.open.set(true);
		await settle(fixture, 50);
		expect(host.completed).toEqual([true]);
		host.disabled.set(true);
		await settle(fixture, 30);
		host.disabled.set(false);
		await settle(fixture, 30);
		expect(isOpen()).toBe(true);
		expect(host.completed).toEqual([true]);
		expect(host.changes).toEqual([false]);
	});
});

describe('BrnTooltip with open and defaultOpen', () => {
	it.each([false, true])('ignores defaultOpen when [open]=%s is set [tt-121, tt-122]', async (open) => {
		const fixture = TestBed.createComponent(BothHost);
		fixture.componentInstance.open.set(open);
		await settle(fixture);
		expect(isOpen()).toBe(open);
		await userEvent.keyboard('{Escape}');
		await settle(fixture);
		expect(isOpen()).toBe(open);
		fixture.destroy();
	});
});
