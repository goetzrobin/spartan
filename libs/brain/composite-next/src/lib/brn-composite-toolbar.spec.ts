import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import type { BrnTextDirection } from '@spartan-ng/brain/core';
import { userEvent } from 'vitest/browser';
import { BrnCompositeImports } from '../index';
import { focus, focused, get, mount, press, settle, walk } from './brn-composite-testing.test';

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div [attr.dir]="direction()">
			<div brnCompositeRoot role="toolbar" [orientation]="orientation()" [dir]="direction()">
				<button brnCompositeItem type="button" data-testid="button1">One</button>
				<a brnCompositeItem href="https://example.com" data-testid="link">Link</a>
				<div role="group">
					<button brnCompositeItem type="button" data-testid="grouped1">Two</button>
					<button brnCompositeItem type="button" data-testid="grouped2">Three</button>
				</div>
				<input brnCompositeItem type="text" value="" data-testid="input" />
			</div>
		</div>
	`,
})
class Toolbar {
	public readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
	public readonly direction = signal<BrnTextDirection>('ltr');
}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot role="toolbar" orientation="horizontal">
			<button
				brnCompositeItem
				type="button"
				data-testid="button1"
				[disabled]="true"
				focusableWhenDisabled
				aria-disabled="true"
			>
				One
			</button>
			<div role="group">
				<button
					brnCompositeItem
					type="button"
					data-testid="grouped1"
					[disabled]="true"
					focusableWhenDisabled
					aria-disabled="true"
				>
					Two
				</button>
				<button
					brnCompositeItem
					type="button"
					data-testid="grouped2"
					[disabled]="true"
					[focusableWhenDisabled]="lastGroupedFocusable()"
					[attr.disabled]="lastGroupedFocusable() ? null : ''"
					[attr.aria-disabled]="lastGroupedFocusable() ? 'true' : null"
				>
					Three
				</button>
			</div>
			<input
				brnCompositeItem
				type="text"
				value=""
				data-testid="input"
				[disabled]="true"
				focusableWhenDisabled
				aria-disabled="true"
			/>
		</div>
	`,
})
class DisabledToolbar {
	public readonly lastGroupedFocusable = signal(true);
}

