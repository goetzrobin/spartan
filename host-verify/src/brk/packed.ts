import {
	Component,
	Directive,
	ElementRef,
	HostAttributeToken,
	inject,
	Input,
	input,
	signal,
	ViewEncapsulation,
} from '@angular/core';
import { cn } from 'cn';
import { changing, flags, keepClasses, MARK, provideClassMerge } from '../keep';
flags.raw = true;
const mode = (globalThis as any).__mode ?? 'wrap';
export const NAME = 'packed';
export const providers: any[] = [provideClassMerge(cn, mode)];
const classes = (s: any) => keepClasses(s, { merge: cn });
@Directive({ selector: '[dInit]', host: { '[class]': 'cls1()' } })
export class DInit {
	tone = 'p-1';
	ngOnInit() {
		this.tone = 'p-9';
	}
	cls1 = changing(() => this.tone);
}
@Directive({ selector: '[dDec]', host: { '[class]': 'cls2()' } })
export class DDec {
	@Input('dDec') tone = 'p-1';
	cls2 = changing(() => this.tone);
}
@Directive({ selector: '[dLater]', host: { '[class]': 'cls3()' } })
export class DLater {
	tone = 'p-1';
	reg = ((globalThis as any).__later ??= []).push(this);
	cls3 = changing(() => this.tone);
}
@Directive({ selector: '[dInternal]', host: { '[class]': 'cls4()' } })
export class DInternal {
	tone = signal('p-1');
	reg = ((globalThis as any).__internal ??= []).push(this);
	cls4 = changing(() => this.tone());
}
@Directive({ selector: '[dA]', host: { '[class]': 'cls5()' } })
export class DA {
	a = input<string | null>('p-1', { alias: 'dA' });
	cls5 = changing(() => this.a() ?? '');
}
@Directive({ selector: '[dB]', host: { '[class]': 'cls6()' } })
export class DB {
	b = input<string | null>('p-2', { alias: 'dB' });
	cls6 = changing(() => this.b());
}
@Directive({
	hostDirectives: [{ directive: DA, inputs: ['dA'] }],
	selector: '[dHost]',
	host: { '[class]': 'cls7()', class: 'p-4' + MARK },
})
export class DHost {
	c = input<string | null>('p-5', { alias: 'dHost' });
	cls7 = changing(() => this.c());
}
@Directive({ selector: '[dParentOnly]', host: { '[class]': 'cls8()' } })
export class DParent {
	p = input<string | null>('p-1', { alias: 'dParent' });
	cls8 = changing(() => this.p());
}
@Directive({ selector: '[dFixed]', host: { class: 'p-6' + MARK } })
export class DFixed {}
@Directive({ selector: '[dThird]', host: { class: 'p-7' } })
export class DThird {}
@Directive({ selector: '[dRead]' })
export class DRead {
	token = inject(new HostAttributeToken('class'), { optional: true });
	el = inject(ElementRef).nativeElement.setAttribute('data-token', this.token ?? 'null');
	constructor() {
		classes('p-6');
	}
}
@Directive({ selector: '[dChild]', host: { '[class]': 'cls9()' } })
export class DChild extends DParent {
	q = input<string | null>('p-3', { alias: 'dChild' });
	cls9 = changing(() => this.q());
}
@Component({
	selector: 'c-shadow',
	host: { class: 'p-4' + MARK },
	encapsulation: ViewEncapsulation.ShadowDom,
	styles: ':host { display: block } b { color: red }',
	imports: [DFixed],
	template: '<b class="inner p-2" dFixed>x</b>',
})
export class CShadow {}
@Component({
	selector: 'c-emulated',
	host: { class: 'p-4' + MARK },
	encapsulation: ViewEncapsulation.Emulated,
	styles: ':host { display: block } b { color: red }',
	imports: [DFixed],
	template: '<b class="inner p-2" dFixed>x</b>',
})
export class CEmulated {}
