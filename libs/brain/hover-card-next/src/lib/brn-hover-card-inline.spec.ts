import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnHoverCardImports } from '../index';
import { find, get, settle, wait } from './brn-hover-card-test-helpers';

const TEXT = 'This is a long text that will wrap across multiple lines in the trigger element';
const SIDE_OFFSET = 5;
const TOLERANCE = 2;
const X_SLACK = 10;
const CARD_HEIGHT = 40;

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="spacer" [style.height.px]="spacer()"></div>
		<div style="width: 140px; margin-left: 100px">
			<div
				brnHoverCard
				side="bottom"
				[sideOffset]="_sideOffset"
				[open]="controlled() ? open() : undefined"
				[triggerId]="triggerId()"
				[keepMounted]="keepMounted()"
				(openChange)="open.set($event)"
			>
				<a
					brnHoverCardTrigger
					id="first"
					href="#first"
					data-testid="trigger"
					[delay]="delay()"
					[closeDelay]="closeDelay()"
					style="display: inline; line-height: 20px"
				>
					{{ _text }}
				</a>
				<p style="margin: 40px 0 0">
					<a
						brnHoverCardTrigger
						id="second"
						href="#second"
						data-testid="trigger-2"
						[delay]="delay()"
						[closeDelay]="closeDelay()"
						style="display: inline; line-height: 20px"
					>
						{{ _text }}
					</a>
				</p>
				<div brnHoverCardContent *brnHoverCardPortal data-testid="card" class="inline-card">Preview</div>
			</div>
		</div>
		<div style="height: 2000px"></div>
	`,
})
class Host {
	protected readonly _text = TEXT;
	protected readonly _sideOffset = SIDE_OFFSET;
	public readonly controlled = signal(false);
	public readonly open = signal(false);
	public readonly triggerId = signal<string | undefined>(undefined);
	public readonly keepMounted = signal(false);
	public readonly delay = signal(0);
	public readonly closeDelay = signal(0);
	public readonly spacer = signal(40);
}

function lines(id: string): DOMRect[] {
	return [...get(id).getClientRects()].sort((a, b) => a.top - b.top);
}

function line(id: string, index: number): DOMRect {
	const rect = lines(id)[index];
	if (rect === undefined) throw new Error(`no line ${index}`);
	return rect;
}

function center(rect: DOMRect): { clientX: number; clientY: number } {
	return { clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 };
}

function fire(id: string, type: string, at: { clientX: number; clientY: number }): void {
	get(id).dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', bubbles: type === 'pointermove', ...at }));
}

function hoverAt(id: string, rect: DOMRect): void {
	fire(id, 'pointerenter', center(rect));
	fire(id, 'pointermove', center(rect));
}

function leave(id: string): void {
	get(id).dispatchEvent(
		new PointerEvent('pointerleave', { pointerType: 'mouse', relatedTarget: document.body, clientX: 0, clientY: 0 }),
	);
}

function expectBelow(rect: DOMRect): void {
	const card = get('card').getBoundingClientRect();
	expect(Math.abs(card.top - (rect.bottom + SIDE_OFFSET))).toBeLessThanOrEqual(TOLERANCE);
	expect(card.left).toBeGreaterThanOrEqual(rect.left - X_SLACK);
	expect(card.left).toBeLessThanOrEqual(rect.right + X_SLACK);
}

function lastLine(id: string): DOMRect {
	const all = lines(id);
	const last = all.at(-1);
	if (last === undefined) throw new Error('no lines');
	return last;
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div id="inline-portal-container" data-testid="portal-container"></div>
		<div
			brnHoverCard
			side="bottom"
			[sideOffset]="_sideOffset"
			[collisionPadding]="0"
			[keepMounted]="true"
			[anchor]="anchor"
		>
			<a #anchor brnHoverCardTrigger href="#" [delay]="0" data-testid="anchored-trigger" style="pointer-events: none">
				Trigger
			</a>
			<div
				brnHoverCardContent
				*brnHoverCardPortal="let card; container: '#inline-portal-container'"
				data-testid="anchored-card"
				style="width: 80px; height: 40px"
			>
				Preview Content
			</div>
		</div>
	`,
})
class AnchoredHost {
	protected readonly _sideOffset = SIDE_OFFSET;
}

const CARD_CSS = [
	'.inline-card { width: 80px; height: 40px }',
	'.inline-card[data-ending-style] { animation: inline-card-out 400ms forwards !important }',
	'@keyframes inline-card-out { to { opacity: 0 } }',
].join(' ');

