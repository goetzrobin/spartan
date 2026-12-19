import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnDrawerImports } from '../index';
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
});
