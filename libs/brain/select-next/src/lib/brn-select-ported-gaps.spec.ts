import { afterRenderEffect, ChangeDetectionStrategy, Component, ElementRef, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { userEvent } from 'vitest/browser';
import { BrnSelectImports } from '../index';
import { focused, get, settle, until, wait } from './brn-select-testing.test';

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [defaultOpen]="true" (openChange)="heard.push($event)" (openChangeDetails)="refuse($event)">
			<button brnSelectTrigger data-testid="trigger">Open</button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup"><div brnSelectItem value="a">a</div></div>
		</div>
	`,
})
class CanceledCloseHost {
	public readonly heard: boolean[] = [];
	public readonly asked: boolean[] = [];

	protected refuse(details: BrnPopoverChangeDetails): void {
		this.asked.push(details.open);
		if (!details.open) details.cancel();
	}
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<style>
			@keyframes brn-test-indicator-exit {
				to {
					opacity: 0;
				}
			}
			[data-testid='indicator'][data-ending-style] {
				animation: brn-test-indicator-exit 100ms !important;
			}
		</style>
		<div brnSelect [value]="value()" [open]="true">
			<button brnSelectTrigger>Pick</button>
			<div brnSelectPopup *brnSelectPortal>
				<div brnSelectItem value="a">
					a
					<ng-template brnSelectItemIndicatorPresence brnSelectItemIndicatorPresenceKeepMounted>
						<span brnSelectItemIndicator data-testid="indicator"></span>
					</ng-template>
				</div>
				<div brnSelectItem value="b">b</div>
			</div>
		</div>
	`,
})
class IndicatorHost {
	public readonly value = signal('a');
}

@Component({
	imports: [BrnSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="enable" (click)="disabled.set(false)">enable</button>
		<div brnSelect [disabled]="disabled()"><button brnSelectTrigger data-testid="trigger" #trigger>Pick</button></div>
	`,
})
class EnabledInEffectHost {
	private readonly _trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
	public readonly disabled = signal(true);
	public readonly seen: { disabled: boolean; tabIndex: number }[] = [];

	constructor() {
		// effect: the trace is about an app whose own effect runs after the select was enabled
		afterRenderEffect(() => {
			if (this.disabled()) return;
			const trigger = this._trigger().nativeElement;
			this.seen.push({ disabled: trigger.disabled, tabIndex: trigger.tabIndex });
			trigger.focus();
		});
	}
}

@Component({
	imports: [BrnSelectImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnSelect [formControl]="control">
			<button brnSelectTrigger data-testid="trigger"><brn-select-value placeholder="Pick" /></button>
			<div brnSelectPopup *brnSelectPortal data-testid="popup">
				<div brnSelectList data-testid="list"><div brnSelectItem value="apple">Apple</div></div>
			</div>
		</div>
		<button data-testid="after">After</button>
	`,
})
class FormHost {
	public readonly control = new FormControl<string | null>(null);
}

describe('open select traces on the rewrite', () => {
	it('does not notify openChange of a close that openChangeDetails cancels [sel-354]', async () => {
		const fixture = TestBed.createComponent(CanceledCloseHost);
		await until(fixture, () => expect(get('popup').checkVisibility()).toBe(true));
		await userEvent.keyboard('{Escape}');
		await wait(50);
		await settle(fixture);

		expect(fixture.componentInstance.asked).toEqual([false]);
		expect(fixture.componentInstance.heard).toEqual([]);
		expect(get('popup').checkVisibility()).toBe(true);
	});

	it('marks its exit transition while the item is deselected [sel-554]', async () => {
		const fixture = TestBed.createComponent(IndicatorHost);
		await settle(fixture);
		const indicator = get('indicator');
		await until(fixture, () => expect(indicator.hasAttribute('data-starting-style')).toBe(false));
		expect(indicator.hasAttribute('data-ending-style')).toBe(false);

		fixture.componentInstance.value.set('b');
		await until(fixture, () => expect(indicator.hasAttribute('data-ending-style')).toBe(true));
		await until(fixture, () => expect(indicator.hasAttribute('data-ending-style')).toBe(false));
	});

	it('enables the trigger before an afterRenderEffect of the parent runs [sel-559]', async () => {
		const fixture = TestBed.createComponent(EnabledInEffectHost);
		await settle(fixture);
		expect((get('trigger') as HTMLButtonElement).disabled).toBe(true);
		await userEvent.click(get('enable'));
		await settle(fixture);

		expect(fixture.componentInstance.seen).toEqual([{ disabled: false, tabIndex: 0 }]);
		expect(focused()).toBe('trigger');
	});

	it('writes a value from the form control to the trigger [selng-1]', async () => {
		const fixture = TestBed.createComponent(FormHost);
		await settle(fixture);
		expect(get('trigger').textContent?.trim()).toBe('Pick');
		fixture.componentInstance.control.setValue('apple');
		await settle(fixture);

		expect(get('trigger').textContent?.trim()).toBe('apple');
	});

	it('marks the control as touched when the focus leaves the list [nglb-16]', async () => {
		const fixture = TestBed.createComponent(FormHost);
		await settle(fixture);
		get('trigger').focus();
		await userEvent.keyboard('{ArrowDown}');
		await until(fixture, () => expect(get('list').contains(document.activeElement)).toBe(true));
		expect(fixture.componentInstance.control.touched).toBe(false);
		await userEvent.keyboard('{Tab}');
		await until(fixture, () => expect(fixture.componentInstance.control.touched).toBe(true));
	});
});
