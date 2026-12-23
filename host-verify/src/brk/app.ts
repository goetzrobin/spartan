import {
	ApplicationRef,
	ChangeDetectionStrategy,
	Component,
	createComponent,
	EnvironmentInjector,
	inject,
	signal,
} from '@angular/core';
import {
	CEmulated,
	CShadow,
	DA,
	DB,
	DChild,
	DDec,
	DFixed,
	DHost,
	DInit,
	DInternal,
	DLater,
	DParent,
	DRead,
	DThird,
} from '@dirs';
const tone = () => (globalThis as any).__tone ?? 'p-1';
@Component({
	selector: 'later-default',
	imports: [DLater],
	template: `
		<b id="laterDefault" dLater></b>
	`,
})
class LaterDefault {}
@Component({
	selector: 'later-onpush',
	imports: [DLater, DInternal],
	template: `
		<b id="laterOnPush" dLater></b>
		<b id="internal" dInternal></b>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class LaterOnPush {}
@Component({
	selector: 'app-root',
	imports: [
		LaterDefault,
		LaterOnPush,
		CEmulated,
		CShadow,
		DA,
		DB,
		DChild,
		DDec,
		DFixed,
		DHost,
		DInit,
		DParent,
		DRead,
		DThird,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<b id="init" dInit></b>
		<b id="decorator" [dDec]="s().b"></b>
		<later-default />
		<later-onpush />
		<b id="two" [dA]="s().a" [dB]="'p-2'"></b>
		<b id="hostDirective" [dA]="s().a" dHost="p-5"></b>
		<b id="inherit" [dParent]="s().a" dChild="p-3"></b>
		<b id="emptied" [dA]="s().empty" class="m-1"></b>
		<b id="emptiedPx" [dA]="s().empty" class="px-3"></b>
		<b id="dynThenFixed" [dA]="s().a" dFixed></b>
		<b id="sameStatic" [dA]="s().b" class="p-1"></b>
		<b id="sameProp" [dA]="s().b" [class.p-1]="true"></b>
		<b id="sameMap" [dA]="s().b" [class]="'p-1'"></b>
		<b id="noConsumer" [dA]="s().b"></b>
		<b id="conflict" [dA]="s().b" class="p-2"></b>
		<b id="third" dFixed dThird></b>
		<b id="read" class="m-1" dFixed dRead></b>
		<b id="i18n" i18n dFixed class="p-2">
			Hi
			<i id="i18nInner" dFixed class="p-2">you</i>
		</b>
		<svg><g id="svg" [dA]="s().b" class="m-1"></g></svg>
		<c-emulated id="emulated" class="p-2" />
		@if (browser) {
			<c-shadow id="shadow" class="p-2" />
		}
		@defer (on immediate; hydrate on interaction) {
			<div id="deferred">
				<b id="deferIn" [dA]="s().b" class="m-1"></b>
				<b id="deferFixed" dFixed class="p-2"></b>
			</div>
		}
	`,
})
export class App {
	browser = typeof (globalThis as any).window !== 'undefined' && !(globalThis as any).__noShadow;
	s = signal<{ a: string; b: string; empty: string | null }>({ a: 'p-1', b: tone(), empty: 'p-1' });
	app = inject(ApplicationRef);
	env = inject(EnvironmentInjector);
	constructor() {
		(globalThis as any).__cmp = this;
	}
	create() {
		const hostElement = document.createElement('c-emulated');
		hostElement.id = 'created';
		hostElement.className = 'p-2 keep';
		document.body.append(hostElement);
		this.app.attachView(createComponent(CEmulated, { environmentInjector: this.env, hostElement }).hostView);
		this.app.tick();
	}
}
