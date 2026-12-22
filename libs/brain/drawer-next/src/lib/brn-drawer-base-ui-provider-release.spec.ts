import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { cdp } from 'vitest/browser';
import { BrnDrawerImports, BrnDrawerProvider, type BrnDrawerVisualSource } from '../index';
import { settle } from './brn-drawer-testing.test';

@Component({
	imports: [BrnDrawerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDrawerProvider></div>
	`,
})
class ProviderHost {
	public readonly provider = viewChild.required(BrnDrawerProvider);
}

function closedAndRemoved(provider: BrnDrawerProvider): WeakRef<BrnDrawerVisualSource> {
	const drawer: BrnDrawerVisualSource = { visual: signal({ swipeProgress: 0, frontmostHeight: 0 }) };
	const report = provider.attachDrawer(drawer);
	report.opened();
	report.closed();
	report.hidden();
	return new WeakRef(drawer);
}

async function collectGarbage(): Promise<void> {
	for (let pass = 0; pass < 3; pass += 1) {
		await new Promise<void>((resolve) => {
			requestAnimationFrame(() => {
				resolve();
			});
		});
		await cdp().send('HeapProfiler.collectGarbage');
	}
}

describe('BrnDrawerProvider memory, from Base UI DrawerProvider.test.tsx', () => {
	it('releases closed drawers once they are removed [drw-51]', async () => {
		const fixture = TestBed.createComponent(ProviderHost);
		await settle(fixture);
		const provider = fixture.componentInstance.provider();
		const drawerRefs = Array.from({ length: 10 }, () => closedAndRemoved(provider));
		expect(drawerRefs).toHaveLength(10);

		await collectGarbage();

		expect(drawerRefs.filter((ref) => ref.deref() !== undefined)).toHaveLength(0);
	});
});