@Component({
	imports: [BrnCompositeImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCompositeRoot role="toolbar" orientation="horizontal">
			<div role="group">
				<button brnCompositeItem type="button" data-testid="one">One</button>
				<button
					brnCompositeItem
					type="button"
					data-testid="two"
					[disabled]="twoDisabled()"
					[attr.disabled]="twoDisabled() ? '' : null"
				>
					Two
				</button>
				<button brnCompositeItem type="button" data-testid="three">Three</button>
			</div>
		</div>
		<div data-testid="portal"><button type="button" data-testid="portaled">Inside a dialog</button></div>
	`,
})
class GroupedToolbar {
	public readonly twoDisabled = signal(false);
}

async function create<Host>(component: new () => Host, configure: (host: Host) => void = () => undefined) {
	const fixture = TestBed.createComponent(component);
	configure(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function tab(fixture: ComponentFixture<unknown>, shift = false): Promise<void> {
	await userEvent.keyboard(shift ? '{Shift>}{Tab}{/Shift}' : '{Tab}');
	fixture.detectChanges();
}

async function key(fixture: ComponentFixture<unknown>, name: string): Promise<void> {
	await userEvent.keyboard(`{${name}}`);
	fixture.detectChanges();
}

function field(testId: string): HTMLInputElement {
	return get(testId) as HTMLInputElement;
}

describe('navigation of a toolbar', () => {
	it.each([
		{ direction: 'ltr' as const, orientation: 'horizontal' as const, next: 'ArrowRight', previous: 'ArrowLeft' },
		{ direction: 'ltr' as const, orientation: 'vertical' as const, next: 'ArrowDown', previous: 'ArrowUp' },
		{ direction: 'rtl' as const, orientation: 'horizontal' as const, next: 'ArrowLeft', previous: 'ArrowRight' },
		{ direction: 'rtl' as const, orientation: 'vertical' as const, next: 'ArrowDown', previous: 'ArrowUp' },
	])('$direction, orientation: $orientation [cmp-132]', async ({ direction, orientation, next, previous }) => {
		const fixture = await create(Toolbar, (host) => {
			host.direction.set(direction);
			host.orientation.set(orientation);
		});
		await tab(fixture);
		expect(get('button1')).toHaveFocus();
		expect(walk(fixture, [next, next, next, next, next, previous, previous])).toEqual([
			'link',
			'grouped1',
			'grouped2',
			'input',
			'button1',
			'input',
			'grouped2',
		]);
	});

	it('does not wrap focus when loopFocus is false [cmp-133]', async () => {
		const fixture = await mount((host) => {
			host.orientation.set('horizontal');
			host.loopFocus.set(false);
			host.items.set([
				{ id: 'first', tag: 'button' },
				{ id: 'last', tag: 'button' },
			]);
		});
		focus(fixture, get('first'));
		expect(walk(fixture, ['ArrowLeft', 'ArrowRight', 'ArrowRight'])).toEqual(['first', 'last', 'last']);
	});

	describe('prop: focusableWhenDisabled', () => {
		it('toolbar items can be focused when disabled by default [cmp-134]', async () => {
			const fixture = await create(DisabledToolbar);
			await tab(fixture);
			expect(get('button1')).toHaveFocus();
			expect(walk(fixture, ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight'])).toEqual([
				'grouped1',
				'grouped2',
				'input',
				'button1',
			]);
			expect(get('button1')).toHaveAttribute('tabindex', '0');
			expect(walk(fixture, ['ArrowLeft', 'ArrowLeft'])).toEqual(['input', 'grouped2']);
			expect(get('grouped2')).toHaveAttribute('aria-disabled', 'true');
		});

		it('toolbar items can individually disable focusableWhenDisabled [cmp-135]', async () => {
			const fixture = await create(DisabledToolbar, (host) => host.lastGroupedFocusable.set(false));
			expect(get('grouped2')).toHaveAttribute('disabled');
			await tab(fixture);
			expect(get('button1')).toHaveFocus();
			expect(walk(fixture, ['ArrowRight', 'ArrowRight', 'ArrowRight'])).toEqual(['grouped1', 'input', 'button1']);
			expect(walk(fixture, ['ArrowLeft', 'ArrowLeft'])).toEqual(['input', 'grouped1']);
		});

		it('moves the initial tab stop off a disabled, non-focusable first item [cmp-136]', async () => {
			const fixture = await mount((host) => {
				host.orientation.set('horizontal');
				host.items.set([
					{ id: '1', tag: 'button', disabled: true, nativeDisabled: true },
					{ id: '2', tag: 'button' },
					{ id: '3', tag: 'button' },
				]);
			});
			expect(get('1')).toHaveAttribute('disabled');
			expect(get('1')).not.toHaveAttribute('tabindex', '0');
			expect(get('2')).toHaveAttribute('tabindex', '0');

			focus(fixture, get('before'));
			await tab(fixture);
			expect(get('2')).toHaveFocus();
			expect(walk(fixture, ['ArrowRight', 'ArrowRight'])).toEqual(['3', '2']);
		});

		it('keeps an enabled item with focusableWhenDisabled={false} navigable [cmp-137]', async () => {
			const fixture = await mount((host) => {
				host.orientation.set('horizontal');
				host.items.set([
					{ id: '1', tag: 'button' },
					{ id: '2', tag: 'button', focusableWhenDisabled: false },
					{ id: '3', tag: 'button' },
				]);
			});
			expect(get('2')).not.toHaveAttribute('disabled');
			focus(fixture, get('1'));
			expect(walk(fixture, ['ArrowRight', 'ArrowRight'])).toEqual(['2', '3']);
		});

		it('skips a disabled Toolbar.Input with focusableWhenDisabled={false} [cmp-138]', async () => {
			const fixture = await mount((host) => {
				host.orientation.set('horizontal');
				host.items.set([
					{ id: '1', tag: 'button' },
					{ id: 'input', tag: 'input', disabled: true, focusableWhenDisabled: false },
					{ id: '2', tag: 'button' },
				]);
			});
			focus(fixture, get('1'));
			press(fixture, get('1'), 'ArrowRight');
			expect(get('input')).not.toHaveFocus();
			expect(get('2')).toHaveFocus();
		});
	});

	describe('a text field as an item', () => {
		it.each([
			['ltr', 'ArrowRight', 'ArrowLeft'],
			['rtl', 'ArrowLeft', 'ArrowRight'],
		] as const)(
			'respects caret and selection boundaries in horizontal %s toolbars [cmp-139]',
			async (direction, next, previous) => {
				const fixture = await mount((host) => {
					host.dir.set(direction);
					host.orientation.set('horizontal');
					host.items.set([
						{ id: 'first', tag: 'button' },
						{ id: 'input', tag: 'input', value: 'abcd' },
						{ id: 'last', tag: 'button' },
					]);
				});
				const input = field('input');
				focus(fixture, get('first'));
				press(fixture, get('first'), next);
				expect(input).toHaveFocus();

				input.setSelectionRange(1, 3);
				press(fixture, input, next);
				expect(input).toHaveFocus();

				input.setSelectionRange(2, 2);
				press(fixture, input, next, { shiftKey: true });
				expect(input).toHaveFocus();

				input.setSelectionRange(input.value.length, input.value.length);
				press(fixture, input, next);
				expect(get('last')).toHaveFocus();

				press(fixture, get('last'), previous);
				expect(input).toHaveFocus();
				input.setSelectionRange(0, 0);
				press(fixture, input, previous);
				expect(get('first')).toHaveFocus();
			},
		);

		it.each([
			{ orientation: 'horizontal' as const, next: 'ArrowRight', previous: 'ArrowLeft' },
			{ orientation: 'vertical' as const, next: 'ArrowDown', previous: 'ArrowUp' },
		])('orientation: $orientation [cmp-140]', async ({ orientation, next, previous }) => {
			const fixture = await mount((host) => {
				host.orientation.set(orientation);
				host.items.set([
					{ id: 'first', tag: 'button' },
					{ id: 'input', tag: 'input', value: 'abcd' },
					{ id: 'last', tag: 'button' },
				]);
			});
			const input = field('input');
			focus(fixture, get('before'));
			await tab(fixture);
			expect(get('first')).toHaveFocus();

			await key(fixture, next);
			expect(input).toHaveFocus();
			expect(input.selectionStart).toBe(0);
			expect(input.selectionEnd).toBe(4);

			await key(fixture, 'ArrowRight');
			expect(input).toHaveFocus();
			await key(fixture, next);
			expect(get('last')).toHaveFocus();

			await key(fixture, previous);
			expect(input).toHaveFocus();
			await key(fixture, 'ArrowLeft');
			expect(input).toHaveFocus();
			await key(fixture, previous);
			expect(get('first')).toHaveFocus();
		});

		it('does not trap keyboard focus when disabled [cmp-141]', async () => {
			const fixture = await mount((host) => {
				host.orientation.set('horizontal');
				host.items.set([
					{ id: 'button', tag: 'button' },
					{ id: 'input', tag: 'input', value: 'abcd', disabled: true, focusableWhenDisabled: true },
				]);
			});
			focus(fixture, get('before'));
			await tab(fixture);
			expect(get('button')).toHaveFocus();
			await key(fixture, 'ArrowRight');
			expect(get('input')).toHaveFocus();

			await tab(fixture);
			expect(get('after')).toHaveFocus();
			await tab(fixture, true);
			expect(get('input')).toHaveFocus();
		});

		it('does not block vertical roving focus when disabled [cmp-142]', async () => {
			const fixture = await mount((host) => {
				host.orientation.set('vertical');
				host.items.set([
					{ id: 'button1', tag: 'button' },
					{ id: 'input', tag: 'input', value: 'abcd', disabled: true, focusableWhenDisabled: true },
					{ id: 'button2', tag: 'button' },
				]);
			});
			focus(fixture, get('button1'));
			expect(walk(fixture, ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp'])).toEqual([
				'input',
				'button2',
				'input',
				'button1',
			]);
		});
	});

	describe('items of a group inside the toolbar', () => {
		it('navigates direct ToggleGroup > Toggle children [cmp-147]', async () => {
			const fixture = await create(GroupedToolbar);
			await tab(fixture);
			expect(get('one')).toHaveFocus();
			expect(walk(fixture, ['ArrowRight', 'ArrowRight'])).toEqual(['two', 'three']);
		});

		it('skips disabled direct ToggleGroup > Toggle children [cmp-145]', async () => {
			const fixture = await create(GroupedToolbar, (host) => host.twoDisabled.set(true));
			expect(get('two')).toBeDisabled();
			await tab(fixture);
			expect(get('one')).toHaveFocus();
			press(fixture, get('one'), 'ArrowRight');
			expect(get('three')).toHaveFocus();
			expect(get('two')).not.toHaveAttribute('tabindex', '0');
		});

		it('skips a direct Toggle that becomes disabled at runtime [cmp-146]', async () => {
			const fixture = await create(GroupedToolbar);
			await tab(fixture);
			expect(get('one')).toHaveFocus();
			fixture.componentInstance.twoDisabled.set(true);
			await settle(fixture);
			press(fixture, get('one'), 'ArrowRight');
			expect(get('three')).toHaveFocus();
		});

		it('prevents composite keydowns from escaping [cmp-143, cmp-144]', async () => {
			const fixture = await create(GroupedToolbar);
			focus(fixture, get('one'));
			focus(fixture, get('portaled'));
			expect(press(fixture, get('portaled'), 'ArrowRight')).toBe(true);
			expect(focused()).toBe('portaled');
			expect(get('one')).toHaveAttribute('tabindex', '0');
		});
	});
});
