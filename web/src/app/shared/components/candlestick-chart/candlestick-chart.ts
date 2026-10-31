import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import type { EChartsOption } from 'echarts';
import * as echarts from 'echarts';
import { HistoricalCandle } from '../../../core/models/market.models';

const UP_COLOR = '#16a34a';
const DOWN_COLOR = '#e11d48';
const LINE_COLOR = '#7c3aed';

@Component({
  selector: 'app-candlestick-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './candlestick-chart.html',
  styleUrl: './candlestick-chart.css',
})
export class CandlestickChart {
  readonly candles = input.required<HistoricalCandle[]>();
  readonly chartType = input<'candlestick' | 'line'>('candlestick');

  private readonly container = viewChild.required<ElementRef<HTMLDivElement>>('chartContainer');
  private chart: echarts.ECharts | undefined;
  private resizeObserver: ResizeObserver | undefined;

  constructor() {
    afterNextRender(() => {
      this.chart = echarts.init(this.container().nativeElement);
      this.resizeObserver = new ResizeObserver(() => this.chart?.resize());
      this.resizeObserver.observe(this.container().nativeElement);
      this.renderOption();
    });

    effect(() => {
      // re-run whenever candles() or chartType() change
      this.candles();
      this.chartType();
      this.renderOption();
    });

    inject(DestroyRef).onDestroy(() => {
      this.resizeObserver?.disconnect();
      this.chart?.dispose();
    });
  }

  private renderOption(): void {
    if (!this.chart) {
      return;
    }
    this.chart.setOption(this.buildOption(), true);
  }

  private buildOption(): EChartsOption {
    const candles = this.candles();
    const dates = candles.map((c) => new Date(c.timestamp * 1000).toLocaleDateString());
    const isCandlestick = this.chartType() === 'candlestick';

    const ohlc = candles.map((c) =>
      c.open === null || c.close === null || c.low === null || c.high === null
        ? ['-', '-', '-', '-']
        : [c.open, c.close, c.low, c.high],
    );
    const closeLine = candles.map((c) => c.close ?? '-');
    const volumes = candles.map((c) => ({
      value: c.volume ?? 0,
      itemStyle: { color: (c.close ?? 0) >= (c.open ?? 0) ? UP_COLOR : DOWN_COLOR },
    }));

    return {
      animation: false,
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
      grid: [
        { left: 56, right: 20, top: 16, height: '55%' },
        { left: 56, right: 20, top: '70%', height: '18%' },
      ],
      xAxis: [
        {
          type: 'category',
          data: dates,
          boundaryGap: isCandlestick,
          axisLine: { onZero: false },
          splitLine: { show: false },
        },
        {
          type: 'category',
          gridIndex: 1,
          data: dates,
          boundaryGap: true,
          axisLine: { onZero: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          axisTick: { show: false },
        },
      ],
      yAxis: [
        { scale: true, splitArea: { show: false } },
        {
          scale: true,
          gridIndex: 1,
          splitNumber: 2,
          axisLabel: { show: false },
          axisLine: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
        },
      ],
      dataZoom: [
        { type: 'inside', xAxisIndex: [0, 1], start: 60, end: 100 },
        { type: 'slider', xAxisIndex: [0, 1], start: 60, end: 100, bottom: 0, height: 16 },
      ],
      series: [
        isCandlestick
          ? {
              type: 'candlestick',
              data: ohlc,
              itemStyle: {
                color: UP_COLOR,
                color0: DOWN_COLOR,
                borderColor: UP_COLOR,
                borderColor0: DOWN_COLOR,
              },
            }
          : {
              type: 'line',
              data: closeLine,
              smooth: true,
              showSymbol: false,
              lineStyle: { color: LINE_COLOR, width: 2 },
              areaStyle: { color: 'rgba(124,58,237,0.08)' },
            },
        { type: 'bar', xAxisIndex: 1, yAxisIndex: 1, data: volumes },
      ],
    };
  }
}
