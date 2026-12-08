import { DOCUMENT, Location } from '@angular/common';
import {
	ApplicationRef,
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	Directive,
	EnvironmentInjector,
	Injectable,
	InjectionToken,
	Injector,
	type Provider,
	TemplateRef,
	type Type,
	ViewContainerRef,
	afterNextRender,
	createComponent,
	inject,
	signal,
} from '@angular/core';
import {
	type BrnFinalFocus,
	type BrnInitialFocus,
	BrnOverlayTree,
	type BrnPopoverContainer,
} from '@spartan-ng/brain/popover-next';
import { type Observable, Subject } from 'rxjs';
import { BrnDialog, BrnDialogContent, BrnDialogPortal } from './brn-dialog';
import { type BrnDialogRole, brnDialogConfigOf } from './brn-dialog-config';
import { BRN_DIALOG_CONTEXT, type BrnDialogContext, BrnDialogRef } from './brn-dialog-ref';
import { brnDialogTemplateInjector } from './brn-dialog-template-injector';

export interface BrnDialogServiceOptions<Context = unknown> {
	context?: Context;
	modal?: boolean | 'trap-focus';
	finalFocus?: BrnFinalFocus;
	initialFocus?: BrnInitialFocus;
	disablePointerDismissal?: boolean;
	closeOnEscape?: boolean;
	closeOnNavigation?: boolean;
	role?: BrnDialogRole;
	contentClass?: string;
	container?: BrnPopoverContainer;
	providers?: Provider[];
	injector?: Injector;
}

export interface BrnDialogHostData {
	ref: BrnDialogRef;
	content: Type<unknown> | TemplateRef<unknown>;
	context: BrnDialogContext<unknown>;
	modal: boolean | 'trap-focus';
	finalFocus: BrnFinalFocus;
	closeOnEscape: boolean;
	disablePointerDismissal: boolean;
	role: BrnDialogRole;
	container: BrnPopoverContainer;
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
			container.createEmbeddedView(
				data.content,
				{ $implicit: data.context },
				{ injector: brnDialogTemplateInjector(injector) },
			);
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
			[initialFocus]="_data.options.initialFocus ?? true"
			[disablePointerDismissal]="_data.disablePointerDismissal"
			[closeOnEscape]="_data.closeOnEscape"
			[dialogRole]="_data.role"
			(openChange)="$event || _data.ref.close()"
			(openChangeComplete)="$event || _data.ref.finish()"
		>
			<div brnDialogContent *brnDialogPortal="let ctx; container: _data.container" [class]="_data.options.contentClass">
				<ng-container brnDialogOutlet />
			</div>
		</div>
	`,
})
export class BrnDialogHost {
	protected readonly _data = inject(BRN_DIALOG_HOST_DATA);

	constructor() {
		brnFinishUnopenedDialog(this._data.ref);
	}
}

export function brnFinishUnopenedDialog(ref: BrnDialogRef): void {
	afterNextRender(() => {
		if (!ref.open()) ref.finish();
	});
}

@Injectable({ providedIn: 'root' })
export class BrnDialogService {
	private readonly _document = inject(DOCUMENT);
	private readonly _application = inject(ApplicationRef);
	private readonly _environment = inject(EnvironmentInjector);
	private readonly _injector = inject(Injector);
	private readonly _location = inject(Location);
	private readonly _tree = inject(BrnOverlayTree);
	private readonly _openDialogs = signal<readonly BrnDialogRef[]>([]);
	private readonly _afterAllClosed = new Subject<void>();

	public readonly openDialogs = this._openDialogs.asReadonly();
	public readonly afterAllClosed: Observable<void> = this._afterAllClosed.asObservable();

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			for (const ref of this._openDialogs()) ref.finish();
			this._afterAllClosed.complete();
		});
	}

	public closeAll(): void {
		for (const ref of [...this._openDialogs()].reverse()) ref.close();
	}

	public open<Result = unknown, Context = unknown>(
		content: Type<unknown> | TemplateRef<unknown>,
		options: BrnDialogServiceOptions<Context> = {},
		host: Type<unknown> = BrnDialogHost,
	): BrnDialogRef<Result> {
		const ref = new BrnDialogRef<Result>();
		const focused = this._document.activeElement;
		const parent = options.injector ?? this._injector;
		const config = brnDialogConfigOf(parent);
		const data: BrnDialogHostData = {
			ref: ref as BrnDialogRef,
			content,
			context: {
				...(options.context ?? {}),
				close: (result?: unknown) => {
					ref.close(result as Result);
				},
			},
			modal: options.modal ?? config.modal,
			finalFocus: options.finalFocus ?? this._returnFrom(focused),
			closeOnEscape: options.closeOnEscape ?? config.closeOnEscape,
			disablePointerDismissal: options.disablePointerDismissal ?? config.disablePointerDismissal,
			role: options.role ?? config.role,
			container: options.container === undefined ? config.container : options.container,
			options,
		};
		const element = this._document.createElement('div');
		element.setAttribute('data-brn-dialog-host', '');
		const view = createComponent(host, {
			hostElement: element,
			environmentInjector: this._environment,
			elementInjector: Injector.create({
				providers: [{ provide: BRN_DIALOG_HOST_DATA, useValue: data }],
				parent,
			}),
		});
		this._application.attachView(view.hostView);
		this._document.body.appendChild(element);
		this._openDialogs.update((open) => [...open, ref as BrnDialogRef]);
		const stopFollowingUrl =
			(options.closeOnNavigation ?? config.closeOnNavigation)
				? this._location.onUrlChange(() => {
						ref.close();
					})
				: () => undefined;
		ref.closed$.subscribe(() => {
			stopFollowingUrl();
			this._application.detachView(view.hostView);
			view.destroy();
			element.remove();
			this._openDialogs.update((open) => open.filter((other) => other !== ref));
			if (this._openDialogs().length === 0) this._afterAllClosed.next();
		});
		return ref;
	}

	private _returnFrom(focused: Element | null): BrnFinalFocus {
		if (!(focused instanceof HTMLElement)) return true;
		const origin = this._tree.originOf(focused);
		return () => this._tree.returnTarget(origin);
	}
}
