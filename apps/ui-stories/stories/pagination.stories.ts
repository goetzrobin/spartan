import { RouterTestingModule } from '@angular/router/testing';
import { HlmPagination, HlmPaginationImports } from '@spartan-ng/helm/pagination';
import { defineStories, type Story } from '../src/story';

export default defineStories<HlmPagination>({
	title: 'Pagination',
	component: HlmPagination,
	imports: [HlmPaginationImports, RouterTestingModule],
});

export const Default: Story<HlmPagination> = {
	render: () => ({
		template: `
    <nav hlmPagination>
			<ul hlmPaginationContent>
				<li hlmPaginationItem>
					<hlm-pagination-previous link="#" />
				</li>
				<li hlmPaginationItem>
					<a hlmPaginationLink link="#">1</a>
				</li>
				<li hlmPaginationItem>
					<a hlmPaginationLink link="#" isActive>2</a>
				</li>
				<li hlmPaginationItem>
					<a hlmPaginationLink link="#">3</a>
				</li>
				<li hlmPaginationItem>
					<hlm-pagination-ellipsis />
				</li>
				<li hlmPaginationItem>
					<hlm-pagination-next link="#" />
				</li>
			</ul>
		</nav>
    `,
	}),
};
