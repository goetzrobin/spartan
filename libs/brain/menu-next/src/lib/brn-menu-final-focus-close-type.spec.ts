import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { BrnFinalFocus } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnMenuImports } from '../index';
import { find, get, settle, until } from './brn-menu-testing.test';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMenu
			[open]="open()"
			(openChange)="open.set($event)"
			[keepMounted]="keepMounted()"
			[finalFocus]="finalFocus()"
		>
			<button brnMenuTrigger data-testid="trigger">Open</button>
			<div brnMenuPopup *brnMenuPortal data-testid="popup">
				<input data-testid="inside-1" />
				<div brnMenuItem data-testid="close">Close</div>
			</div>
		</div>
		<div data-testid="wrapper"><button data-testid="wrapper-target">Wrapper target</button></div>
	`,
})
class CloseTypeHost {
	public readonly open = signal(false);
	public readonly keepMounted = signal(false);
	public readonly finalFocus = signal<BrnFinalFocus>(true);
}

describe('BrnMenu popup focus conformance, close types', () => {
	let fixture: ComponentFixture<CloseTypeHost>;
	let host: CloseTypeHost;
	const closed = () => !(find('popup')?.hasAttribute('data-open') ?? false);

	beforeEach(async () => {
		fixture = TestBed.createComponent(CloseTypeHost);
		host = fixture.componentInstance;
		await settle(fixture);
	});

	afterEach(() => {
		fixture.destroy();
	});

	async function open(): Promise<void> {
		await userEvent.click(get('trigger'));
		await until(fixture, () => expect(closed()).toBe(false));
		await settle(fixture);
	}

	function recordTypes(): string[] {
		const types: string[] = [];
		host.finalFocus.set((_reason, type) => {
			types.push(type);
			return true;
		});
		return types;
	}

	it('clears the keyboard close type before a programmatic close in the next keepMounted session [menu-855]', async () => {
		host.keepMounted.set(true);
		const types = recordTypes();
		await settle(fixture);
		await open();
		const popup = get('popup');
		get('inside-1').focus();

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(document.activeElement).toBe(get('trigger')));
		expect(types).toEqual(['keyboard']);
		expect(get('popup')).toBe(popup);
		expect(closed()).toBe(true);

		host.open.set(true);
		await until(fixture, () => expect(closed()).toBe(false));
		await settle(fixture);
		get('inside-1').focus();
		host.open.set(false);

		await until(fixture, () => expect(document.activeElement).toBe(get('trigger')));
		expect(types).toEqual(['keyboard', '']);
		expect(get('popup')).toBe(popup);
		expect(closed()).toBe(true);
	});

	it('focuses the first tabbable element inside a target that is not focusable [menu-859]', async () => {
		host.finalFocus.set(get('wrapper'));
		await open();
		get('inside-1').focus();

		await userEvent.click(get('close'));

		await until(fixture, () => expect(document.activeElement).toBe(get('wrapper-target')));
	});

	it.each([
		{ name: 'shows', closeWith: 'keyboard', close: () => userEvent.keyboard('{Escape}'), focusVisible: true },
		{ name: 'leaves', closeWith: 'pointer', close: () => userEvent.click(get('close')), focusVisible: undefined },
	])(
		'$name the focus ring of the trigger it returns to after a $closeWith close [menu-862]',
		async ({ close, focusVisible }) => {
			await open();
			get('inside-1').focus();
			const focus = vi.spyOn(get('trigger'), 'focus');

			await close();

			await until(fixture, () => expect(document.activeElement).toBe(get('trigger')));
			const options: (FocusOptions & { focusVisible?: boolean }) | undefined = focus.mock.lastCall?.[0];
			expect(options?.focusVisible).toBe(focusVisible);
		},
	);

	it('does not scroll the page to the trigger it returns focus to [menu-863]', async () => {
		await open();
		get('inside-1').focus();
		const focus = vi.spyOn(get('trigger'), 'focus');

		await userEvent.keyboard('{Escape}');

		await until(fixture, () => expect(document.activeElement).toBe(get('trigger')));
		expect(focus.mock.lastCall?.[0]?.preventScroll).toBe(true);
	});
});
