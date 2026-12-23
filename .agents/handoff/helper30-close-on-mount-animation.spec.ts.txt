import { ChangeDetectionStrategy, Component, Directive, type OnInit, inject, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopover, BrnPopoverImports } from '../index';
import { find, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Directive({ selector: '[brnClosesOnMount]' })
class ClosesOnMount implements OnInit {
	private readonly _popover = inject(BrnPopover);

	public ngOnInit(): void {
		this._popover.api.close();
	}
}

@Component({
	imports: [BrnPopoverImports, ClosesOnMount],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<style>
			@keyframes brn-test-exit {
				from {
					opacity: 1;
				}
				to {
					opacity: 0;
				}
			}
			.brn-test-animated[data-ending-style] {
				animation: brn-test-exit 300ms;
			}
		</style>
		<div brnPopover [open]="open()" (openChange)="changed($event)" (openChangeComplete)="completed.push($event)">
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal data-testid="popup" [class.brn-test-animated]="animated()">
				<span brnClosesOnMount>Content</span>
			</div>
		</div>
	`,
})
class MountHost {
	public readonly open = signal(false);
	public readonly animated = signal(false);
	public readonly changes: boolean[] = [];
	public readonly completed: boolean[] = [];

	protected changed(open: boolean): void {
		this.changes.push(open);
		this.open.set(open);
	}
}

describe.each(brnChangeDetectionModes)('a popover that its content closes as it mounts (%s)', (_mode, providers) => {
	let fixture: ComponentFixture<MountHost>;
	let host: MountHost;

	beforeEach(() => {
		TestBed.configureTestingModule({ providers });
		fixture = TestBed.createComponent(MountHost);
		host = fixture.componentInstance;
	});

	afterEach(() => {
		fixture.destroy();
	});

	it('unmounts the popup when it was open from the start', async () => {
		host.open.set(true);
		await until(fixture, () => host.completed.at(-1) === false);
		expect(find('popup')).toBeNull();
		expect(host.changes.at(-1)).toBe(false);
	});

	it('unmounts the popup when a press opened it, and tells the opening before the close', async () => {
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => host.completed.at(-1) === false);
		expect(find('popup')).toBeNull();
		expect(host.changes).toEqual([true, false]);
	});

	it('waits for the closing animation before it says that the close is complete', async () => {
		host.animated.set(true);
		await settle(fixture);
		await userEvent.click(get('trigger'));
		await until(fixture, () => find('popup')?.hasAttribute('data-ending-style') === true);
		expect(host.completed).not.toContain(false);
		await until(fixture, () => host.completed.at(-1) === false);
		expect(find('popup')).toBeNull();
	});
});
