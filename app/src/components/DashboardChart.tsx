import { useEffect, useRef } from 'react'
import ReactEChartsCore from 'echarts-for-react/lib/core'
import * as echarts from 'echarts/core'
import { BarChart, BoxplotChart, FunnelChart, GaugeChart, HeatmapChart, LineChart, PieChart, RadarChart, ScatterChart, TreemapChart } from 'echarts/charts'
import { AriaComponent, GridComponent, LegendComponent, TooltipComponent, VisualMapComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { EChartsOption } from 'echarts'
import type { Cell, ChartSpec } from '../../shared/dashboard'

echarts.use([BarChart, BoxplotChart, FunnelChart, GaugeChart, HeatmapChart, LineChart, PieChart, RadarChart, ScatterChart, TreemapChart, AriaComponent, GridComponent, LegendComponent, TooltipComponent, VisualMapComponent, CanvasRenderer])

const colors = ['#2563eb', '#0f9f9a', '#f59e0b', '#e25c47', '#6d7db3', '#54a8d8']
const font = 'Avenir Next, Segoe UI, sans-serif'
const numeric = (value: Cell) => typeof value === 'number' ? value : Number(value) || 0
const dataValue = (value: Cell) => typeof value === 'boolean' ? String(value) : value

function optionFor(chart: ChartSpec): EChartsOption {
  const index = (field: string) => chart.columns.indexOf(field)
  const xIndex = index(chart.xField || chart.columns[0])
  const yIndexes = chart.yFields.map(index)
  const categories = [...new Set(chart.rows.map((row) => String(row[xIndex] ?? '')))]
  const base: EChartsOption = {
    color: colors, animation: false, aria: { enabled: true },
    textStyle: { fontFamily: font, color: '#334155' },
    tooltip: { trigger: 'item', renderMode: 'richText', backgroundColor: '#172b4d', borderWidth: 0, textStyle: { color: '#f8fafc', fontFamily: font } },
  }
  const legend = { bottom: 0, textStyle: { color: '#64748b', fontFamily: font, fontSize: 11 }, itemWidth: 14, itemHeight: 8 }
  const grid = { left: 52, right: 24, top: 30, bottom: 56 }
  const xCategory = { type: 'category' as const, data: categories, axisTick: { show: false }, axisLine: { lineStyle: { color: '#cbd5e1' } }, axisLabel: { color: '#64748b' } }
  const xValue = { type: 'value' as const, axisLabel: { color: '#64748b' }, splitLine: { lineStyle: { color: '#e8edf3' } } }
  const yValue = { ...xValue }

  if (['line', 'area', 'bar', 'bar-line'].includes(chart.kind)) {
    return { ...base, tooltip: { ...base.tooltip, trigger: 'axis' }, legend, grid, xAxis: xCategory, yAxis: chart.kind === 'bar-line' ? [yValue, { ...yValue, splitLine: { show: false } }] : yValue,
      series: chart.yFields.map((field, seriesIndex) => ({
        name: field, type: chart.kind === 'bar' || (chart.kind === 'bar-line' && seriesIndex === 0) ? 'bar' : 'line',
        yAxisIndex: chart.kind === 'bar-line' ? seriesIndex : 0,
        data: chart.rows.map((row) => dataValue(row[yIndexes[seriesIndex]])), smooth: true, symbolSize: 7,
        lineStyle: { width: 3 }, areaStyle: chart.kind === 'area' ? { opacity: seriesIndex ? 0.07 : 0.15 } : undefined,
        barWidth: 28, itemStyle: { borderRadius: [5, 5, 0, 0] },
      })) as EChartsOption['series'] }
  }
  if (chart.kind === 'bar-horizontal') {
    return { ...base, grid: { ...grid, left: 88 }, xAxis: xValue, yAxis: { ...xCategory, inverse: true },
      series: chart.yFields.map((field, seriesIndex) => ({ name: field, type: 'bar', data: chart.rows.map((row) => dataValue(row[yIndexes[seriesIndex]])), barWidth: 20, itemStyle: { borderRadius: [0, 5, 5, 0] } })) as EChartsOption['series'] }
  }
  if (chart.kind === 'donut') {
    return { ...base, legend, series: [{ type: 'pie', radius: ['46%', '70%'], center: ['50%', '45%'], data: chart.rows.map((row) => ({ name: String(row[xIndex]), value: numeric(row[yIndexes[0]]) })), label: { formatter: '{d}%', fontFamily: font }, itemStyle: { borderColor: '#f8fafc', borderWidth: 3 } }] }
  }
  if (chart.kind === 'scatter') {
    return { ...base, grid, xAxis: { ...xValue, name: chart.xField, nameLocation: 'middle', nameGap: 32 }, yAxis: { ...yValue, name: chart.yFields[0] },
      series: [{ type: 'scatter', data: chart.rows.map((row) => [numeric(row[xIndex]), numeric(row[yIndexes[0]])]), symbolSize: 12, itemStyle: { opacity: 0.72 } }] }
  }
  if (chart.kind === 'funnel') {
    return { ...base, legend, series: [{ type: 'funnel', left: '10%', top: 15, bottom: 45, width: '80%', sort: 'descending', gap: 3, data: chart.rows.map((row) => ({ name: String(row[xIndex]), value: numeric(row[yIndexes[0]]) })), label: { show: true, position: 'inside', formatter: '{b}\n{c}', color: '#fff', fontFamily: font } }] }
  }
  if (chart.kind === 'gauge') {
    return { ...base, series: [{ type: 'gauge', min: 0, max: 100, startAngle: 210, endAngle: -30, progress: { show: true, width: 16 }, pointer: { show: false }, axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, axisLine: { lineStyle: { width: 16, color: [[0.8, '#e25c47'], [0.95, '#f59e0b'], [1, '#dbe7e5']] } }, detail: { fontSize: 32, fontFamily: font, color: '#172b4d', formatter: '{value}%' }, data: [{ value: numeric(chart.rows[0]?.[yIndexes[0]]), name: chart.yFields[0] }] }] }
  }
  if (chart.kind === 'heatmap') {
    const yCategories = [...new Set(chart.rows.map((row) => String(row[1] ?? '')))]
    const values = chart.rows.map((row) => [categories.indexOf(String(row[0])), yCategories.indexOf(String(row[1])), numeric(row[2])])
    const max = Math.max(...values.map((row) => row[2]), 1)
    return { ...base, grid: { ...grid, left: 72 }, xAxis: xCategory, yAxis: { ...xCategory, data: yCategories }, visualMap: { min: 0, max, calculable: false, orient: 'horizontal', left: 'center', bottom: 0, inRange: { color: ['#e5f3f2', '#65c5be', '#e25c47'] } }, series: [{ type: 'heatmap', data: values, label: { show: true, fontFamily: font }, itemStyle: { borderColor: '#f8fafc', borderWidth: 2 } }] }
  }
  if (chart.kind === 'boxplot') {
    return { ...base, grid, xAxis: xCategory, yAxis: yValue, series: [{ type: 'boxplot', data: chart.rows.map((row) => yIndexes.map((column) => numeric(row[column]))), itemStyle: { color: '#dbeafe', borderColor: '#2563eb', borderWidth: 2 } }] }
  }
  if (chart.kind === 'treemap') {
    return { ...base, series: [{ type: 'treemap', roam: false, nodeClick: false, breadcrumb: { show: false }, top: 15, bottom: 10, data: chart.rows.map((row) => ({ name: String(row[xIndex]), value: numeric(row[yIndexes[0]]) })), label: { formatter: '{b}\n{c}', fontFamily: font }, itemStyle: { borderColor: '#f8fafc', borderWidth: 4, gapWidth: 3 } }] }
  }
  if (chart.kind === 'waterfall') {
    let running = 0
    const bases: number[] = []
    const values: { value: number; itemStyle: { color: string } }[] = []
    chart.rows.forEach((row, rowIndex) => {
      const raw = numeric(row[yIndexes[0]])
      const total = rowIndex === 0 || rowIndex === chart.rows.length - 1
      bases.push(total ? 0 : raw >= 0 ? running : running + raw)
      values.push({ value: Math.abs(raw), itemStyle: { color: total ? '#2563eb' : raw >= 0 ? '#0f9f9a' : '#e25c47' } })
      if (!total || rowIndex === 0) running += raw
    })
    return { ...base, grid, xAxis: { ...xCategory, axisLabel: { color: '#64748b', interval: 0, rotate: categories.length > 6 ? 22 : 0 } }, yAxis: yValue,
      series: [{ type: 'bar', stack: 'total', itemStyle: { color: 'transparent' }, data: bases, silent: true }, { type: 'bar', stack: 'total', data: values, label: { show: true, position: 'top', fontFamily: font } }] }
  }
  if (chart.kind === 'radar') {
    return { ...base, legend, radar: { center: ['50%', '48%'], radius: '62%', indicator: categories.map((name) => ({ name, max: 100 })), axisName: { color: '#475569', fontFamily: font }, splitArea: { areaStyle: { color: ['#f8fafc', '#edf2f7'] } } },
      series: [{ type: 'radar', data: chart.yFields.map((field, seriesIndex) => ({ name: field, value: chart.rows.map((row) => numeric(row[yIndexes[seriesIndex]])), areaStyle: { opacity: seriesIndex ? 0 : 0.16 } })) }] }
  }
  return base
}

export function DashboardChart({ chart }: { chart: ChartSpec }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ReactEChartsCore>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const observer = new ResizeObserver(() => chartRef.current?.getEchartsInstance().resize())
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  return <div ref={containerRef} className="dashboard-chart">
    <ReactEChartsCore ref={chartRef} echarts={echarts} option={optionFor(chart)} style={{ width: '100%', height: 300 }} notMerge lazyUpdate />
  </div>
}
