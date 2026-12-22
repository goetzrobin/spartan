import { ChangeDetectionStrategy, Component, type Type, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

const EXIT = `
	@keyframes brn-menu-indicator-exit { to { opacity: 0; } }
	.exits[data-ending-style] { animation: brn-menu-indicator-exit 60ms !important; }
`;

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true" [modal]="false">
			<div brnMenuPopup *brnMenuPortal>
				<div brnMenuCheckboxItem [checked]="on()" data-testid="item">
					<ng-template
						brnMenuCheckboxItemIndicatorPresence
						[brnMenuCheckboxItemIndicatorPresenceKeepMounted]="keepMounted()"
					>
						<span
							brnMenuCheckboxItemIndicator
							[class.exits]="exits()"
							(animationend)="ended.set(ended() + 1)"
							data-testid="indicator"
						></span>
					</ng-template>
				</div>
				<div brnMenuCheckboxItem defaultChecked data-testid="own-item">
					Own
					<span *brnMenuCheckboxItemIndicatorPresence brnMenuCheckboxItemIndicator data-testid="own-indicator"></span>
				</div>
			</div>
		</div>
	`,
})
class CheckboxHost {
	public readonly on = signal(true);
	public readonly keepMounted = signal(false);
	public readonly exits = signal(false);
	public readonly ended = signal(0);
}

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnMenu [open]="true" [modal]="false">
			<div brnMenuPopup *brnMenuPortal>
				<div brnMenuRadioGroup [value]="on() ? 'a' : 'b'">
					<div brnMenuRadioItem value="a" data-testid="item">
						<ng-template
							brnMenuRadioItemIndicatorPresence
							[brnMenuRadioItemIndicatorPresenceKeepMounted]="keepMounted()"
						>
							<span
								brnMenuRadioItemIndicator
								[class.exits]="exits()"
								(animationend)="ended.set(ended() + 1)"
								data-testid="indicator"
							></span>
						</ng-template>
					</div>
					<div brnMenuRadioItem value="b">
						<span *brnMenuRadioItemIndicatorPresence brnMenuRadioItemIndicator data-testid="other"></span>
					</div>
				</div>
				<div brnMenuRadioGroup defaultValue="x">
					<div brnMenuRadioItem value="x">
						<span *brnMenuRadioItemIndicatorPresence brnMenuRadioItemIndicator data-testid="own-indicator"></span>
					</div>
					<div brnMenuRadioItem value="y" data-testid="own-item">Y</div>
				</div>
			</div>
		</div>
	`,
})
class RadioHost {
	public readonly on = signal(true);
	public readonly keepMounted = signal(false);
	public readonly exits = signal(false);
	public readonly ended = signal(0);
}

type Host = CheckboxHost | RadioHost;

describe.each<{ part: string; type: Type<Host> }>([
	{ part: 'BrnMenuCheckboxItemIndicator', type: CheckboxHost },
	{ part: 'BrnMenuRadioItemIndicator', type: RadioHost },
])('$part presence', ({ type }) => {
	let fixture: ComponentFixture<Host>;
	let host: Host;
	let style: HTMLStyleElement;

	beforeEach(async () => {
		style = document.head.appendChild(document.createElement('style'));
		style.textContent = EXIT;
		fixture = TestBed.createComponent(type);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
		style.remove();
	});

	it('is mounted while the item is checked, without entry styles on the first render', () => {
		expect(get('indicator').hasAttribute('data-checked')).toBe(true);
		expect(get('indicator').hasAttribute('data-starting-style')).toBe(false);
		expect(get('indicator').hasAttribute('hidden')).toBe(false);
	});

	it('should remove the indicator when there is no exit animation defined [menu-130, menu-488]', async () => {
		host.on.set(false);
		await until(fixture, () => expect(find('indicator')).toBeNull());
	});

	it('should remove the indicator when the animation finishes [menu-131, menu-489]', async () => {
		host.exits.set(true);
		host.keepMounted.set(true);
		await settle(fixture);
		const indicator = get('indicator');

		host.on.set(false);
		fixture.detectChanges();
		expect(indicator.hasAttribute('hidden')).toBe(false);

		await until(fixture, () => expect(host.ended()).toBe(1));
		await until(fixture, () => expect(indicator.hasAttribute('hidden')).toBe(true));
	});

	it('keeps the indicator mounted to play its exit animation when unchecked without keepMounted [menu-132, menu-490]', async () => {
		host.exits.set(true);
		await settle(fixture);

		host.on.set(false);
		fixture.detectChanges();
		expect(get('indicator').hasAttribute('data-ending-style')).toBe(true);

		await until(fixture, () => expect(find('indicator')).toBeNull());
		expect(host.ended()).toBe(1);
	});

	it('mounts again when the item is checked again', async () => {
		host.on.set(false);
		await until(fixture, () => expect(find('indicator')).toBeNull());
		host.on.set(true);
		await until(fixture, () => expect(find('indicator')).not.toBeNull());
	});

	it('follows a choice the menu keeps itself', async () => {
		expect(find('own-indicator')).not.toBeNull();
		await userEvent.click(get('own-item'));
		await until(fixture, () => expect(find('own-indicator')).toBeNull());
	});

	it('keeps a kept indicator mounted and hides it once unchecked', async () => {
		host.keepMounted.set(true);
		await settle(fixture);
		const indicator = get('indicator');
		host.on.set(false);
		await until(fixture, () => expect(indicator.hasAttribute('hidden')).toBe(true));
		expect(find('indicator')).toBe(indicator);
		expect(indicator.hasAttribute('data-unchecked')).toBe(true);
	});
});
