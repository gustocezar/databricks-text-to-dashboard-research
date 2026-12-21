#!/usr/bin/env python3
"""Valida desenhos locais sem executar rede, modelos, stores ou homologações."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ANALYSIS = ROOT / 'powerbi-models' / 'analysis'
REPO = ROOT


def load(path: Path):
    return json.loads(path.read_text(encoding='utf-8'))


acquisition = load(ANALYSIS / 'matriz-suporte-aquisicao.json')
multiuser = load(ANALYSIS / 'matriz-aceite-multiusuario.json')
backlog = load(ANALYSIS / 'backlog-versao-madura.json')
history = load(REPO / 'melhoria-continua' / 'registros.json')

assert acquisition['kind'] == 'AcquisitionSupportMatrix'
assert acquisition['recordStatus'] == 'proposed-not-executed'
assert acquisition['realPilotExecutable'] is False
assert acquisition['humanDecisionDependencies']['pendingCount'] == 20
assert acquisition['noCloudOrModelCallsExecuted'] is True
assert len(acquisition['capabilities']) >= 15
capability_ids = [item['id'] for item in acquisition['capabilities']]
assert len(capability_ids) == len(set(capability_ids))
assert all(item['localState'] and item['realState'] and item['limits'] for item in acquisition['capabilities'])
assert not any(key in acquisition for key in ('rows', 'data', 'expression'))

assert multiuser['kind'] == 'MultiuserAcceptanceMatrix'
assert multiuser['recordStatus'] == 'proposed-not-executed'
assert multiuser['environment']['state'] == 'not-provisioned'
assert multiuser['environment']['requiredReplicas'] == 2
assert len(multiuser['environment']['requiredIdentities']) == 3
assert all(identity['realIdentity'] is None for identity in multiuser['environment']['requiredIdentities'])
assert multiuser['cloudChangesExecuted'] is False
assert multiuser['realIdentityTestsExecuted'] is False
assert len(multiuser['cases']) >= 12
case_ids = [case['id'] for case in multiuser['cases']]
assert len(case_ids) == len(set(case_ids))
assert all(case['status'].startswith('blocked-') for case in multiuser['cases'])
assert all(case['evidenceRequired'] for case in multiuser['cases'])

for history_id in ('PBI-005', 'GOV-001'):
    record = next(item for item in history if item['id'] == history_id)
    assert record['status'] == 'open'
    assert len(record['double_diamond']) == 4

items = {item['id']: item for item in backlog['items']}
assert items['B1']['status'] != 'done'
assert items['B2']['status'] != 'done'
assert items['B3']['status'] == 'done'

for relative in (
    'docs/adr/PBI-005-aquisicao-reconciliacao.md',
    'docs/adr/GOV-001-sessoes-multiusuario.md',
):
    text = (REPO / relative).read_text(encoding='utf-8')
    assert '**Status:** proposto' in text
    assert 'Gates para mudar o status' in text

print(json.dumps({
    'ok': True,
    'acquisitionCapabilities': len(capability_ids),
    'multiuserCases': len(case_ids),
    'realPilotExecutable': acquisition['realPilotExecutable'],
    'realIdentityTestsExecuted': multiuser['realIdentityTestsExecuted'],
    'cloudChangesExecuted': False,
    'B1': items['B1']['status'],
    'B2': items['B2']['status'],
    'B3': items['B3']['status'],
}, ensure_ascii=False, indent=2))
