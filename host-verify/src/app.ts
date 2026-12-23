import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { HBtn, HCard, HContent, HTitle } from '@variant';

/** `static`: 3 of 4 elements never change; `dynamic`: every element has signal inputs and a [class.x]. */
@Component({
	selector: 'app-root',
	imports: [HCard, HTitle, HContent, HBtn],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@for (i of statics(); track i) {
			<div hCard class="p-2">
				<div hTitle class="text-lg">t</div>
				<div hContent></div>
				<div hContent class="px-2" [class.px-6]="on()"></div>
			</div>
		}
		@for (i of dynamics(); track i) {
			<button hBtn class="w-full" [variant]="on() ? 'outline' : 'default'" [class.h-12]="on()">b</button>
		}
	`,
})
export class App {
	public readonly statics = signal<number[]>([]);
	public readonly dynamics = signal<number[]>([]);
	public readonly on = signal(false);
	constructor() {
		(globalThis as any).__app = this;
		const initial = (globalThis as any).__initial;
		if (initial) {
			this.statics.set(initial.statics);
			this.dynamics.set(initial.dynamics);
		}
	}
}
