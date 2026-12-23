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
import { keepClasses, MARK, provideClassMerge } from '../keep';
const mode = (globalThis as any).__mode ?? 'wrap';
export const NAME = 'mixed';
export const providers: any[] = [provideClassMerge(cn, mode)];
const classes = (s: any) => keepClasses(s, { merge: cn });
@Directive({ selector: '[dInit]' })
export class DInit {
	tone = 'p-1';
	ngOnInit() {
		this.tone = 'p-9';
	}
	constructor() {
		classes(() => this.tone);
	}
}
@Directive({ selector: '[dDec]' })
export class DDec {
	@Input('dDec') tone = 'p-1';
	constructor() {
		classes(() => this.tone);
	}
}
@Directive({ selector: '[dLater]' })
export class DLater {
	tone = 'p-1';
	reg = ((globalThis as any).__later ??= []).push(this);
	constructor() {
		classes(() => this.tone);
	}
}
@Directive({ selector: '[dInternal]' })
export class DInternal {
	tone = signal('p-1');
	reg = ((globalThis as any).__internal ??= []).push(this);
	constructor() {
		classes(() => this.tone());
	}
}
@Directive({ selector: '[dA]' })
export class DA {
	a = input<string | null>('p-1', { alias: 'dA' });
	constructor() {
		classes(() => this.a() ?? '');
	}
}
@Directive({ selector: '[dB]' })
export class DB {
	b = input<string | null>('p-2', { alias: 'dB' });
	constructor() {
		classes(() => this.b());
	}
}
@Directive({ hostDirectives: [{ directive: DA, inputs: ['dA'] }], selector: '[dHost]', host: { class: 'p-4' + MARK } })
export class DHost {
	c = input<string | null>('p-5', { alias: 'dHost' });
	constructor() {
		classes(() => this.c());
	}
}
@Directive({ selector: '[dParentOnly]' })
export class DParent {
	p = input<string | null>('p-1', { alias: 'dParent' });
	constructor() {
		classes(() => this.p());
	}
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
@Directive({ selector: '[dChild]' })
export class DChild extends DParent {
	q = input<string | null>('p-3', { alias: 'dChild' });
	constructor() {
		super();
		classes(() => this.q());
	}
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
