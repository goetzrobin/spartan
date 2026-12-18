import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BrnDrawerImports } from '../index';
import { addStyles, allowMotion, firePointer, need, settle } from './brn-drawer-testing.test';

const FIXED_HEIGHT_STYLES = `
	@keyframes test-drawer-exit { to { opacity: 0; } }
	.animation-test-parent-popup { height: var(--drawer-height, auto); overflow: hidden; transition: height 100ms linear; }
	.animation-test-parent-popup[data-nested-drawer-open] { height: var(--drawer-frontmost-height, var(--drawer-height)); }
	.animation-test-parent-content { display: block; height: 160px; }
	.animation-test-child-content { display: block; height: 64px; }
	.animation-test-child-popup[data-ending-style] { animation: test-drawer-exit 100ms; }
`;

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" [modal]="false">
			<div brnDrawerViewport *brnDrawerPortal>
				<div
					brnDrawerPopup
					class="animation-test-parent-popup"
					data-testid="parent-popup"
					[style.height.px]="parentHeight()"
					style="position: fixed; top: 0; left: 0; width: 300px"
				>
					<div class="animation-test-parent-content"></div>
					<div brnDrawer [modal]="false" [defaultOpen]="childOpen()" [keepMounted]="keepChild()">
						<button brnDrawerTrigger data-testid="open-child">Open nested drawer</button>
						<div brnDrawerViewport *brnDrawerPortal>
							<div brnDrawerPopup class="animation-test-child-popup" data-testid="child-popup" [style]="childStyle()">
								<div class="animation-test-child-content"></div>
								<button brnDrawerClose data-testid="close-child">Close nested drawer</button>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class NestedSizeHost {
	public readonly parentHeight = input<number | null>(null);
	public readonly childOpen = input(false);
	public readonly keepChild = input(false);
	public readonly childStyle = input('position: fixed; top: 300px; left: 0; width: 300px');
}

interface Mutation {
	readonly hasNested: boolean;
	readonly drawerHeight: string;
}

function recordMutations(popup: HTMLElement): { readonly mutations: Mutation[]; stop(): void } {
	const mutations: Mutation[] = [];
	const observer = new MutationObserver(() => {
		mutations.push({
			hasNested: popup.hasAttribute('data-nested-drawer-open'),
			drawerHeight: popup.style.getPropertyValue('--drawer-height'),
		});
	});
	observer.observe(popup, { attributeFilter: ['data-nested-drawer-open', 'style'], attributes: true });
	return { mutations, stop: () => observer.disconnect() };
}

async function host(inputs: Record<string, unknown>) {
	const fixture = TestBed.createComponent(NestedSizeHost);
	for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
	await settle(fixture);
	return fixture;
}

