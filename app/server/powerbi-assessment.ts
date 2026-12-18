import { createHash } from 'node:crypto'
import type { PowerBIAssessment, PowerBIIndicatorBaseline, PowerBIReportSpec, PowerBIVisual } from '../shared/powerbi'
import { filterCount } from './powerbi-report'

type AssessmentSource = Pick<PowerBIReportSpec, 'generatedAt' | 'report' | 'model'>

function visualKey(pageId: string, visual: PowerBIVisual) {
  return `${pageId}/${visual.id}`
}

function fieldMatchesMeasure(fieldName: string, table: string, measure: string) {
  const normalized = fieldName.trim().toLocaleLowerCase()
  const expectedMeasure = measure.toLocaleLowerCase()
  const expectedTable = table.toLocaleLowerCase()
  return normalized === expectedMeasure
    || normalized === `${expectedTable}.${expectedMeasure}`
    || normalized.endsWith(`.${expectedMeasure}`)
}

export function buildPowerBIAssessment(spec: AssessmentSource): PowerBIAssessment {
  const visuals = spec.report.pages.flatMap((page) => page.visuals.map((visual) => ({ page, visual })))
  const tables = spec.model.tables
  const measures = tables.flatMap((table) => table.measures.map((measure) => ({ table, measure })))
  const indicators: PowerBIIndicatorBaseline[] = measures.map(({ table, measure }) => ({
    id: `${table.name}[${measure.name}]`,
    name: measure.name,
    table: table.name,
    kind: 'measure',
    expression: measure.expression,
    formatString: measure.formatString,
    visuals: visuals.filter(({ visual }) => visual.fields.some((field) => fieldMatchesMeasure(field.name, table.name, measure.name)))
      .map(({ page, visual }) => visualKey(page.id, visual)),
  }))
  const bigNumberVisuals = visuals.filter(({ visual }) => visual.mappedKind === 'kpi')
  for (const { page, visual } of bigNumberVisuals) {
    const key = visualKey(page.id, visual)
    if (indicators.some((indicator) => indicator.visuals.includes(key))) continue
    indicators.push({
      id: `visual:${key}`,
      name: visual.title || visual.fields[0]?.name || 'Big number sem título',
      table: visual.fields[0]?.table,
      kind: 'big-number',
      visuals: [key],
    })
  }

  const calculatedColumns = tables.reduce((total, table) => total + table.columns.filter((column) => Boolean(column.expression)).length, 0)
  const rlsRules = spec.model.roles.reduce((total, role) => total + role.permissions.length, 0)
  const filters = filterCount(spec)
  const sources = tables.flatMap((table) => table.sources)
  const fingerprint = createHash('sha256').update(JSON.stringify({ report: spec.report, model: spec.model })).digest('hex')

  return {
    kind: 'PowerBIMigrationAssessment',
    version: 1,
    baselineId: fingerprint.slice(0, 16),
    sourceFingerprint: fingerprint,
    createdAt: spec.generatedAt,
    metrics: {
      pages: spec.report.pages.length,
      visuals: visuals.length,
      mappedVisuals: visuals.filter(({ visual }) => Boolean(visual.mappedKind)).length,
      unmappedVisuals: visuals.filter(({ visual }) => !visual.mappedKind).length,
      tables: tables.length,
      columns: tables.reduce((total, table) => total + table.columns.length, 0),
      calculatedColumns,
      indicators: indicators.length,
      bigNumbers: bigNumberVisuals.length,
      joins: spec.model.relationships.length,
      activeJoins: spec.model.relationships.filter((relationship) => relationship.isActive).length,
      inactiveJoins: spec.model.relationships.filter((relationship) => !relationship.isActive).length,
      filters,
      rules: filters + calculatedColumns + rlsRules,
      roles: spec.model.roles.length,
      rlsRules,
      partitions: tables.reduce((total, table) => total + table.partitions.length, 0),
      sources: sources.length,
      databricksSources: sources.filter((source) => source.connector === 'Databricks').length,
    },
    indicators,
    visualDescriptions: visuals.map(({ page, visual }) => ({ id: visualKey(page.id, visual), page: page.name, title: visual.title || '', visualType: visual.type })),
    limitations: [
      'A baseline contém definições e contagens estruturais; valores exibidos pelo Power BI não foram lidos.',
      'DAX, Power Query, interações e regras RLS foram preservados quando legíveis, mas não executados.',
      'A homologação de números exige evidências do original e do destino no mesmo contexto de filtro e período.',
    ],
  }
}
