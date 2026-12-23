import { animate, AnimationBuilder, style, transition, trigger } from '@angular/animations';
import {
	Component,
	createComponent,
	Directive,
	EnvironmentInjector,
	inject,
	input,
	provideZonelessChangeDetection,
	signal,
	ViewEncapsulation,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By, createApplication } from '@angular/platform-browser';
import { provideAnimations, provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { cn } from 'cn';
import { fixed, keepClasses, MARK, provideClassMerge } from '../../../../../host-verify/src/keep';
@Directive({ selector: '[k]' })
class K {
	tone = input('p-4', { alias: 'k' });
	constructor() {
		keepClasses('m-1', { merge: cn });
		keepClasses(() => this.tone(), { merge: cn });
	}
}
@Directive({ selector: '[f]', host: { class: fixed('p-4') } })
class F {}
const t = [
	trigger('a', [
		transition(':enter', [style({ opacity: 0 }), animate(50, style({ opacity: 1 }))]),
		transition(':leave', [animate(50, style({ opacity: 0 }))]),
	]),
];
@Component({
	selector: 'x-iso',
	encapsulation: ViewEncapsulation.ExperimentalIsolatedShadowDom,
	imports: [K],
	template: `
		<b k class="p-2"></b>
	`,
})
class Iso {}
@Component({
	imports: [K, F, Iso],
	animations: t,
	template: `
		@if (on()) {
			<b id="x" @a k="p-8" f class="p-2" [class.p-3]="three()"></b>
		}
		<x-iso />
	`,
})
class Host {
	on = signal(true);
	three = signal(false);
	builder = inject(AnimationBuilder);
}
@Component({
	imports: [K, F],
	template: `
		<b id="x" k="p-8" f class="p-2"></b>
	`,
})
class Simple {}
const sorted = (e: Element | null) =>
	(e?.getAttribute('class') ?? '')
		.split(' ')
		.filter((c) => !c.startsWith('ng-'))
		.sort()
		.join(' ');
for (const [name, animations] of [
	['animations', provideAnimations],
	['noop', provideNoopAnimations],
	['async', provideAnimationsAsync],
] as const)
	for (const mode of ['patch', 'wrap', 'derive'] as const)
		it(`${name} ${mode}`, async () => {
			TestBed.configureTestingModule({
				providers: [provideZonelessChangeDetection(), animations(), provideClassMerge(cn, mode)],
			});
			const fx = TestBed.createComponent(Host);
			await fx.whenStable();
			const x = () => fx.nativeElement.querySelector('#x');
			expect(sorted(x())).toBe('m-1 p-2');
			expect(sorted(fx.nativeElement.querySelector('x-iso').shadowRoot.querySelector('b'))).toBe('m-1 p-2');
			expect(
				Object.keys(fx.debugElement.query(By.css('#x')).classes)
					.filter((c) => !c.startsWith('ng-'))
					.sort()
					.join(' '),
			).toBe('m-1 p-2');
			fx.componentInstance.three.set(true);
			await fx.whenStable();
			expect(sorted(x())).toBe('m-1 p-3');
			const player = fx.componentInstance.builder.build([animate(20, style({ opacity: 0.5 }))]).create(x());
			player.play();
			player.finish();
			player.destroy();
			fx.componentInstance.on.set(false);
			await fx.whenStable();
			await new Promise((r) => setTimeout(r, 150));
			expect(x()).toBeNull();
		});
it('two apps, one without animations', async () => {
	const a = await createApplication({ providers: [provideZonelessChangeDetection(), provideClassMerge(cn)] });
	const b = await createApplication({
		providers: [provideZonelessChangeDetection(), provideNoopAnimations(), provideClassMerge(cn)],
	});
	for (const app of [a, b]) {
		const c = createComponent(Simple, { environmentInjector: app.injector.get(EnvironmentInjector) });
		app.attachView(c.hostView);
		app.tick();
		expect(sorted(c.location.nativeElement.querySelector('#x'))).toBe('m-1 p-2');
	}
	a.destroy();
	const c = createComponent(Simple, { environmentInjector: b.injector.get(EnvironmentInjector) });
	b.attachView(c.hostView);
	b.tick();
	expect(sorted(c.location.nativeElement.querySelector('#x'))).toBe('m-1 p-2');
	b.destroy();
});
it('Angular still writes static classes in one setAttribute, before constructors, host first and template last', () => {
	expect(MARK).toBe(' ~hlm');
	const log: string[] = [];
	const raw = Element.prototype.setAttribute;
	@Directive({ selector: '[one]', host: { class: 'one' } })
	class One {
		constructor() {
			log.push('ctor one');
		}
	}
	@Directive({ selector: '[two]', hostDirectives: [One], host: { class: 'two' } })
	class Two {
		constructor() {
			log.push('ctor two');
		}
	}
	@Component({
		imports: [Two],
		template: `
			<b two class="tpl"></b>
		`,
	})
	class C {}
	TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
	Element.prototype.setAttribute = function (n: string, v: string) {
		if (n === 'class') log.push('class=' + v);
		raw.call(this, n, v);
	};
	try {
		TestBed.createComponent(C);
	} finally {
		Element.prototype.setAttribute = raw;
	}
	expect(log).toEqual(['class=one two tpl', 'ctor one', 'ctor two']);
});
