import {
	ChangeDetectionStrategy,
	Component,
	type EnvironmentProviders,
	type Provider,
	input,
	inputBinding,
	provideZoneChangeDetection,
	provideZonelessChangeDetection,
} from '@angular/core';
import { type ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import type { BrnPopoverChangeDetails, BrnPopoverContainer } from '@spartan-ng/brain/popover-next';
import { onTestFinished } from 'vitest';
import { BrnHoverCardImports } from '../index';

const modes: [string, (Provider | EnvironmentProviders)[]][] = [
	['zone', [provideZoneChangeDetection(), { provide: ComponentFixtureAutoDetect, useValue: true }]],
	['zoneless', [provideZonelessChangeDetection()]],
];

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnHoverCard defaultOpen (openChangeDetails)="changes.push($event)">
			<a href="#" brnHoverCardTrigger data-testid="trigger">Trigger</a>
			<div brnHoverCardPopup *brnHoverCardPortal="let ctx; container: container()" data-testid="popup">Popup</div>
		</div>
		<div data-testid="outside">Outside</div>
	`,
})
class ShadowHost {
	public readonly container = input.required<BrnPopoverContainer>();
	public readonly changes: BrnPopoverChangeDetails[] = [];
}

@Component({
	imports: [BrnHoverCardImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="scroller" style="height: 60px; overflow: auto">
			<div style="height: 300px">
				<div brnHoverCard defaultOpen>
					<a href="#" brnHoverCardTrigger style="display: block; width: 100px; height: 20px">Trigger</a>
					<div brnHoverCardPopup *brnHoverCardPortal data-testid="popup">Popup</div>
				</div>
			</div>
		</div>
	`,
})
class ScrollerHost {}

function part(root: ParentNode, id: string): HTMLElement {
	const element = root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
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

function clickMouse(target: Element): void {
	const options = { bubbles: true, cancelable: true, composed: true };
	target.dispatchEvent(new PointerEvent('pointerdown', { ...options, pointerType: 'mouse' }));
	target.dispatchEvent(new MouseEvent('mousedown', options));
	target.dispatchEvent(new PointerEvent('pointerup', { ...options, pointerType: 'mouse' }));
	target.dispatchEvent(new MouseEvent('mouseup', options));
	target.dispatchEvent(new MouseEvent('click', { ...options, detail: 1 }));
}

const anchorHidden = () => document.querySelector('[data-anchor-hidden]') !== null;

describe.each(modes)('BrnHoverCard in a shadow root and in a scroller (%s)', (_mode, providers) => {
	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
	});

	it.each([
		{ name: 'another element in the same shadow root', target: (root: ShadowRoot) => part(root, 'outside') },
		{ name: 'the page outside the shadow root', target: () => document.body },
	])('closes on a press on $name when rendered in a shadow root [pc-155]', async ({ target }) => {
		const shadowHost = document.body.appendChild(document.createElement('div'));
		const shadowRoot = shadowHost.attachShadow({ mode: 'open' });
		const fixture = TestBed.createComponent(ShadowHost, { bindings: [inputBinding('container', () => shadowRoot)] });
		onTestFinished(() => {
			fixture.destroy();
			shadowHost.remove();
		});
		shadowRoot.appendChild(fixture.nativeElement);
		await until(fixture, () => shadowRoot.querySelector('[data-testid="popup"]') !== null);
		const { changes } = fixture.componentInstance;
		changes.splice(0);

		clickMouse(target(shadowRoot));

		expect(changes.map(({ open, reason }) => ({ open, reason }))).toEqual([{ open: false, reason: 'outside-press' }]);
		expect(changes[0]?.triggerId).toBe(part(shadowRoot, 'trigger').id);
	});

	it('marks the anchor hidden while a scrolling ancestor clips it [pc-143]', async () => {
		const fixture = TestBed.createComponent(ScrollerHost);
		onTestFinished(() => fixture.destroy());
		await until(fixture, () => document.querySelector('[data-testid="popup"]') !== null);
		await settle(fixture);
		expect(anchorHidden()).toBe(false);

		part(document, 'scroller').scrollTop = 200;
		await until(fixture, anchorHidden);

		part(document, 'scroller').scrollTop = 0;
		await until(fixture, () => !anchorHidden());
	});
});
