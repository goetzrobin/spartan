import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { BrnTabsImports } from '../index';
import { find, get, mount, settle, tabs } from './brn-tabs-testing.test';

function tabNamed(name: string): HTMLElement {
	const tab = tabs().find((candidate) => candidate.textContent.trim() === name);
	if (tab === undefined) throw new Error(`no tab named ${name}`);
	return tab;
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabsContent value="1"></div>
	`,
})
class Orphan {}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button type="button" data-testid="unmount" (click)="shadowedMounted.set(false)">unmount shadowed</button>
		<div brnTabs value="a">
			<div brnTabsList>
				<button brnTabsTrigger value="a">A</button>
				<button brnTabsTrigger value="b">B</button>
			</div>
			@if (shadowedMounted()) {
				<div brnTabsContent value="b" data-testid="shadowed"></div>
			}
			<div brnTabsContent value="b" data-testid="owner"></div>
		</div>
	`,
})
class Shadowed {
	public readonly shadowedMounted = signal(true);
}

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnTabs defaultValue="one">
			<div brnTabsList>
				<button brnTabsTrigger value="one">Tab one</button>
			</div>
			<ng-template brnTabsPresence="one"><div brnTabsContent data-testid="panel"></div></ng-template>
		</div>
	`,
})
class Indexed {}

const ENTER_STYLE = `
	.animation-test-panel.animation-test-panel {
		transition: opacity 1ms !important;
	}

	.animation-test-panel[data-starting-style],
	.animation-test-panel[data-ending-style] {
		opacity: 0;
	}
`;

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div>
			<div brnTabs defaultValue="one">
				<div brnTabsList>
					<button brnTabsTrigger value="one">One</button>
					<button brnTabsTrigger value="two">Two</button>
				</div>
				<ng-template brnTabsPresence="one"><div brnTabsContent>Panel one</div></ng-template>
				<ng-template brnTabsPresence="two">
					<div
						brnTabsContent
						class="animation-test-panel"
						data-testid="panel-two"
						(transitionend)="transitionFinished.set(true)"
						(transitionrun)="transitionRan.set(true)"
					>
						Panel two
					</div>
				</ng-template>
			</div>
		</div>
	`,
})
class Entering {
	public readonly transitionFinished = signal(false);
	public readonly transitionRan = signal(false);
}

const EXIT_STYLE = `
	@keyframes test-anim {
		to {
			opacity: 0;
		}
	}

	.animation-test-panel.animation-test-panel[data-ending-style] {
		animation: test-anim 100ms !important;
	}
`;

@Component({
	imports: [BrnTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div>
			<div brnTabs defaultValue="one">
				<div brnTabsList>
					<button brnTabsTrigger value="one">One</button>
					<button brnTabsTrigger value="two">Two</button>
				</div>
				<ng-template brnTabsPresence="one">
					<div brnTabsContent class="animation-test-panel" data-testid="panel-one">Panel one</div>
				</ng-template>
				<ng-template brnTabsPresence="two"><div brnTabsContent>Panel two</div></ng-template>
			</div>
		</div>
	`,
})
class Leaving {}

function addStyle(css: string): HTMLStyleElement {
	const style = document.createElement('style');
	style.textContent = css;
	document.head.append(style);
	return style;
}

describe('Base UI <Tabs.Panel />', () => {
	it('throws a descriptive error when rendered outside <Tabs.Root> [tab-45]', () => {
		expect(() => TestBed.createComponent(Orphan)).toThrow(
			'BrnTabs: the tabs content must be placed inside an element with brnTabs.',
		);
	});

	describe('panels sharing a value', () => {
		it('keeps the surviving registration when a shadowed panel unmounts [tab-46]', async () => {
			const fixture = await mount(Shadowed);
			const tabB = tabNamed('B');
			const owner = get('owner');

			expect(owner.id).not.toBe('');
			expect(tabB).toHaveAttribute('aria-controls', owner.id);

			await userEvent.click(get('unmount'));
			await settle(fixture);

			expect(find('shadowed')).toBe(null);
			expect(tabB).toHaveAttribute('aria-controls', owner.id);
		});
	});

	it('sets the panel index data attribute [tab-47]', async () => {
		await mount(Indexed);

		expect(get('panel')).toHaveAttribute('data-index', '0');
	});

	describe('animations', () => {
		const styles: HTMLStyleElement[] = [];

		afterEach(() => {
			for (const style of styles.splice(0)) style.remove();
		});

		it('triggers enter animation via data-starting-style when mounting [tab-49]', async () => {
			styles.push(addStyle(ENTER_STYLE));
			const fixture = await mount(Entering);

			expect(find('panel-two')).toBeNull();

			await userEvent.click(tabNamed('Two'));

			await vi.waitFor(() => {
				expect(fixture.componentInstance.transitionFinished()).toBe(true);
			});

			expect(fixture.componentInstance.transitionRan()).toBe(true);
			expect(find('panel-two')).not.toBeNull();
			await settle(fixture);
			expect(get('panel-two')).not.toHaveAttribute('data-starting-style');
			expect(getComputedStyle(get('panel-two')).opacity).toBe('1');
		});

		it('applies data-ending-style before unmount [tab-50]', async () => {
			styles.push(addStyle(EXIT_STYLE));
			const fixture = await mount(Leaving);

			expect(find('panel-one')).not.toBeNull();

			await userEvent.click(tabNamed('Two'));

			await vi.waitFor(() => {
				fixture.detectChanges();
				expect(find('panel-one')).toHaveAttribute('data-ending-style');
			});
			expect(get('panel-one').getAnimations().length).toBeGreaterThan(0);

			await vi.waitFor(() => {
				fixture.detectChanges();
				expect(find('panel-one')).toBeNull();
			});
		});
	});
});
