import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { onTestFinished } from 'vitest';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { accessible, find, focused, get, settle, until } from './brn-select-testing.test';

const EXIT_ANIMATION = `
	@keyframes ngp-select-exit { to { opacity: 0; } }
	.exit[data-ending-style] { animation: ngp-select-exit 400ms !important; }
`;

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[modal]="modal()"
			[disabled]="disabled()"
			[alignItemWithTrigger]="false"
			(openChange)="changes.push($event)"
		>
			<button brnSelectTrigger data-testid="trigger">Pick</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup" [class.exit]="animated()">
				<div data-testid="scroller" style="max-height: 100px; overflow-y: auto">
					@for (item of items(); track item) {
						<div brnSelectItem [value]="item" [attr.data-testid]="item" style="height: 30px">{{ item }}</div>
					}
				</div>
			</div>
		</div>
		<input data-testid="next" aria-label="Next" style="margin: 260px 0 0 200px" />
		<div [style.height.px]="tall() ? 3000 : 0"></div>
		<button data-testid="page" (click)="clicks.set(clicks() + 1)">Page</button>
	`,
})
class LifecycleHost {
	public readonly modal = signal(true);
	public readonly disabled = signal(false);
	public readonly animated = signal(false);
	public readonly tall = signal(false);
	public readonly items = signal(['Apple', 'Banana']);
	public readonly clicks = signal(0);
	public readonly changes: boolean[] = [];
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (shown()) {
			<div brnSelect [open]="open()" (openChange)="changes.push($event)">
				<button brnSelectTrigger data-testid="trigger">Pick</button>
				<div brnSelectPopup *brnSelectPortal data-testid="popup">
					<div brnSelectItem value="Apple">Apple</div>
				</div>
			</div>
		}
	`,
})
class RemovedHost {
	public readonly shown = signal(true);
	public readonly open = signal(true);
	public readonly changes: boolean[] = [];
}

type Fixture = ComponentFixture<LifecycleHost>;

function covered(id: string): boolean {
	const element = get(id);
	const { left, top, width, height } = element.getBoundingClientRect();
	const hit = document.elementFromPoint(left + width / 2, top + height / 2);
	return hit === null || !element.contains(hit);
}

function scrollsFrom(): () => number {
	const count = vi.fn();
	const listening = new AbortController();
	document.addEventListener('scroll', count, { capture: true, signal: listening.signal });
	onTestFinished(() => listening.abort());
	return () => count.mock.calls.length;
}

