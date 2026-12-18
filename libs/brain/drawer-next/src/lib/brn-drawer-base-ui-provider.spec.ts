import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDrawerImports, BrnDrawerProvider, type BrnDrawerVisual, type BrnDrawerVisualSource } from '../index';
import { need, settle } from './brn-drawer-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawerProvider>
			<div brnDrawerIndentBackground data-testid="background"></div>
			<div brnDrawerIndent data-testid="indent">
				<div brnDrawer [open]="firstOpen()">First drawer</div>
			</div>
			@if (showSecond()) {
				<div brnDrawer [open]="secondOpen()">Second drawer</div>
			}
		</div>
	`,
})
class MultipleDrawersHost {
	public readonly firstOpen = signal(false);
	public readonly secondOpen = signal(false);
	public readonly showSecond = signal(true);
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawerProvider>
			<div brnDrawerIndentBackground data-testid="background"></div>
			<div brnDrawerIndent data-testid="indent"></div>
		</div>
	`,
})
class ManualHost {
	public readonly provider = viewChild.required(BrnDrawerProvider);
	public readonly manualVisual = signal<BrnDrawerVisual>({ swipeProgress: 0, frontmostHeight: 0 });
	public readonly manualDrawer: BrnDrawerVisualSource = { visual: this.manualVisual };
	public readonly missingDrawer: BrnDrawerVisualSource = { visual: signal({ swipeProgress: 0, frontmostHeight: 0 }) };
}

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawerIndent data-testid="indent"></div>
		<div brnDrawerIndentBackground data-testid="background"></div>
	`,
})
class NoProviderHost {}

describe('BrnDrawerProvider, from Base UI DrawerProvider.test.tsx', () => {
	it('stays active until every open drawer is closed or removed [drw-49]', async () => {
		const fixture = TestBed.createComponent(MultipleDrawersHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		const background = need('background');
		expect(background).toHaveAttribute('data-inactive', '');

		host.firstOpen.set(true);
		await settle(fixture);
		expect(background).toHaveAttribute('data-active', '');

		host.firstOpen.set(false);
		host.secondOpen.set(true);
		await settle(fixture);
		expect(background).toHaveAttribute('data-active', '');

		host.showSecond.set(false);
		await settle(fixture);
		expect(background).toHaveAttribute('data-inactive', '');
	});

	it('ignores redundant registry updates without disturbing active state [drw-50]', async () => {
		const fixture = TestBed.createComponent(ManualHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		const background = need('background');
		const provider = host.provider();

		provider.drawerChanged({ type: 'nested-drawer-opened', child: host.manualDrawer });
		await settle(fixture);
		expect(background).toHaveAttribute('data-active', '');

		provider.drawerChanged({ type: 'nested-drawer-opened', child: host.manualDrawer });
		provider.drawerChanged({ type: 'nested-drawer-closed', child: host.missingDrawer });
		await settle(fixture);
		expect(background).toHaveAttribute('data-active', '');

		provider.drawerChanged({ type: 'nested-drawer-closed', child: host.manualDrawer });
		await settle(fixture);
		expect(background).toHaveAttribute('data-inactive', '');

		provider.drawerChanged({ type: 'nested-drawer-closed', child: host.manualDrawer });
		provider.drawerChanged({ type: 'nested-drawer-closed', child: host.manualDrawer });
		await settle(fixture);
		expect(background).toHaveAttribute('data-inactive', '');
	});

	it('synchronizes and restores visual state on Drawer.Indent [drw-52]', async () => {
		const fixture = TestBed.createComponent(ManualHost);
		const host = fixture.componentInstance;
		await settle(fixture);
		const indent = need('indent');
		host.provider().drawerChanged({ type: 'nested-drawer-opened', child: host.manualDrawer });

		host.manualVisual.set({ swipeProgress: 0.5, frontmostHeight: 120 });
		await settle(fixture);
		expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0.5');
		expect(indent.style.getPropertyValue('--drawer-height')).toBe('120px');

		host.manualVisual.set({ swipeProgress: 0, frontmostHeight: 120 });
		await settle(fixture);
		expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
		expect(indent.style.getPropertyValue('--drawer-height')).toBe('120px');

		host.manualVisual.set({ swipeProgress: 0, frontmostHeight: 0 });
		await settle(fixture);
		expect(indent.style.getPropertyValue('--drawer-height')).toBe('');

		host.manualVisual.set({ swipeProgress: Number.NaN, frontmostHeight: Infinity });
		await settle(fixture);
		expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
		expect(indent.style.getPropertyValue('--drawer-height')).toBe('');

		host.manualVisual.set({ swipeProgress: 0.5, frontmostHeight: 120 });
		host.provider().drawerChanged({ type: 'nested-drawer-closed', child: host.manualDrawer });
		await settle(fixture);
		expect(indent.style.getPropertyValue('--drawer-swipe-progress')).toBe('0');
		expect(indent.style.getPropertyValue('--drawer-height')).toBe('');
	});

	it('allows indent parts to render without a provider [drw-53]', async () => {
		const fixture = TestBed.createComponent(NoProviderHost);
		await settle(fixture);
		expect(need('indent')).toHaveAttribute('data-inactive', '');
		expect(need('background')).toHaveAttribute('data-inactive', '');
	});
});

describe('BrnDrawerIndent and BrnDrawerIndentBackground, from Base UI', () => {
	it('sets data-active when any drawer is open [drw-72, drw-73]', async () => {
		const fixture = TestBed.createComponent(MultipleDrawersHost);
		await settle(fixture);
		expect(need('indent')).toHaveAttribute('data-inactive', '');
		expect(need('indent')).not.toHaveAttribute('data-active');
		expect(need('background')).toHaveAttribute('data-inactive', '');

		fixture.componentInstance.firstOpen.set(true);
		await settle(fixture);
		expect(need('indent')).toHaveAttribute('data-active', '');
		expect(need('indent')).not.toHaveAttribute('data-inactive');
		expect(need('background')).toHaveAttribute('data-active', '');
		expect(need('background')).not.toHaveAttribute('data-inactive');
	});
});
