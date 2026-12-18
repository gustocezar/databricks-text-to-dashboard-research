import { useRef, useState } from 'react'
import { ArrowRight, FileArchive, FileUp, Link2, LoaderCircle, LockKeyhole, ShieldCheck } from 'lucide-react'
import { POWERBI_MAX_FILE_BYTES, type PowerBIReportSpec } from '../../shared/powerbi'
import { api } from '../lib/api'

interface Props {
  onAnalyzed: (spec: PowerBIReportSpec) => void
}

export function PowerBIImport({ onAnalyzed }: Props) {
  const [sourceMode, setSourceMode] = useState<'file' | 'link'>('file')
  const [file, setFile] = useState<File | null>(null)
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const chooseFile = (selected: File | null) => {
    setError('')
    if (!selected) return setFile(null)
    if (!/\.(?:pbix|pbit|zip)$/i.test(selected.name)) {
      setFile(null)
      return setError('Escolha um arquivo .pbix, .pbit ou um .zip de projeto PBIP.')
    }
    if (selected.size > POWERBI_MAX_FILE_BYTES) {
      setFile(null)
      return setError('O arquivo excede o limite de 100 MB.')
    }
    setFile(selected)
  }

  const analyzeFile = async () => {
    if (!file) return setError('Selecione um arquivo para analisar.')
    setBusy(true); setError('')
    try {
      const spec = await api<PowerBIReportSpec>(`/api/powerbi/import?filename=${encodeURIComponent(file.name)}`, {
        method: 'POST', body: file, headers: { 'Content-Type': 'application/octet-stream' },
      })
      onAnalyzed(spec)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível analisar o arquivo.')
    } finally { setBusy(false) }
  }

  const analyzeLink = async () => {
    if (!link.trim()) return setError('Cole o link do relatório Power BI.')
    setBusy(true); setError('')
    try {
      await api('/api/powerbi/online', { method: 'POST', body: JSON.stringify({ url: link.trim() }) })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível analisar o link.')
    } finally { setBusy(false) }
  }

  return <section className="powerbi-import" aria-labelledby="powerbi-import-title">
    <div className="page-heading"><div><p className="overline">POWER BI → DATABRICKS</p><h1 id="powerbi-import-title">Reconstrua a partir do relatório original.</h1><p>Envie o arquivo para inventariar páginas, visuais, modelo, DAX, relacionamentos, RLS e linhagem. Depois compare sete rotas de migração e coexistência.</p></div></div>
    <div className="powerbi-source-switch" role="tablist" aria-label="Origem do relatório">
      <button type="button" role="tab" aria-selected={sourceMode === 'file'} onClick={() => { setSourceMode('file'); setError('') }}><FileArchive size={17} />Arquivo PBIX, PBIT ou PBIP</button>
      <button type="button" role="tab" aria-selected={sourceMode === 'link'} onClick={() => { setSourceMode('link'); setError('') }}><Link2 size={17} />Link do Power BI</button>
    </div>

    {sourceMode === 'file' ? <div className="powerbi-upload-panel">
      <div className={`powerbi-dropzone ${file ? 'has-file' : ''}`} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); chooseFile(event.dataTransfer.files[0] || null) }}>
        <input ref={inputRef} id="powerbi-file" type="file" accept=".pbix,.pbit,.zip" onChange={(event) => chooseFile(event.target.files?.[0] || null)} />
        {file ? <FileArchive size={34} /> : <FileUp size={34} />}
        <strong>{file ? file.name : 'Arraste o relatório ou escolha no computador'}</strong>
        <span>{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · pronto para análise` : 'PBIX e PBIT até 100 MB · ZIP contendo .Report e .SemanticModel'}</span>
        <button className="button secondary" type="button" onClick={() => inputRef.current?.click()}>{file ? 'Escolher outro arquivo' : 'Escolher arquivo'}</button>
      </div>
      <div className="powerbi-format-notes"><article><strong>PBIX</strong><p>Recupera o layout legado quando disponível. O modelo binário exige PBIT/PBIP ou ferramentas adicionais.</p></article><article><strong>PBIT</strong><p>Melhor caminho para relatório + modelo e para a importação nativa no Databricks AI/BI.</p></article><article><strong>PBIP em ZIP</strong><p>Lê PBIR e TMDL. Não compacte credenciais, caches ou pastas locais desnecessárias.</p></article></div>
      <div className="powerbi-submit"><div><ShieldCheck size={18} /><span>O arquivo é processado em memória e não é salvo pelo aplicativo.</span></div><button className="button primary" type="button" disabled={!file || busy} onClick={analyzeFile}>{busy ? <LoaderCircle className="spin" size={18} /> : <ArrowRight size={18} />}{busy ? 'Analisando estrutura…' : 'Analisar relatório'}</button></div>
    </div> : <div className="powerbi-link-panel">
      <div className="powerbi-link-notice"><LockKeyhole size={22} /><div><strong>O acesso online depende do seu tenant Microsoft.</strong><p>Um link não concede permissão. Esta versão detecta a rota, mas ainda não possui OAuth Microsoft configurado; ela informará essa pendência sem fingir a importação.</p></div></div>
      <label className="text-field" htmlFor="powerbi-link">Link HTTPS do Power BI ou Fabric<input id="powerbi-link" type="url" value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://app.powerbi.com/groups/.../reports/..." /></label>
      <button className="button primary" type="button" disabled={!link.trim() || busy} onClick={analyzeLink}>{busy ? <LoaderCircle className="spin" size={18} /> : <Link2 size={18} />}Verificar disponibilidade do link</button>
      <p className="field-help">Para avançar agora, baixe o PBIX, exporte um PBIT ou salve como PBIP e use a opção de arquivo.</p>
    </div>}
    {busy && sourceMode === 'file' && <div className="generation-progress" role="status"><LoaderCircle className="spin" size={22} /><div><strong>Lendo somente as definições selecionadas.</strong><p>Dados embutidos e o DataModel binário não são descompactados. Arquivos grandes podem levar alguns segundos.</p></div></div>}
    {error && <div className="error-banner" role="alert"><span>{error}</span><button type="button" aria-label="Fechar erro" onClick={() => setError('')}>×</button></div>}
  </section>
}
