// Sources that read normal properties set after the constructor. The result of the present helper is the reference.
import {
	afterNextRender,
	ApplicationRef,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	createComponent,
	Directive,
	ElementRef,
	EnvironmentInjector,
	inject,
	Injectable,
	Input,
	provideZonelessChangeDetection,
	signal,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { classes, NAME } from '@variant';

@Injectable({ providedIn: 'root' })
class Theme {
	tone = 'p-1';
}
@Directive({ selector: '[lInput]' })
class LInput {
	@Input('lInput') tone = 'p-1';
	constructor() {
		classes(() => this.tone);
	}
}
@Directive({ selector: '[lInit]' })
class LInit {
	tone = 'p-1';
	constructor() {
		classes(() => ['m-1', this.tone]);
	}
	ngOnInit() {
		this.tone = 'p-9';
	}
}
@Directive({ selector: '[lCtor]' })
class LCtor {
	tone = 'p-1';
	constructor() {
		classes(() => this.tone);
		this.tone = 'p-9';
	}
}
@Directive({ selector: '[lService]' })
class LService {
	theme = inject(Theme);
	constructor() {
		classes(() => this.theme.tone);
	}
}
@Directive({ selector: '[lServiceWriter]' })
class LServiceWriter {
	constructor() {
		inject(Theme).tone = 'p-9';
	}
}
@Directive({ selector: '[lBranch]' })
class LBranch {
	ready = false;
	tone = signal('p-1');
	constructor() {
		classes(() => (this.ready ? this.tone() : 'p-4'));
		(globalThis as any).__branch = this;
	}
	ngOnInit() {
		this.ready = true;
	}
}
@Directive({ selector: '[lThrows]' })
class LThrows {
	@Input('lThrows') config!: { tone: string };
	constructor() {
		classes(() => this.config.tone);
	}
}
@Directive({ selector: '[lMeasure]' })
class LMeasure {
	el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	constructor() {
		classes(() => 'p-9');
	}
	ngAfterViewInit() {
		this.el.setAttribute('data-seen', this.el.className);
	}
}
@Component({ selector: 'l-dynamic', template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class LDynamic {
	tone = 'p-1';
	constructor() {
		classes(() => this.tone);
	}
}
@Component({ selector: 'l-other', template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class Other {
	cdr = inject(ChangeDetectorRef);
}
@Component({
	selector: 'app-root',
	imports: [LInput, LInit, LCtor, LService, LServiceWriter, LBranch, LThrows, LMeasure],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<b id="input" [lInput]="'p-9'"></b>
		<b id="init" lInit></b>
		<b id="ctor" lCtor></b>
		<b id="service" lService></b>
		<i lServiceWriter></i>
		<b id="branch" lBranch></b>
		<b id="throws" [lThrows]="{ tone: 'p-9' }"></b>
		<b id="measure" lMeasure></b>
	`,
})
class Late {
	constructor() {
		const app = inject(ApplicationRef);
		const environmentInjector = inject(EnvironmentInjector);
		afterNextRender(() =>
			setTimeout(() => {
				// Created by hand; another view is checked before this one gets its value
				const other = createComponent(Other, { environmentInjector });
				const dynamic = createComponent(LDynamic, { environmentInjector });
				dynamic.location.nativeElement.id = 'dynamic';
				document.body.append(dynamic.location.nativeElement);
				other.changeDetectorRef.detectChanges();
				dynamic.instance.tone = 'p-9';
				app.attachView(dynamic.hostView);
				app.tick();
				(globalThis as any).__ready = true;
			}),
		);
	}
}
(globalThis as any).__name = NAME;
bootstrapApplication(Late, { providers: [provideZonelessChangeDetection()] });
