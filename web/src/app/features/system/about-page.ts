import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EndpointHeader } from '../../shared/components/endpoint-header/endpoint-header';

@Component({
  selector: 'app-about-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EndpointHeader, RouterLink],
  templateUrl: './about-page.html',
})
export class AboutPage {}
