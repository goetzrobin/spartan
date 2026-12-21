import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnPopoverImports, createBrnPopoverHandle } from '../index';
import { find, get, settle, until } from './brn-popover-dismiss-testing.test';
import { brnChangeDetectionModes } from './brn-popover-test-modes';

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" keepMounted>
			<button brnPopoverTrigger data-testid="trigger">Open</button>
			<div brnPopoverPopup *brnPopoverPortal="let context; container: box" data-testid="popup">
				<button data-testid="inside">Inside</button>
			</div>
		</div>
		<div #box></div>
		<button data-testid="after">After</button>
	`,
})
class KeptHost {}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover [modal]="false" [handle]="handle" [open]="true" [triggerId]="triggerId()">
			@if (contained()) {
				<button brnPopoverTrigger id="trigger-1" payload="1">One</button>
				<button brnPopoverTrigger id="trigger-2" payload="2">Two</button>
			}
			<div brnPopoverPopup *brnPopoverPortal="let context; handle: handle" data-testid="popup">
				<span data-testid="payload">{{ context.payload }}</span>
				<button brnPopoverClose data-testid="close">Close popup</button>
			</div>
		</div>
		@if (!contained()) {
			<button brnPopoverTrigger [handle]="handle" id="trigger-1" payload="1">One</button>
			<button brnPopoverTrigger [handle]="handle" id="trigger-2" payload="2">Two</button>
		}
	`,
})
class MovedHost {
	public readonly handle = createBrnPopoverHandle<string>();
	public readonly contained = signal(false);
	public readonly triggerId = signal('trigger-1');
}

@Component({
	imports: [BrnPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div data-testid="scroller" style="height: 60px; overflow: auto">
			<div style="height: 300px">
				<div brnPopover [modal]="false" defaultOpen>
					<button brnPopoverTrigger style="display: block; width: 100px; height: 20px">Trigger</button>
					<div brnPopoverPopup *brnPopoverPortal data-testid="popup">Content</div>
				</div>
			</div>
		</div>
	`,
})
class ScrollerHost {}

const hiddenAnchor = () => document.querySelector('[data-anchor-hidden]') !== null;

describe.each(brnChangeDetectionModes)(
	'BrnPopover kept content, moved trigger and clipped anchor (%s)',
	(_mode, providers) => {
		const fixtures: ComponentFixture<unknown>[] = [];

		beforeEach(() => {
			TestBed.configureTestingModule({ providers });
		});

		afterEach(() => {
			for (const fixture of fixtures.splice(0)) fixture.destroy();
		});

		it('skips the content of a closed keepMounted popup [popup-12]', async () => {
			const fixture = TestBed.createComponent(KeptHost);
			fixtures.push(fixture);
			await settle(fixture);
			get('trigger').focus();
			await userEvent.keyboard('{Tab}');
			expect(document.activeElement).toBe(get('after'));

			await userEvent.click(get('trigger'));
			await until(fixture, () => document.activeElement === find('inside'));
			await userEvent.keyboard('{Tab}');
			expect(document.activeElement).toBe(get('after'));
			await until(fixture, () => get('trigger').getAttribute('aria-expanded') === 'false');

			await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
			expect(document.activeElement).toBe(get('trigger'));
		});

		it.each([
			{ mode: 'contained', contained: true },
			{ mode: 'detached', contained: false },
		])(
			'keeps focus in the popup when a controlled triggerId moves it to another trigger ($mode) [detached-conformance-18]',
			async ({ contained }) => {
				const fixture = TestBed.createComponent(MovedHost);
				fixture.componentInstance.contained.set(contained);
				fixtures.push(fixture);
				await until(fixture, () => find('payload')?.textContent === '1');
				const close = get('close');
				close.focus();
				expect(document.activeElement).toBe(close);

				fixture.componentInstance.triggerId.set('trigger-2');
				await until(fixture, () => find('payload')?.textContent === '2');
				await settle(fixture);

				expect(document.activeElement).toBe(close);
			},
		);

		it('marks the anchor hidden while a scrolling ancestor clips it [positioner-conformance-1]', async () => {
			const fixture = TestBed.createComponent(ScrollerHost);
			fixtures.push(fixture);
			await until(fixture, () => find('popup') !== null);
			await settle(fixture);
			expect(hiddenAnchor()).toBe(false);

			get('scroller').scrollTop = 200;
			await until(fixture, hiddenAnchor);

			get('scroller').scrollTop = 0;
			await until(fixture, () => !hiddenAnchor());
		});
	},
);
