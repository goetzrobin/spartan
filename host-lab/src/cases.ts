import { NgClass } from '@angular/common';
import {
	ChangeDetectionStrategy,
	Component,
	Directive,
	input,
	provideZonelessChangeDetection,
	signal,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, Router, RouterLink, RouterLinkActive, RouterOutlet, withHashLocation } from '@angular/router';
import { A, B, NAME, Outer, providers, V } from '@variant';

@Directive({ selector: '[brain]', host: { '[class]': 'on()' } })
class Brain {
	public readonly on = input('p-8', { alias: 'brain' });
}
@Component({ template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class Page {}

@Component({
	selector: 'app-root',
	imports: [A, B, V, Outer, Brain, NgClass, RouterLink, RouterLinkActive, RouterOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	styles: '@keyframes k { from { opacity: 0.9 } } .enter { animation: k 150ms }',
	template: `
		<b id="static" cA class="m-1 p-2"></b>
		<b id="map" cA [class]="on() ? 'p-2' : ''"></b>
		<b id="prop" cA [class.p-2]="on()"></b>
		<b id="propStatic" cA class="p-2" [class.p-3]="on()"></b>
		<b id="ngClass" cA [ngClass]="{ 'p-2': on() }"></b>
		<a id="rla" cA routerLink="/x" routerLinkActive="p-2"></a>
		<b id="two" cA cB></b>
		<b id="outer" cOuter></b>
		<b id="outerConsumer" cOuter class="p-2"></b>
		<b id="outside" cA class="m-1"></b>
		<b id="replace" cA class="m-1"></b>
		<b id="dynamic" [cV]="on() ? 'p-8' : 'p-4'" class="m-1"></b>
		<b id="dynamicConsumer" [cV]="on() ? 'p-8' : 'p-4'" class="p-2"></b>
		<b id="mapOrder" cA [class]="'p-2 p-9'"></b>
		<b id="brain" cA [brain]="'p-8'" [class.p-2]="on()"></b>
		<b id="brainFirst" cA [brain]="'p-8'" [class.p-2]="!on()"></b>
		<b id="partial" cA class="px-2"></b>
		<svg><g id="svg" cA class="p-2"></g></svg>
		@for (i of [0, 1, 2]; track i) {
			<b id="loop{{ i }}" cA class="p-2" [class.p-3]="on() && i === 2"></b>
		}
		@if (show()) {
			<b id="enter" cA animate.enter="enter p-2"></b>
		}
		<router-outlet />
	`,
})
class Cases {
	public readonly on = signal(false);
	public readonly show = signal(false);
	constructor(public readonly router: Router) {
		(globalThis as any).__cases = this;
	}
}
(globalThis as any).__name = NAME;
bootstrapApplication(Cases, {
	providers: [
		provideZonelessChangeDetection(),
		provideRouter(
			[
				{ path: 'x', component: Page },
				{ path: '**', component: Page },
			],
			withHashLocation(),
		),
		...providers,
	],
}).then(() => ((globalThis as any).__ready = true));
