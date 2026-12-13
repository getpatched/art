import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { records, catalogue, select } from './catalogue.mjs'
import { formats, post, loadImage } from './design.mjs'

const rows = await catalogue()
const all = records(rows)
const example = {package:'libgit2',target:'ubuntu-focal-amd64',patch:'CVE-2026-53584'}

test('one distinct selector per target or patch, all social layouts fit', () => {
  assert.ok(all.length > 0)
  for(const item of all){
    const lookup = {package:item.source,patch:item.patch,target:item.target || 'unselected'}
    assert.equal(select(all, lookup), item)
    assert.ok(item.url.includes('/'+item.commit))
    assert.ok(item.alt.includes(item.label))
    for (const [format,[w,h]] of Object.entries(formats)){
      const rendered = post(item,format,'thread',0.1)
      assert.deepEqual([rendered.width,rendered.height],[w/10,h/10])
    }
  }
})

test('selection never guesses a target or claims historical work is current', () => {
  assert.throws(()=>select(all,{package:'libgit2',patch:example.patch}),/Ambiguous/)
  assert.throws(()=>select(all,{...example,patch:'CVE-0000-0000'}),/No matching/)
  assert.equal(select(all,example).label,'Security patch')
  assert.equal(select(all,{package:'libarchive',patch:'zstd-test-size-tolerance'}).label,'Build compatibility')
  for(const [state,label] of [['baseline','CI baseline'],['retired','Retired recipe'],['unselected','Unselected patch']]){
    assert.ok(all.some(item=>item.state===state))
    assert.ok(all.filter(item=>item.state===state).every(item=>item.label===label))
  }
  const both=select(all,{package:'libxml2',patch:'CVE-2025-49796'})
  assert.ok(both.alt.includes('CVE-2025-49794'))
  assert.ok(both.alt.includes('CVE-2025-49796'))
})

test('invalid input and unrenderable copy fail closed', () => {
  const row=rows.find(r=>r.state==='recipe')
  assert.throws(()=>select(all,{package:'curl',patch:'Source package'}),/No matching/)
  assert.throws(()=>select(all,{package:'libarchive',patch:'Build compatibility'}),/No matching/)
  for(const id of [undefined, '', 'contains spaces']){
    assert.throws(()=>records([{...row,patches:[{...row.patches[0],id}]}]),/Invalid patch/)
  }
  assert.throws(()=>records([{...row,commit:'main'}]))
  assert.throws(()=>records([{...row,patches:[{...row.patches[0],file:'../foo.patch'}]}]))
  assert.throws(()=>post({...select(all,example),title:'x'.repeat(500)},'square'),/editorial review/)
})

test('CLI creates five full-size PNGs with source metadata and protects existing directories',async()=>{
  const base=await mkdtemp(join(tmpdir(),'getpatched-art-'))
  const path=join(base,'post')
  try {
    const run=()=>spawnSync(process.execPath,['scripts/post.mjs','--package='+example.package,
      '--patch='+example.patch,'--target='+example.target,'--out',path],{encoding:'utf8',timeout:30000})
    const first=run()
    assert.equal(first.status,0,first.stderr)
    for(const [name,[width,height]] of Object.entries(formats)){
      const file=join(path,name+'-'+width+'x'+height+'.png')
      const img=await loadImage(file)
      assert.deepEqual([img.width,img.height],[width,height])
    }
    const meta=JSON.parse(await readFile(join(path,'record.json')))
    assert.equal(meta.sha256,select(all,example).sha256)
    assert.ok((await readFile(join(path,'caption.txt'),'utf8')).includes(meta.url))
    assert.ok((await readFile(join(path,'alt.txt'),'utf8')).includes(meta.title))
    assert.match(run().stderr,/preserve existing/)
  } finally { await rm(base,{recursive:true,force:true}) }
})

test('both themes work across the catalogue and unknown themes fail', () => {
  for(const item of all) for (const format of Object.keys(formats))
    assert.ok(post(item, format, 'thread', .1, 'dark').width)
  const record=select(all,example)
  const light=post(record,'square','thread',.1,'light').toBuffer('image/png')
  const dark=post(record,'square','thread',.1,'dark').toBuffer('image/png')
  assert.notDeepEqual(light,dark)
  assert.throws(()=>post(record,'square','thread',.1,'other'),/Unknown theme/)
})

test('workflow defaults to light for older callers without theme input', async () => {
  const script=await readFile('.github/workflows/art.yml','utf8')
  assert.match(script,/options: \[light, dark\]\s+default: light/)
  assert.ok(script.includes('"--theme=${THEME:-light}"'))
})

test('an empty workflow illustration leaves the package overview choice to the CLI', async () => {
  const script=await readFile('.github/workflows/art.yml','utf8')
  assert.ok(script.includes('"--art=$ART"'))
  const base=await mkdtemp(join(tmpdir(),'getpatched-overview-'))
  try {
    const path=join(base,'overview')
    const result=spawnSync(process.execPath,['scripts/post.mjs','--package=openssh','--target=debian-trixie-amd64',
      '--art=','--format=square','--out',path],{encoding:'utf8',timeout:30000})
    assert.equal(result.status,0,result.stderr)
    assert.equal(JSON.parse(await readFile(join(path,'record.json'))).art,'parcel')
  } finally { await rm(base,{recursive:true,force:true}) }
})
