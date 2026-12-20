import { ChangeDetectionStrategy, Component, Directive, input, type OnChanges, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrnToastImports } from '../index';
import { injectBrnToastProvider } from './brn-toast-provider';
import { useToastClock } from './brn-toast-testing.test';

const onClose = vi.fn();
const observed = vi.fn();

@Directive({ selector: '[brnTestAddToastOnChange]' })
class AddToastOnChange implements OnChanges {
	private readonly _provider = injectBrnToastProvider('AddToastOnChange');
	public readonly active = input(false);
	public readonly count = input(1);

	ngOnChanges(): void {
		if (!this.active()) return;
		if (this.count() === 1) {
			this._provider.add({ id: 'toast', title: 'Toast', onClose });
			return;
		}
		this._provider.add({ id: 'first', title: 'First', timeout: 0 });
		this._provider.add({ id: 'second', title: 'Second', timeout: 0 });
	}
}

@Directive({ selector: '[brnTestObserveToastsOnChange]' })
class ObserveToastsOnChange implements OnChanges {
	private readonly _provider = injectBrnToastProvider('ObserveToastsOnChange');
	public readonly active = input(false);

	ngOnChanges(): void {
		if (!this.active()) return;
		observed(this._provider.placements().map((placement) => ({ id: placement.id, limited: placement.limited })));
	}
}

@Component({
	imports: [BrnToastImports, AddToastOnChange, ObserveToastsOnChange],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnToastProvider [timeout]="timeout()" [limit]="limit()">
			<span brnTestAddToastOnChange [active]="active()" [count]="count()"></span>
			<span brnTestObserveToastsOnChange [active]="observe()"></span>
		</div>
	`,
})
class ProviderSyncHost {
	public readonly timeout = signal(5000);
	public readonly limit = signal(3);
	public readonly active = signal(false);
	public readonly count = signal(1);
	public readonly observe = signal(false);
}

describe('BrnToast provider inputs', () => {
	beforeEach(() => {
		useToastClock();
		onClose.mockReset();
		observed.mockReset();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	async function render() {
		const fixture = TestBed.createComponent(ProviderSyncHost);
		fixture.autoDetectChanges();
		await fixture.whenStable();
		return fixture;
	}

	it('syncs a changed timeout before descendant layout effects [toast-41]', async () => {
		const fixture = await render();
		fixture.componentInstance.timeout.set(1000);
		fixture.componentInstance.active.set(true);
		fixture.detectChanges();

		await vi.advanceTimersByTimeAsync(999);
		expect(onClose).not.toHaveBeenCalled();
		await vi.advanceTimersByTimeAsync(2);
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('syncs a changed limit before descendant layout effects [toast-42]', async () => {
		const fixture = await render();
		fixture.componentInstance.count.set(2);
		fixture.componentInstance.limit.set(1);
		fixture.componentInstance.active.set(true);
		fixture.componentInstance.observe.set(true);
		fixture.detectChanges();

		expect(observed).toHaveBeenCalledWith([
			{ id: 'second', limited: false },
			{ id: 'first', limited: true },
		]);
	});
});
