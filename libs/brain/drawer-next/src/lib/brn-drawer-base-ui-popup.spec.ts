import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnDrawer, BrnDrawerImports } from '../index';
import { need, settle } from './brn-drawer-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div>
			<div brnDrawer [modal]="false" [open]="open()" (openChange)="open.set($event)" [initialFocus]="initialFocus()">
				<button brnDrawerTrigger data-testid="trigger">Open</button>
				<div brnDrawerViewport *brnDrawerPortal>
					<div brnDrawerPopup data-testid="popup" [id]="popupId()">
						<input data-testid="popup-input" aria-label="Field" />
					</div>
				</div>
			</div>
		</div>
	`,
})
class PopupHost {
	public readonly open = signal(false);
	public readonly initialFocus = signal<boolean | undefined>(undefined);
	public readonly popupId = signal<string | undefined>(undefined);
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" [modal]="false">
			<div brnDrawerViewport *brnDrawerPortal>
				@if (popupShown()) {
					<div brnDrawerPopup data-testid="popup">Drawer</div>
				}
			</div>
		</div>
	`,
})
class UnmountHost {
	public readonly popupShown = signal(true);
	public readonly drawer = viewChild.required(BrnDrawer);
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" [modal]="false">
			<div *brnDrawerPortal brnDrawerPopup data-testid="popup">Drawer</div>
		</div>
	`,
})
class NoViewportHost {}

function popupPresence(drawer: BrnDrawer): string {
	const state = drawer.state();
	return state.kind === 'destroyed' ? state.kind : state.popup;
}

async function render(setup: (host: PopupHost) => void = () => undefined): Promise<ComponentFixture<PopupHost>> {
	const fixture = TestBed.createComponent(PopupHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function openFromTrigger(fixture: ComponentFixture<PopupHost>): Promise<HTMLElement> {
	const trigger = need('trigger');
	await userEvent.click(trigger);
	await settle(fixture);
	return trigger;
}

describe('BrnDrawerPopup, from Base UI DrawerPopup.test.tsx', () => {
	it('warns in development when not rendered within a viewport [drw-54]', async () => {
		const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			await settle(TestBed.createComponent(NoViewportHost));
			expect(errors).toHaveBeenCalledWith(
				expect.stringContaining('BrnDrawerPopup: brnDrawerPopup expected to be rendered within brnDrawerViewport.'),
				need('popup'),
			);
		} finally {
			errors.mockRestore();
		}
	});

	it('does not warn when the popup is rendered within a viewport [drw-54]', async () => {
		const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		try {
			await render((host) => host.open.set(true));
			expect(need('popup')).toBeVisible();
			expect(errors).not.toHaveBeenCalled();
		} finally {
			errors.mockRestore();
		}
	});

	it('defaults initial focus to the popup element [drw-55]', async () => {
		const fixture = await render();
		await openFromTrigger(fixture);
		expect(need('popup')).toHaveFocus();
		expect(need('popup-input')).not.toHaveFocus();
	});

	it('focuses the first field again when initialFocus is true, as 1.x did', async () => {
		const fixture = await render((host) => host.initialFocus.set(true));
		await openFromTrigger(fixture);
		expect(need('popup-input')).toHaveFocus();
	});

	it('leaves focus on the trigger when initial focus is disabled [drw-56]', async () => {
		const fixture = await render((host) => host.initialFocus.set(false));
		const trigger = await openFromTrigger(fixture);
		expect(need('popup')).toBeVisible();
		expect(document.activeElement).toBe(trigger);
	});

	it('sets a custom id that the trigger controls [drw-58]', async () => {
		const fixture = await render((host) => host.popupId.set('custom-popup'));
		const trigger = await openFromTrigger(fixture);
		expect(need('popup')).toHaveAttribute('id', 'custom-popup');
		expect(trigger).toHaveAttribute('aria-controls', 'custom-popup');
	});

	it('keeps the generated id when undefined [drw-59]', async () => {
		const fixture = await render();
		const trigger = await openFromTrigger(fixture);
		const popup = need('popup');
		expect(popup.id).not.toBe('');
		expect(trigger).toHaveAttribute('aria-controls', popup.id);
	});

	it('ignores a queued measurement after the popup unmounts [drw-62]', async () => {
		const callbacks: ResizeObserverCallback[] = [];
		const Original = globalThis.ResizeObserver;
		globalThis.ResizeObserver = class {
			constructor(callback: ResizeObserverCallback) {
				callbacks.push(callback);
			}
			observe(): undefined {
				return undefined;
			}
			unobserve(): undefined {
				return undefined;
			}
			disconnect(): undefined {
				return undefined;
			}
		};
		try {
			const fixture = TestBed.createComponent(UnmountHost);
			await settle(fixture);
			expect(need('popup')).toBeVisible();
			const queued = callbacks.slice();
			const drawer = fixture.componentInstance.drawer();
			expect(queued.length).toBeGreaterThan(0);
			expect(popupPresence(drawer)).toBe('mounted');

			fixture.componentInstance.popupShown.set(false);
			await settle(fixture);
			expect(document.querySelector('[data-testid="popup"]')).toBe(null);

			expect(() => queued.forEach((callback) => callback([], new Original(() => undefined)))).not.toThrow();
			await settle(fixture);
			expect(popupPresence(drawer)).toBe('unmounted');
		} finally {
			globalThis.ResizeObserver = Original;
		}
	});
});
