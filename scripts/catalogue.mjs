import { readFile } from 'node:fs/promises'

export const snapshot = new URL('../data/recipes.json', import.meta.url)
export const directory = 'https://getpatched.dev/recipes.json'

export async function catalogue(live = false) {
  if (!live) return JSON.parse(await readFile(snapshot, 'utf8'))
  const reply = await fetch(directory, {redirect:'error', signal: AbortSignal.timeout(20000)})
  if (!reply.ok) throw Error('Directory returned HTTP ' + reply.status)
  return reply.json()
}

const suites = {
  'ubuntu-focal':'Ubuntu 20.04', 'ubuntu-jammy':'Ubuntu 22.04',
  'debian-bookworm':'Debian 12', 'debian-trixie':'Debian 13'
}
export function describe(row, patch) {
  const {source, state, target, version} = row
  const sha = state === 'unselected' ? patch?.commit : row.commit
  if (!/^[a-z0-9][a-z0-9.+-]+$/.test(source) || !/^[a-f0-9]{40}$/.test(sha) ||
      !['baseline','recipe','retired','unselected'].includes(state)) throw Error('Invalid recipe identity')
  const history = state === 'unselected'
  const retired = state === 'retired'
  if (history ? target !== null : !/^(?:ubuntu|debian)-[a-z0-9-]+-(amd64|arm64)$/.test(target))
    throw Error('Invalid target')
  if (!history && !/^[0-9][0-9A-Za-z.:+~-]*$/.test(version)) throw Error('Invalid recipe version')
  if (patch && (typeof patch.id !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._+-]*$/.test(patch.id) ||
      !/^[a-zA-Z0-9._+-]+\.patch$/.test(patch.file) || !/^[\da-f]{64}$/.test(patch.sha256) ||
      !['security','build-compatibility'].includes(patch.kind) || state === 'baseline' ||
      !patch.cves.every(c => /^CVE-\d{4}-\d{4,}$/.test(c)) ||
      (patch.kind === 'security') !== Boolean(patch.cves.length) ||
      !patch.title?.trim() || /[\p{Cc}\p{Cf}]/u.test(patch.title))) throw Error('Invalid patch metadata')
  const arch = target?.split('-').at(-1)
  const os = target?.slice(0, -arch?.length - 1)
  const platform = history ? 'No selected target' : (suites[os] || os) + ' / ' + arch
  const label = history ? 'Unselected patch' : retired ? 'Retired recipe' :
    state === 'baseline' ? 'CI baseline' : !patch ? 'Package recipe' :
    patch.kind === 'security' ? 'Security patch' : 'Build compatibility'
  const title = patch?.title || (state === 'baseline' ? 'Build and installation checks' :
    row.patches.length + (row.patches.length === 1 ? ' patch in this recipe' : ' patches in this recipe'))
  const reference = patch?.cves.length ? patch.cves.join(' / ') : patch ? 'Build compatibility' : 'Source package'
  const url = 'https://github.com/getpatched/packaging-' + source +
    (patch ? '/blob/' + sha + '/patches/' + patch.file : '/tree/' + sha)
  const detail = history ? 'Patch history' : version
  const summary = [source, label, reference, platform, detail].join(' · ')
  return {source, state, target, label, title, reference, platform, detail,
    patch: patch?.id, cves: patch?.cves ?? [], commit:sha, sha256:patch?.sha256, url,
    alt: 'GetPatched. ' + summary + '. ' + title + '.',
    caption: summary + '\n' + title + '\n' + url}
}

export function records(rows) {
  return rows.flatMap(row => [
    ...(row.state === 'unselected' ? [] : [describe(row)]),
    ...row.patches.map(patch => describe(row, patch))
  ])
}

export function select(items, opts) {
  const choices = items.filter(item => item.source === opts.package &&
    (!opts.target || opts.target === (item.target ?? 'unselected')) &&
    (opts.patch ? opts.patch === item.patch || item.cves.includes(opts.patch) : !item.patch))
  if (choices.length !== 1) throw Error(choices.length ?
    'Ambiguous request. Specify --target and the exact --patch ID. Check --list.' :
    'No matching record. Check --list or --live --list.')
  return choices[0]
}
