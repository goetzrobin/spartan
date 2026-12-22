import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { type BrnSelectHighlightDetails, BrnSelectImports } from '../index';
import { accessible, find, focused, get, settle, until } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSelect
			[open]="open()"
			[disabled]="lock() === 'disabled'"
			[readOnly]="lock() === 'readOnly'"
			[alignItemWithTrigger]="false"
			(itemHighlighted)="highlights.push($event)"
			(valueChange)="changes.push($event)"
		>
			<button brnSelectTrigger data-testid="trigger"><brn-select-value /></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup" [class.exit]="animated()">
				@for (item of ['a', 'b', 'c']; track item) {
					<div brnSelectItem [value]="item" [attr.data-testid]="item">{{ item }}</div>
				}
			</div>
		</div>
	`,
})
class ReportsHost {
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly lock = signal<'none' | 'disabled' | 'readOnly'>('none');
	public readonly animated = signal(false);
	public readonly highlights: BrnSelectHighlightDetails[] = [];
	public readonly changes: unknown[] = [];
}

const EXIT_ANIMATION = `
	@keyframes select-test-exit { to { opacity: 0; } }
	.exit[data-ending-style] { animation: select-test-exit 10s !important; }
`;

type Fixture = ComponentFixture<ReportsHost>;

async function render(setup: (host: ReportsHost) => void = () => undefined): Promise<Fixture> {
	const fixture = TestBed.createComponent(ReportsHost);
	setup(fixture.componentInstance);
	await settle(fixture);
	return fixture;
}

async function openOnTheFirstItem(fixture: Fixture): Promise<void> {
	get('trigger').focus();
	await userEvent.keyboard('{ArrowDown}');
	await until(fixture, () => expect(focused()).toBe('a'));
}

describe('<Select.Root /> what the root reports', () => {
	it('reports the highlighted value and index with the reason for each change [sel-342]', async () => {
		const fixture = await render();
		await openOnTheFirstItem(fixture);

		await userEvent.keyboard('{ArrowDown}');
		await userEvent.hover(get('c'));
		await until(fixture, () => expect(get('c').hasAttribute('data-highlighted')).toBe(true));
		await userEvent.unhover(get('c'));
		await until(fixture, () => expect(get('c').hasAttribute('data-highlighted')).toBe(false));
		await userEvent.keyboard('{ArrowUp}');
		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(accessible('listbox')).toBeNull());

		const { highlights } = fixture.componentInstance;
		expect(highlights.map(({ value, reason, index }) => [value, reason, index])).toEqual([
			['a', 'none', 0],
			['b', 'keyboard', 1],
			['c', 'pointer', 2],
			[undefined, 'pointer', -1],
			['c', 'keyboard', 2],
			[undefined, 'none', -1],
		]);
	});

	it('keeps the highlight on the item while the popup animates out [sel-355]', async ({ onTestFinished }) => {
		const style = document.createElement('style');
		style.textContent = EXIT_ANIMATION;
		document.head.append(style);
		onTestFinished(() => style.remove());
		const fixture = await render((host) => host.animated.set(true));
		await openOnTheFirstItem(fixture);
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(focused()).toBe('b'));

		await userEvent.keyboard('{Escape}');
		await until(fixture, () => expect(get('popup').hasAttribute('data-ending-style')).toBe(true));
		expect(get('b').hasAttribute('data-highlighted')).toBe(true);

		const moved = { bubbles: true, movementX: 1, movementY: 1 };
		get('a').dispatchEvent(new PointerEvent('pointermove', { ...moved, pointerType: 'mouse' }));
		get('a').dispatchEvent(new MouseEvent('mousemove', moved));
		await settle(fixture);
		expect(find('b')?.hasAttribute('data-highlighted')).toBe(true);
		expect(find('a')?.hasAttribute('data-highlighted')).toBe(false);
	});

	it.each(['disabled', 'readOnly'] as const)(
		'does not commit item selection when root is %s and forced open [sel-220]',
		async (lock) => {
			const fixture = await render((host) => {
				host.open.set(true);
				host.lock.set(lock);
			});
			await until(fixture, () => expect(get('b').checkVisibility()).toBe(true));

			await userEvent.click(get('b'), { force: true });
			await settle(fixture);

			expect(fixture.componentInstance.changes).toEqual([]);
			expect(get('b').hasAttribute('data-selected')).toBe(false);
		},
	);
});
