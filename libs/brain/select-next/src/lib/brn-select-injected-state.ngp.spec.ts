import { ChangeDetectionStrategy, Component, Directive, inject, isSignal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSelectImports, BrnSelectStore } from '../index';
import { settle } from './brn-select-testing.test';

@Directive({ selector: '[brnTestCapture]' })
class CaptureState {
	public readonly store = inject(BrnSelectStore);
}

@Component({
	imports: [BrnSelectImports, CaptureState],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [disabled]="disabled()">
			<button brnSelectTrigger brnTestCapture data-testid="trigger">Open</button>
		</div>
	`,
})
class StateHost {
	public readonly disabled = signal(true);
}

describe('ng-primitives select › the state a part injects', () => {
	it('should expose a read-only view of the disabled state on the injected state [ngsel-78]', async () => {
		const fixture = TestBed.createComponent(StateHost);
		await settle(fixture);
		const { store } = fixture.debugElement
			.query((node) => node.providerTokens.includes(CaptureState))
			.injector.get(CaptureState);
		const disabled = store.control.disabled;

		expect(isSignal(disabled)).toBe(true);
		expect('set' in disabled).toBe(false);
		expect(disabled()).toBe(true);

		fixture.componentInstance.disabled.set(false);
		await settle(fixture);

		expect(disabled()).toBe(false);
	});
});
