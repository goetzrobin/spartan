import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideInfo } from '@ng-icons/lucide';
import { StyleService } from '@spartan-ng/app/app/shared/style.service';
import { TranslateService } from '@spartan-ng/app/app/shared/translate.service';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSeparator } from '@spartan-ng/helm/separator';

@Component({
	// eslint-disable-next-line @angular-eslint/component-selector
	selector: 'div[spartanRtlCodePreview]',
	imports: [HlmSelectImports, NgIcon, HlmPopoverImports, HlmSeparator, HlmButtonImports],
	providers: [
		provideIcons({
			lucideInfo,
		}),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[attr.data-style]': '_styleService.style()',
		'[class]': '"style-"+_styleService.style()',
	},
	template: `
		<div class="border-border flex flex-row items-center justify-between border-b p-4">
			<hlm-select class="inline-block" [(value)]="_languageService.language" [itemToString]="itemToString">
				<hlm-select-trigger class="w-52">
					<hlm-select-value />
				</hlm-select-trigger>
				<hlm-select-content *hlmSelectPortal>
					<hlm-select-group>
						@for (language of languages; track language.value) {
							<hlm-select-item [value]="language.value">
								{{ language.label }}
							</hlm-select-item>
						}
					</hlm-select-group>
				</hlm-select-content>
			</hlm-select>

			<ng-container hlmPopover align="end">
				<button hlmPopoverTrigger hlmBtn variant="ghost">
					<ng-icon name="lucideInfo" />
				</button>
				<hlm-popover-content *hlmPopoverPortal="let ctx" class="flex w-56 flex-col gap-2.5 text-xs">
					<div>
						I used AI to translate the text for demonstration purposes. It&apos;s not perfect and may contain errors.
					</div>
					<hlm-separator class="-mx-2.5 w-auto!" />
					<div data-lang="ar">
						لقد استخدمت الذكاء الاصطناعي لترجمة النص للأغراض التجريبية فقط. قد لا تكون الترجمة دقيقة وقد تحتوي على
						أخطاء.
					</div>
					<hlm-separator class="-mx-2.5 w-auto!" />
					<div data-lang="he">
						השתמשתי בבינה מלאכותית כדי לתרגם את הטקסט למטרות הדגמה. זה לא מושלם ויכול להכיל שגיאות.
					</div>
				</hlm-popover-content>
			</ng-container>
		</div>
		<div
			class="preview flex min-h-[350px] w-full justify-center px-4 py-10 lg:px-10"
			[class.items-start]="align() === 'start'"
			[class.items-center]="align() !== 'start'"
			[attr.data-lang]="_languageService.language()"
		>
			<ng-content />
		</div>
	`,
})
export class CodeRtlPreview {
	protected readonly _languageService = inject(TranslateService);
	protected readonly _styleService = inject(StyleService);

	/** Vertical alignment of the preview. Use `start` for content that grows downward, so the top edge stays put. */
	public readonly align = input<'center' | 'start'>('center');

	public languages = [
		{ value: 'en', label: 'English' },
		{ value: 'ar', label: 'Arabic (العربية)' },
		{ value: 'he', label: 'Hebrew (עברית)' },
	];

	public itemToString = (value: string) => this.languages.find((lang) => lang.value === value)?.label ?? '';
}
