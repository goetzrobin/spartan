import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleCheck, lucideExternalLink, lucideMousePointerClick } from '@ng-icons/lucide';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import type { ExplorerComponent, ExplorerStory } from './explorer-manifest';
import { explorerStoryRoute } from './explorer-selection';
import { ExplorerStore } from './explorer-store';

const SOURCE = 'https://github.com/spartan-ng/spartan/blob/main';

/** What to try on the story and what should happen, from the story's `notes`, and where it lives. */
@Component({
	selector: 'spartan-explorer-notes',
	imports: [NgIcon, HlmBadge, HlmSeparator],
	providers: [provideIcons({ lucideCircleCheck, lucideExternalLink, lucideMousePointerClick })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'block' },
	template: `
		<article class="mx-auto flex max-w-2xl flex-col gap-6 p-4 sm:p-6" data-explorer="notes">
			<header class="flex flex-col gap-2">
				<div class="flex flex-wrap items-center gap-2">
					<h2 class="text-lg font-semibold tracking-tight">{{ story().name }}</h2>
					<span hlmBadge variant="secondary" class="font-mono">{{ component().id }}</span>
				</div>
				@if (_details().description; as description) {
					<p class="text-muted-foreground text-sm">{{ description }}</p>
				}
			</header>

			@if (_details().notes; as notes) {
				<section class="grid gap-3 sm:grid-cols-2">
					<div class="bg-card flex flex-col gap-2 rounded-xl border p-4">
						<h3 class="flex items-center gap-2 text-sm font-medium">
							<ng-icon name="lucideMousePointerClick" class="text-muted-foreground" />
							What to try
						</h3>
						<p class="text-sm leading-relaxed">{{ notes.try }}</p>
					</div>
					<div class="bg-card flex flex-col gap-2 rounded-xl border p-4">
						<h3 class="flex items-center gap-2 text-sm font-medium">
							<ng-icon name="lucideCircleCheck" class="text-muted-foreground" />
							What should happen
						</h3>
						<p class="text-sm leading-relaxed">{{ notes.expect }}</p>
					</div>
				</section>
			} @else {
				<p class="text-muted-foreground rounded-xl border border-dashed p-4 text-sm">
					This story has no notes yet. Add
					<code class="font-mono">notes: {{ '{' }} try, expect {{ '}' }}</code>
					to it in
					<code class="font-mono">{{ _storyFile() }}</code>
					and re-run the test page generator.
				</p>
			}

			<hlm-separator />

			<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
				<dt class="text-muted-foreground">Page</dt>
				<dd>
					<code class="font-mono text-xs">{{ _route() }}</code>
				</dd>
				<dt class="text-muted-foreground">Story</dt>
				<dd>
					<a
						class="inline-flex items-center gap-1 underline-offset-4 hover:underline"
						[href]="_storyUrl()"
						target="_blank"
						rel="noopener"
					>
						<code class="font-mono text-xs">{{ _storyFile() }}</code>
						<ng-icon name="lucideExternalLink" class="size-3" />
					</a>
				</dd>
				<dt class="text-muted-foreground">Browser tests</dt>
				<dd>
					<a
						class="inline-flex items-center gap-1 underline-offset-4 hover:underline"
						[href]="_specUrl()"
						target="_blank"
						rel="noopener"
					>
						<code class="font-mono text-xs">apps/ui-e2e/src/{{ component().id }}</code>
						<ng-icon name="lucideExternalLink" class="size-3" />
					</a>
				</dd>
				@if (component().parity; as parity) {
					<dt class="text-muted-foreground">Parity</dt>
					<dd>
						<code class="font-mono text-xs">pnpm parity {{ parity }}</code>
					</dd>
				}
			</dl>
		</article>
	`,
})
export class ExplorerNotes {
	public readonly component = input.required<ExplorerComponent>();
	public readonly story = input.required<ExplorerStory>();

	protected readonly _details = inject(ExplorerStore).details;
	protected readonly _route = computed(() => explorerStoryRoute(this.component(), this.story()));
	protected readonly _storyFile = computed(() => this.component().source);
	protected readonly _storyUrl = computed(() => `${SOURCE}/${this._storyFile()}`);
	protected readonly _specUrl = computed(
		() => `${SOURCE.replace('/blob/', '/tree/')}/apps/ui-e2e/src/${this.component().id}`,
	);
}