describe('BrnDrawer popup size and nested drawers, from Base UI DrawerPopup.test.tsx', () => {
	const restores: (() => void)[] = [];
	afterEach(() => {
		for (const restore of restores.splice(0)) restore();
	});

	it('keeps the last measured popup height while nested content stretches it [drw-61]', async () => {
		const fixture = await host({ parentHeight: 100, childOpen: true });
		const parentPopup = need('parent-popup');
		await vi.waitFor(() => expect(parentPopup.style.getPropertyValue('--drawer-height')).toBe('100px'));

		fixture.componentRef.setInput('parentHeight', 150);
		await settle(fixture);
		await settle(fixture);

		expect(parentPopup.offsetHeight).toBe(150);
		expect(parentPopup.style.getPropertyValue('--drawer-height')).toBe('100px');
	});

	it('includes border size in frontmost height CSS variable for nested drawers [drw-63]', async () => {
		await host({
			childOpen: true,
			childStyle:
				'position: fixed; top: 300px; height: 100px; border-top: 2px solid transparent; border-bottom: 2px solid transparent',
		});
		const parentPopup = need('parent-popup');
		const childPopup = need('child-popup');
		await vi.waitFor(() =>
			expect(parentPopup.style.getPropertyValue('--drawer-frontmost-height')).toBe(`${childPopup.offsetHeight}px`),
		);
		expect(childPopup.offsetHeight).toBeGreaterThan(childPopup.scrollHeight);
	});

	it('clears parent nested drawer state as soon as a nested drawer closes [drw-67]', async () => {
		const fixture = await host({ keepChild: true });
		const parentPopup = need('parent-popup');
		expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
		expect(parentPopup).not.toHaveAttribute('data-nested-drawer-open');

		need('open-child').click();
		await settle(fixture);
		expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1');
		expect(parentPopup).toHaveAttribute('data-nested-drawer-open', '');
		const childPopup = need('child-popup');

		need('close-child').click();
		await settle(fixture);
		expect(childPopup).toBeInTheDocument();
		expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
		expect(parentPopup).not.toHaveAttribute('data-nested-drawer-open');
	});

	it('clears parent nested drawer state when a nested drawer starts closing before unmount [drw-68]', async () => {
		restores.push(allowMotion(), addStyles(FIXED_HEIGHT_STYLES));
		const fixture = await host({ childOpen: true });
		const parentPopup = need('parent-popup');
		await vi.waitFor(() => expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('1'));
		expect(parentPopup).toHaveAttribute('data-nested-drawer-open', '');

		need('close-child').click();
		fixture.detectChanges();
		await vi.waitFor(() => expect(need('child-popup')).toHaveAttribute('data-ending-style'));
		expect(parentPopup.style.getPropertyValue('--nested-drawers')).toBe('0');
		expect(parentPopup).not.toHaveAttribute('data-nested-drawer-open');
		await vi.waitFor(() => expect(document.querySelector('[data-testid="child-popup"]')).toBeNull());
	});

	it('keeps a fixed height applied while a nested drawer closes [drw-69]', async () => {
		restores.push(allowMotion(), addStyles(FIXED_HEIGHT_STYLES));
		const fixture = await host({});
		const parentPopup = need('parent-popup');
		need('open-child').click();
		await settle(fixture);
		await vi.waitFor(() => expect(parentPopup).toHaveAttribute('data-nested-drawer-open', ''));
		await vi.waitFor(() => expect(parentPopup.style.getPropertyValue('--drawer-height')).not.toBe(''));

		const recorder = recordMutations(parentPopup);
		need('close-child').click();
		fixture.detectChanges();
		await vi.waitFor(() => expect(need('child-popup')).toHaveAttribute('data-ending-style'));
		await vi.waitFor(() => expect(parentPopup).not.toHaveAttribute('data-nested-drawer-open'));
		await vi.waitFor(() => expect(parentPopup.style.getPropertyValue('--drawer-height')).not.toBe(''));
		await vi.waitFor(() =>
			expect(recorder.mutations.some((mutation) => !mutation.hasNested && mutation.drawerHeight !== '')).toBe(true),
		);
		recorder.stop();
		await vi.waitFor(() => expect(document.querySelector('[data-testid="child-popup"]')).toBeNull());
	});

	it('restores a fixed height before nested state when reopening a nested drawer [drw-70]', async () => {
		restores.push(allowMotion(), addStyles(FIXED_HEIGHT_STYLES));
		const fixture = await host({});
		const parentPopup = need('parent-popup');
		need('open-child').click();
		await settle(fixture);
		await vi.waitFor(() => expect(parentPopup).toHaveAttribute('data-nested-drawer-open', ''));
		need('close-child').click();
		await settle(fixture);
		await vi.waitFor(() => expect(parentPopup).not.toHaveAttribute('data-nested-drawer-open'));
		await vi.waitFor(() => expect(document.querySelector('[data-testid="child-popup"]')).toBeNull());

		const recorder = recordMutations(parentPopup);
		need('open-child').click();
		await settle(fixture);
		await vi.waitFor(() => expect(parentPopup).toHaveAttribute('data-nested-drawer-open', ''));
		await vi.waitFor(() =>
			expect(recorder.mutations.find((mutation) => mutation.hasNested)?.drawerHeight).not.toBe(''),
		);
		recorder.stop();
	});
});

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawer [open]="true" [modal]="false">
			<div brnDrawerViewport *brnDrawerPortal>
				<div brnDrawerPopup data-testid="parent-popup" style="position: fixed; top: 0; left: 0; width: 300px">
					<div brnDrawer [open]="true" [modal]="false">
						<div brnDrawerViewport *brnDrawerPortal>
							<div
								brnDrawerPopup
								data-testid="child-popup"
								style="position: fixed; top: 100px; left: 0; width: 300px; height: 200px"
							>
								Child
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`,
})
class NestedSwipeHost {
	public readonly unused = signal(null);
}

describe('BrnDrawer nested swiping, from Base UI DrawerViewport.test.tsx', () => {
	async function pressChild() {
		const fixture = TestBed.createComponent(NestedSwipeHost);
		await settle(fixture);
		const child = need('child-popup');
		const move = async (y: number, time: number) => {
			firePointer(child, { type: 'move', x: 20, y: 150 + y, time });
			await settle(fixture);
		};
		firePointer(child, { type: 'down', x: 20, y: 150, time: 10 });
		await settle(fixture);
		return { parentPopup: need('parent-popup'), move };
	}

	it('does not mark nested drawers as swiping until movement passes the threshold [drw-130]', async () => {
		const { parentPopup, move } = await pressChild();
		expect(parentPopup).not.toHaveAttribute('data-nested-drawer-swiping');
		await move(5, 20);
		expect(parentPopup).not.toHaveAttribute('data-nested-drawer-swiping');
		await move(20, 30);
		expect(parentPopup).toHaveAttribute('data-nested-drawer-swiping', '');
	});

	it('clears nested swiping when a nested drawer swipe is reversed before release [drw-131]', async () => {
		const { parentPopup, move } = await pressChild();
		await move(5, 20);
		await move(20, 30);
		expect(parentPopup).toHaveAttribute('data-nested-drawer-swiping', '');
		await move(0, 40);
		expect(parentPopup).not.toHaveAttribute('data-nested-drawer-swiping');
		expect(parentPopup.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
	});
});
