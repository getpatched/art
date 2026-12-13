import { parseArgs } from 'node:util'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { catalogue, records, select } from './catalogue.mjs'
import { artwork, formats, post } from './design.mjs'

const str = {type:'string'}
const {values: opts} = parseArgs({options:{
  package:str, patch:str, target:str, art:str, theme:str, format:str, out:str,
  list:{type:'boolean'}, live:{type:'boolean'}, help:{type:'boolean'}
}})
if (opts.help || (!opts.list && !opts.package)) {
  console.log('npm run post -- --list [--package NAME] [--live]\n' +
    'npm run post -- --package NAME [--patch ID_OR_CVE] [--target TARGET] [--live]\n' +
    '  [--theme light|dark] [--art thread|terminal|parcel] [--format x|facebook|square|instagram|tiktok] [--out NEW_DIRECTORY]')
  if (!opts.help) process.exitCode = 1
} else {
  try {
    const items = records(await catalogue(opts.live))
    if (opts.list) {
      for (const r of items.filter(r => !opts.package || opts.package === r.source))
        console.log([r.source, r.target || 'unselected', r.patch || '-', r.label, r.reference].join('\t'))
    } else {
      const item = select(items, opts)
      const art = opts.art || (item.patch ? 'thread' : 'parcel')
      if (!Object.hasOwn(artwork,art)) throw Error('Unknown artwork')
      const names = opts.format ? [opts.format] : Object.keys(formats)
      const images = names.map(name => {
        if (!Object.hasOwn(formats,name)) throw Error('Unknown format')
        return [name + '-' + formats[name].join('x') + '.png',post(item,name,art,1,opts.theme).toBuffer('image/png')]
      })
      const folder = opts.out || 'out'
      await mkdir(folder)
      for (const [file,bytes] of images) await writeFile(join(folder,file),bytes)
      await writeFile(join(folder,'record.json'),JSON.stringify({...item,art,theme:opts.theme || 'light'},null,2)+'\n')
      await writeFile(join(folder,'caption.txt'),item.caption+'\n')
      await writeFile(join(folder,'alt.txt'),item.alt+'\n')
      console.log('Saved '+images.length+' PNG(s), caption, alt text and source details in '+folder)
    }
  } catch (error) {
    console.error(error.code === 'EEXIST' ? 'Choose a new --out directory to preserve existing files.' : error.message)
    process.exitCode = 1
  }
}
