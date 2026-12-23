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
import { MARK, provideHostMerge } from '../host-merge2';
const mode = (globalThis as any).__mode ?? 'patch';
export const NAME = 'hostfix-' + mode;
export const providers: any[] = [provideHostMerge(cn, mode, true)];
@Directive({ selector: '[dInit]', host: { class: MARK, '[attr.brn-class-0]': 'tone' } })
export class DInit {
	tone = 'p-1';
	ngOnInit() {
		this.tone = 'p-9';
	}
}
@Directive({ selector: '[dDec]', host: { class: MARK, '[attr.brn-class-1]': 'tone' } })
export class DDec {
	@Input('dDec') tone = 'p-1';
}
@Directive({ selector: '[dLater]', host: { class: MARK, '[attr.brn-class-2]': 'tone' } })
export class DLater {
	tone = 'p-1';
	reg = ((globalThis as any).__later ??= []).push(this);
}
@Directive({ selector: '[dInternal]', host: { class: MARK, '[attr.brn-class-3]': 'tone()' } })
export class DInternal {
	tone = signal('p-1');
	reg = ((globalThis as any).__internal ??= []).push(this);
}
@Directive({ selector: '[dA]', host: { class: MARK, '[attr.brn-class-4]': 'a()' } })
export class DA {
	a = input<string | null>('p-1', { alias: 'dA' });
}
@Directive({ selector: '[dB]', host: { class: MARK, '[attr.brn-class-5]': 'b()' } })
export class DB {
	b = input<string | null>('p-2', { alias: 'dB' });
}
@Directive({
	hostDirectives: [{ directive: DA, inputs: ['dA'] }],
	selector: '[dHost]',
	host: { class: MARK, '[attr.brn-class-6]': 'c()' },
})
export class DHost {
	c = input<string | null>('p-5', { alias: 'dHost' });
}
@Directive({ selector: '[dParentOnly]', host: { class: MARK, '[attr.brn-class-7]': 'p()' } })
export class DParent {
	p = input<string | null>('p-1', { alias: 'dParent' });
}
@Directive({ selector: '[dFixed]', host: { class: 'p-6' + MARK } })
export class DFixed {}
@Directive({ selector: '[dThird]', host: { class: 'p-7' } })
export class DThird {}
@Directive({ selector: '[dRead]', host: { class: 'p-6' + MARK } })
export class DRead {
	token = inject(new HostAttributeToken('class'), { optional: true });
	el = inject(ElementRef).nativeElement.setAttribute('data-token', this.token ?? 'null');
}
@Directive({ selector: '[dChild]', host: { class: MARK, '[attr.brn-class-90]': 'q()' } })
export class DChild extends DParent {
	q = input<string | null>('p-3', { alias: 'dChild' });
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
