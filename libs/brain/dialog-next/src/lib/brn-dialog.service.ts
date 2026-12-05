import { DOCUMENT } from '@angular/common';
import {
	ApplicationRef,
	ChangeDetectionStrategy,
	Component,
	Directive,
	EnvironmentInjector,
	Injectable,
	InjectionToken,
	Injector,
	type Provider,
	TemplateRef,
	type Type,
	ViewContainerRef,
	createComponent,
	inject,
} from '@angular/core';
import type { BrnFinalFocus } from '@spartan-ng/brain/popover-next';
import { BrnDialog, BrnDialogContent, BrnDialogPortal } from './brn-dialog';
import { BRN_DIALOG_CONTEXT, type BrnDialogContext, BrnDialogRef } from './brn-dialog-ref';

export interface BrnDialogServiceOptions<Context = unknown> {
	context?: Context;
	modal?: boolean | 'trap-focus';
	finalFocus?: BrnFinalFocus;
	contentClass?: string;
	providers?: Provider[];
	injector?: Injector;
}

export interface BrnDialogHostData {
	ref: BrnDialogRef;
	content: Type<unknown> | TemplateRef<unknown>;
	context: BrnDialogContext<unknown>;
	modal: boolean | 'trap-focus';
	finalFocus: BrnFinalFocus;
	options: BrnDialogServiceOptions;
}

export const BRN_DIALOG_HOST_DATA = new InjectionToken<BrnDialogHostData>('BrnDialogHostData');

@Directive({ selector: '[brnDialogOutlet]' })
export class BrnDialogOutlet {
	constructor() {
		const data = inject(BRN_DIALOG_HOST_DATA);
		const container = inject(ViewContainerRef);
		const injector = Injector.create({
			providers: [
				{ provide: BrnDialogRef, useValue: data.ref },
				{ provide: BRN_DIALOG_CONTEXT, useValue: data.context },
				...(data.options.providers ?? []),
			],
			parent: inject(Injector),
		});
		if (data.content instanceof TemplateRef) {
			container.createEmbeddedView(data.content, { $implicit: data.context }, { injector });
		} else {
			container.createComponent(data.content, { injector });
		}
	}
}

@Component({
	selector: 'brn-dialog-host',
	imports: [BrnDialog, BrnDialogPortal, BrnDialogContent, BrnDialogOutlet],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnDialog
			[open]="_data.ref.open()"
			[modal]="_data.modal"
			[finalFocus]="_data.finalFocus"
			(openChange)="$event || _data.ref.close()"
			(openChangeComplete)="$event || _data.ref.finish()"
		>
			<div brnDialogContent *brnDialogPortal [class]="_data.options.contentClass">
				<ng-container brnDialogOutlet />
			</div>
		</div>
	`,
})
export class BrnDialogHost {
	protected readonly _data = inject(BRN_DIALOG_HOST_DATA);
}

@Injectable({ providedIn: 'root' })
export class BrnDialogService {
	private readonly _document = inject(DOCUMENT);
	private readonly _application = inject(ApplicationRef);
	private readonly _environment = inject(EnvironmentInjector);
	private readonly _injector = inject(Injector);

	public open<Result = unknown, Context = unknown>(
		content: Type<unknown> | TemplateRef<unknown>,
		options: BrnDialogServiceOptions<Context> = {},
		host: Type<unknown> = BrnDialogHost,
	): BrnDialogRef<Result> {
		const ref = new BrnDialogRef<Result>();
		const focused = this._document.activeElement;
		const data: BrnDialogHostData = {
			ref: ref as BrnDialogRef,
			content,
			context: {
				...(options.context ?? {}),
				close: (result?: unknown) => {
					ref.close(result as Result);
				},
			},
			modal: options.modal ?? true,
			finalFocus: options.finalFocus ?? (focused instanceof HTMLElement ? focused : true),
			options,
		};
		const element = this._document.createElement('div');
		element.setAttribute('data-brn-dialog-host', '');
		const view = createComponent(host, {
			hostElement: element,
			environmentInjector: this._environment,
			elementInjector: Injector.create({
				providers: [{ provide: BRN_DIALOG_HOST_DATA, useValue: data }],
				parent: options.injector ?? this._injector,
			}),
		});
		this._application.attachView(view.hostView);
		this._document.body.appendChild(element);
		ref.closed$.subscribe(() => {
			this._application.detachView(view.hostView);
			view.destroy();
			element.remove();
		});
		return ref;
	}
}
