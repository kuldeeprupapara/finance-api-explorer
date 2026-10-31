import { ResponseMetadata } from './api.models';

export interface NewsHeadline {
  id: string;
  title: string;
  publisher: string;
  publishedAtEpoch: number;
  url: string;
  imageUrl: string | null;
  relatedSymbols: string[];
}

export interface NewsFeed {
  scope: 'ASSET' | 'MARKET';
  subject: string;
  headlines: NewsHeadline[];
  metadata: ResponseMetadata;
}
