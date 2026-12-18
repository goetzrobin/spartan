import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { BrnPopoverChangeDetails } from '@spartan-ng/brain/popover-next';
import { BrnMenuImports } from '../index';
import { createBrnMenuHandle } from './brn-menu-handle';
import { find, get } from './brn-menu-testing.test';

export type BrnMenuTriggerMode = 'contained' | 'detached';

@Component({
	imports: [BrnMenuImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div style="display: flex; gap: 40px; padding: 40px">
			@if (mode() === 'detached') {
				@for (n of numbers(); track n) {
					<button
						brnMenuTrigger
						[handle]="handle"
						[id]="'trigger-' + n"
						[attr.data-testid]="'trigger-' + n"
						[payload]="n"
						[openOnHover]="hoverable()"
						[delay]="50"
					>
						Trigger {{ n }}
					</button>
				}
			}
		</div>
		@if (rootMounted()) {
			<div
				brnMenu
				#menu="brnMenu"
				[handle]="mode() === 'detached' ? handle : undefined"
				[open]="open()"
				[triggerId]="triggerId()"
				[defaultOpen]="defaultOpen()"
				[defaultTriggerId]="defaultTriggerId()"
				side="bottom"
				align="start"
				(openChangeDetails)="onChangeDetails($event)"
			>
				<div style="display: flex; gap: 40px; padding: 40px">
					@if (mode() === 'contained') {
						@for (n of numbers(); track n) {
							<button brnMenuTrigger [id]="'trigger-' + n" [attr.data-testid]="'trigger-' + n" [payload]="n">
								Trigger {{ n }}
							</button>
						}
					}
				</div>
				<div brnMenuPopup *brnMenuPortal data-testid="popup">
					<div brnMenuItem data-testid="content">{{ menu.payload() ?? 'none' }}</div>
				</div>
			</div>
		}
		@if (late()) {
			<button brnMenuTrigger [handle]="handle" id="trigger-late" data-testid="trigger-late" [payload]="9">Late</button>
		}
		<button data-testid="open-1" (click)="open.set(true); triggerId.set('trigger-1')">Open Trigger 1</button>
		<button data-testid="open-2" (click)="open.set(true); triggerId.set('trigger-2')">Open Trigger 2</button>
		<button data-testid="close-externally" (click)="open.set(false)">Close externally</button>
	`,
})
export class BrnMenuHandleHost {
	public readonly mode = signal<BrnMenuTriggerMode>('detached');
	public readonly defaultOpen = signal(false);
	public readonly defaultTriggerId = signal<string | undefined>(undefined);
	public readonly handle = createBrnMenuHandle<number>();
	public readonly numbers = signal([1, 2]);
	public readonly rootMounted = signal(true);
	public readonly late = signal(false);
	public readonly hoverable = signal(false);
	public readonly open = signal<boolean | undefined>(undefined);
	public readonly triggerId = signal<string | null | undefined>(undefined);
	public readonly details: BrnPopoverChangeDetails[] = [];
	public readonly onChange = signal<(details: BrnPopoverChangeDetails) => void>(() => undefined);

	public onChangeDetails(details: BrnPopoverChangeDetails): void {
		this.details.push(details);
		this.onChange()(details);
	}
}

export function expectActiveTrigger(active: number | null, count = 2): void {
	const popupId = active === null ? null : get('popup').id;
	for (let number = 1; number <= count; number += 1) {
		const trigger = get(`trigger-${number}`);
		const isActive = number === active;
		expect(trigger.hasAttribute('data-popup-open')).toBe(isActive);
		expect(trigger.getAttribute('aria-expanded')).toBe(String(isActive));
		if (isActive) {
			expect(popupId).not.toBe('');
			expect(trigger.getAttribute('aria-controls')).toBe(popupId);
		} else {
			expect(trigger.hasAttribute('aria-controls')).toBe(false);
		}
	}
}

export const content = () => find('content')?.textContent?.trim() ?? null;