async function render(setup: (host: LifecycleHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(LifecycleHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function open(fixture: Fixture, key = 'ArrowDown'): Promise<void> {
	get('trigger').focus();
	await userEvent.keyboard(`{${key}}`);
	await until(fixture, () => expect(accessible('listbox')).not.toBeNull());
}

async function closed(fixture: Fixture): Promise<void> {
	await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('false'));
	await until(fixture, () => expect(accessible('listbox')).toBeNull());
}

describe('ng-primitives select › closing and focus', () => {
	it('leaves focus on a control the outside click landed on [ngsel-32]', async () => {
		const fixture = await render((host) => host.modal.set(false));
		await open(fixture);

		await userEvent.click(get('next'));
		await closed(fixture);

		expect(focused()).toBe('next');
	});

	it('lets the click through when it is not modal [ngsel-49]', async () => {
		const fixture = await render((host) => host.modal.set(false));
		await open(fixture);
		expect(covered('page')).toBe(false);

		await userEvent.click(get('page'));
		await closed(fixture);

		expect(fixture.componentInstance.clicks()).toBe(1);
	});

	it('covers the page but not the trigger or the popup, where ng-primitives makes the page inert [ngsel-46]', async () => {
		const fixture = await render();
		await open(fixture);

		await until(fixture, () => expect(covered('page')).toBe(true));
		expect(covered('trigger')).toBe(false);
		expect(covered('Apple')).toBe(false);
		expect(get('page').closest('[inert]')).toBeNull();
	});

	it('closes on a click on the trigger of a modal select [ngsel-47]', async () => {
		const fixture = await render();
		await open(fixture);
		await until(fixture, () => expect(covered('page')).toBe(true));

		await userEvent.click(get('trigger'));
		await closed(fixture);
	});

	it('closes on a click outside without letting the click through [ngsel-48]', async () => {
		const fixture = await render();
		await open(fixture);
		await until(fixture, () => expect(covered('page')).toBe(true));

		await userEvent.click(get('page'), { force: true });
		await closed(fixture);

		expect(fixture.componentInstance.clicks()).toBe(0);
		await until(fixture, () => expect(covered('page')).toBe(false));
	});

	it('moves on to the next field on Tab [ngsel-50]', async () => {
		const fixture = await render();
		await open(fixture);

		await userEvent.keyboard('{Tab}');
		await closed(fixture);

		expect(focused()).toBe('next');
	});

	it('should set aria-expanded="false" as soon as closing starts, before the exit animation ends [ngsel-58]', async ({
		onTestFinished,
	}) => {
		const style = document.createElement('style');
		style.textContent = EXIT_ANIMATION;
		document.head.append(style);
		onTestFinished(() => style.remove());
		const fixture = await render((host) => host.animated.set(true));
		await open(fixture);

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(get('popup').hasAttribute('data-ending-style')).toBe(true));

		expect(get('trigger').getAttribute('aria-expanded')).toBe('false');
		expect(get('popup').checkVisibility()).toBe(true);
		await until(fixture, () => expect(accessible('listbox')).toBeNull());
	});

	it('should close when focus moves out of a non-modal select [ngsel-84]', async () => {
		const fixture = await render((host) => host.modal.set(false));
		await open(fixture);

		get('next').focus();

		await closed(fixture);
		expect(focused()).toBe('next');
	});

	it('emits nothing when destroyed while open, unlike ng-primitives [ngsel-132]', async () => {
		const fixture = await render();
		await open(fixture);
		const { changes } = fixture.componentInstance;
		expect(changes).toEqual([true]);

		fixture.destroy();

		expect(changes).toEqual([true]);
		expect(find('popup')).toBeNull();
	});

	it('comes back open when a parent that kept its open value renders it again', async () => {
		const fixture = TestBed.createComponent(RemovedHost);
		const host = fixture.componentInstance;
		await until(fixture, () => expect(accessible('listbox')).not.toBeNull());

		host.shown.set(false);
		await until(fixture, () => expect(find('popup')).toBeNull());
		expect(host.changes).toEqual([]);

		host.shown.set(true);
		await until(fixture, () => expect(accessible('listbox')).not.toBeNull());
		expect(host.changes).toEqual([]);
	});

	it('should not emit openChange on destroy when already closed [ngsel-133]', async () => {
		const fixture = await render();
		await open(fixture);
		await userEvent.keyboard('{Escape}');
		await closed(fixture);
		const { changes } = fixture.componentInstance;
		expect(changes).toEqual([true, false]);

		fixture.destroy();

		expect(changes).toEqual([true, false]);
	});
});

describe('ng-primitives select › opening with ArrowUp', () => {
	it('should scroll the last option into view when ArrowUp opens the popup [ngsel-65]', async () => {
		const items = Array.from({ length: 20 }, (_, index) => `Option${index}`);
		const fixture = await render((host) => host.items.set(items));

		const scrolls = scrollsFrom();

		await open(fixture, 'ArrowUp');

		await until(fixture, () => {
			expect(get('Option19').hasAttribute('data-highlighted')).toBe(true);
			const option = get('Option19').getBoundingClientRect();
			const scroller = get('scroller').getBoundingClientRect();
			expect(option.bottom).toBeLessThanOrEqual(scroller.bottom + 0.5);
			expect(option.top).toBeGreaterThanOrEqual(scroller.top - 0.5);
			expect(scrolls()).toBeGreaterThan(0);
		});
	});

	it('should not scroll when ArrowUp opens a popup without options [ngsel-66]', async () => {
		const fixture = await render((host) => {
			host.items.set([]);
			host.modal.set(false);
			host.tall.set(true);
		});
		get('trigger').focus();
		await settle(fixture, 50);
		const scrolls = scrollsFrom();

		await userEvent.keyboard('{ArrowUp}');
		await until(fixture, () => expect(get('trigger').getAttribute('aria-expanded')).toBe('true'));
		await settle(fixture, 100);

		expect(scrolls()).toBe(0);
		expect(window.scrollY).toBe(0);
	});
});

describe('ng-primitives select › disabled state', () => {
	it('disables the native button, where ng-primitives sets aria-disabled [ngsel-76]', async () => {
		await render((host) => host.disabled.set(true));
		const trigger = get('trigger') as HTMLButtonElement;

		expect(trigger.disabled).toBe(true);
		expect(trigger.getAttribute('data-disabled')).toBe('');
		expect(trigger.getAttribute('tabindex')).toBe('-1');
	});

	it('follows the disabled state when it changes [ngsel-77]', async () => {
		const fixture = await render();
		const trigger = get('trigger') as HTMLButtonElement;
		expect(trigger.disabled).toBe(false);

		fixture.componentInstance.disabled.set(true);
		await settle(fixture);
		expect(trigger.disabled).toBe(true);

		fixture.componentInstance.disabled.set(false);
		await settle(fixture);
		expect(trigger.disabled).toBe(false);
		expect(trigger.hasAttribute('data-disabled')).toBe(false);
	});
});

describe('ng-primitives select › ARIA attributes', () => {
	it('should carry its id on the trigger [ngsel-95]', async () => {
		await render();

		expect(get('trigger').id).toMatch(/^brn-select-/);
	});

	it('moves DOM focus to the active option, where ng-primitives points aria-activedescendant at it [ngsel-97]', async () => {
		const fixture = await render();
		await open(fixture);

		await until(fixture, () => expect(focused()).toBe('Apple'));
		expect(get('Apple').getAttribute('data-highlighted')).toBe('');
		expect(get('trigger').hasAttribute('aria-activedescendant')).toBe(false);
	});
});
