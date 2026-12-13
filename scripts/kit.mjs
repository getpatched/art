import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { loadImage, avatar, formats, sheet, line, wordmark, image, arrow, blue, paper, pine, orange, post } from './design.mjs'
import { catalogue, records, select } from './catalogue.mjs'

const ads = {
  backports: {
    ink:blue, art:'terminal', bg:'#ffe1c1',
    lines:['Good software','deserves a','longer life.'],
    copy:['Security backports for selected','Ubuntu and Debian packages.'],
    link:'getpatched.dev'
  },
  requests: {
    ink:pine, art:'parcel', bg:'#d9e8d6',
    lines:['Which package','needs a fix?'],
    copy:['Tell us the package, version','and Linux release you use.'],
    link:'getpatched.dev/requests'
  }
}

function ad(name,format){
  const [w,h]=formats[format], {ink,art,bg,lines,copy,link}=ads[name]
  const wide=w>h, tall=h>w*1.5, square=w===h
  const c=sheet(w,h,bg)
  const scale=wide?h/840:1
  c.scale(scale,scale)
  const width=w/scale, x=wide?77:80, y=tall?245:70
  wordmark(c,x,y,wide?48:55,ink)
  const base=wide?744:tall?1470:h-85
  const share=wide?width*.53:width-2*x
  const sub=base-(wide?176:158)
  const heading=sub-(wide?110:square?95:115)
  if (wide) image(c,art,width*.765,414,Math.min(width*.43,700))
  else {
    const top=y+75, bottom=heading-(lines.length-1)*(square?91:120)-(square?80:105)
    const size=Math.min(bottom-top-15,660)
    image(c,art,width*.54,(top+bottom)/2,size)
  }
  const size=wide?101:square?94:119
  lines.forEach((value,i)=>line(c,value,x-4,heading-(lines.length-1-i)*size*.96,share,size,ink,840))
  copy.forEach((value,i)=>line(c,value,x,sub+i*49,share,43,ink,540))
  line(c,link,x+55,base,share-55,wide?37:41,ink,810)
  arrow(c,x+3,base-3,29,orange)
  return c.canvas
}

function banner(w,h) {
  const c=sheet(w,h,paper)
  c.scale(w/1500,h/500)
  // Leave the bottom left open for the profile-photo overlay.
  wordmark(c,344,104,57,blue)
  line(c,'Good software deserves',340,277,742,71,blue,820)
  line(c,'a longer life.',340,353,720,71,blue,820)
  image(c,'terminal',1253,245,420)
  return c.canvas
}

async function save(file,canvas){
  await mkdir(dirname(file),{recursive:true})
  await writeFile(file,canvas.toBuffer('image/png'))
}
for (const [key,color] of Object.entries({paper,blue,orange})) {
  for (const size of [400,1024]) await save('profiles/'+key+'-'+size+'.png',avatar(size,color))
}
await save('profiles/x-header-1500x500.png',banner(1500,500))
for (const key of Object.keys(ads)) {
  for (const [format,dimensions] of Object.entries(formats))
    await save('ads/'+key+'/'+format+'-'+dimensions.join('x')+'.png',ad(key,format))
}
const sample=select(records(await catalogue()),{package:'libgit2',patch:'CVE-2026-53584',target:'ubuntu-focal-amd64'})
for (const [format,dimensions] of Object.entries(formats))
  await save('examples/libgit2/'+format+'-'+dimensions.join('x')+'.png',post(sample,format))

await writeFile('examples/libgit2/record.json',JSON.stringify({...sample,art:'thread',theme:'light'},null,2)+'\n')
await writeFile('examples/libgit2/alt.txt',sample.alt+'\n')
await writeFile('examples/libgit2/caption.txt',sample.caption+'\n')

// Preview uses the actual exported PNGs.
const board=sheet(1626,916,'#edeae2')
for (const [path,x,y,w,h] of [
  ['profiles/blue-400',30,30,190,190],['profiles/paper-400',30,237,190,190],
  ['profiles/orange-400',30,444,190,190],
  ['ads/backports/instagram-1080x1350',244,30,484,605],
  ['examples/libgit2/tiktok-1080x1920',752,30,340,605],
  ['ads/requests/instagram-1080x1350',1116,30,480,605],
  ['profiles/x-header-1500x500',30,659,681,227],
  ['examples/libgit2/x-1600x900',735,659,404,227],
  ['ads/requests/facebook-1200x630',1163,659,433,227]
]) board.drawImage(await loadImage(path+'.png'),x,y,w,h)
await save('preview.png',board.canvas)
