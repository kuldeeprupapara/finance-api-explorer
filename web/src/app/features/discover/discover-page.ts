import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({ selector: 'app-discover-page', changeDetection: ChangeDetectionStrategy.OnPush, imports: [RouterLink], templateUrl: './discover-page.html' })
export class DiscoverPage {}