describe('BrnHoverCard on a multiline inline trigger', () => {
	let fixture: ComponentFixture<Host>;
	let host: Host;
	let sheet: HTMLStyleElement;

	beforeEach(async () => {
		sheet = document.createElement('style');
		sheet.textContent = CARD_CSS;
		document.head.append(sheet);
		fixture = TestBed.createComponent(Host);
		host = fixture.componentInstance;
		await settle(fixture);
		expect(lines('trigger').length).toBeGreaterThan(2);
	});

	afterEach(() => {
		fixture.destroy();
		sheet.remove();
		window.scrollTo(0, 0);
	});

	it('positions the popup relative to the hovered line of a multiline trigger [pc-49]', async () => {
		hoverAt('trigger', line('trigger', 1));
		await settle(fixture, 20);
		expectBelow(line('trigger', 1));
	});

	it('uses the latest hovered line [pc-50]', async () => {
		host.delay.set(100);
		await settle(fixture);
		hoverAt('trigger', line('trigger', 0));
		fire('trigger', 'pointermove', center(line('trigger', 1)));
		await settle(fixture);
		expect(find('card')).toBeNull();
		await settle(fixture, 150);
		expectBelow(line('trigger', 1));
	});

	it('keeps the popup aligned after page scroll [pc-51]', async () => {
		host.spacer.set(1500);
		await settle(fixture);
		const scrolled = Math.round(get('spacer').getBoundingClientRect().bottom - 100);
		window.scrollTo(0, scrolled);
		await settle(fixture);
		expect(window.scrollY).toBe(scrolled);
		hoverAt('trigger', line('trigger', 1));
		await settle(fixture, 20);
		expectBelow(line('trigger', 1));
		window.scrollTo(0, scrolled + 20);
		await settle(fixture, 50);
		expectBelow(line('trigger', 1));
	});

	it('stays anchored to the opened line while already open [pc-52]', async () => {
		host.closeDelay.set(300);
		await settle(fixture);
		hoverAt('trigger', line('trigger', 0));
		await settle(fixture, 20);
		expectBelow(line('trigger', 0));
		leave('trigger');
		hoverAt('trigger', line('trigger', 2));
		await settle(fixture, 50);
		expectBelow(line('trigger', 0));
	});

	it('re-anchors to a newly entered line while reopening during close transition [pc-53]', async () => {
		hoverAt('trigger', line('trigger', 0));
		await settle(fixture, 20);
		expectBelow(line('trigger', 0));
		leave('trigger');
		await settle(fixture, 30);
		expect(get('card').hasAttribute('data-ending-style')).toBe(true);
		const second = line('trigger', 1);
		hoverAt('trigger', second);
		await settle(fixture, 50);
		expectBelow(second);
	});

	it('positions the popup relative to the side-aligned rect when open is controlled [pc-54]', async () => {
		host.controlled.set(true);
		host.triggerId.set('first');
		host.open.set(true);
		await settle(fixture, 20);
		expectBelow(lastLine('trigger'));
	});

	it('clears hovered-line coords after close before controlled reopen of the same trigger [pc-55]', async () => {
		host.controlled.set(true);
		host.keepMounted.set(true);
		await settle(fixture);
		hoverAt('trigger', line('trigger', 1));
		await settle(fixture, 20);
		expectBelow(line('trigger', 1));
		host.open.set(false);
		await settle(fixture, 450);
		expect(get('card').checkVisibility()).toBe(false);
		host.triggerId.set('first');
		host.open.set(true);
		await settle(fixture, 20);
		expectBelow(lastLine('trigger'));
	});

	it('ignores stale hovered coords when a controlled trigger switch reuses the popup [pc-56]', async () => {
		host.controlled.set(true);
		hoverAt('trigger', line('trigger', 0));
		await settle(fixture, 20);
		expectBelow(line('trigger', 0));
		host.triggerId.set('second');
		host.open.set(true);
		await settle(fixture, 20);
		expectBelow(lastLine('trigger-2'));
	});

	it('positions the popup relative to the side-aligned rect when opened via focus [pc-58]', async () => {
		await userEvent.keyboard('{Tab}');
		await settle(fixture, 20);
		expect(document.activeElement).toBe(get('trigger'));
		expectBelow(lastLine('trigger'));
	});

	it('clears hovered-line coords when opened via focus [pc-59]', async () => {
		host.controlled.set(true);
		hoverAt('trigger', line('trigger', 0));
		await settle(fixture, 20);
		expectBelow(line('trigger', 0));
		leave('trigger');
		await settle(fixture, 450);
		expect(find('card')).toBeNull();
		await userEvent.keyboard('{Tab}');
		await wait(20);
		await settle(fixture, 20);
		expectBelow(lastLine('trigger'));
	});
});

describe('BrnHoverCard on a multiline custom anchor in a kept-mounted portal container', () => {
	it('uses the hovered line with a custom anchor in a clipped keepMounted portal [pc-57]', async () => {
		const fixture = TestBed.createComponent(AnchoredHost);
		await settle(fixture);
		const bottom = window.innerHeight;
		const rects = [new DOMRect(180, bottom - 30, 40, 10), new DOMRect(0, bottom - 10, 60, 10)];
		Object.defineProperty(get('anchored-trigger'), 'getClientRects', { configurable: true, value: () => rects });
		const at = { clientX: 30, clientY: bottom - 5 };
		fire('anchored-trigger', 'pointerenter', at);
		fire('anchored-trigger', 'pointermove', at);
		await settle(fixture, 20);
		const card = get('anchored-card');
		expect(get('portal-container').contains(card)).toBe(true);
		expect(card.getAttribute('data-side')).toBe('top');
		expect(Math.abs(card.getBoundingClientRect().top - (bottom - 10 - SIDE_OFFSET - CARD_HEIGHT))).toBeLessThanOrEqual(
			TOLERANCE,
		);
		fixture.destroy();
	});
});
