import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

process.env.DISABLE_SYSTEM_FONTS_LOAD = '1'
const { createCanvas, GlobalFonts, loadImage } = await import('@napi-rs/canvas')
export { loadImage }

const asset = path => fileURLToPath(new URL('../assets/' + path, import.meta.url))
for (const [file, name] of [['DMSans','GPBody'], ['DMMono-Medium','GPCode']]) {
  if (!GlobalFonts.registerFromPath(asset('fonts/' + file + '.ttf'), name)) throw Error(file + ' missing')
}
const svg = await readFile(asset('brand-mark.svg'), 'utf8')
const mark = color => loadImage(Buffer.from(svg.replace('<svg ', '<svg width="1024" height="1024" ')
  .replace('#f04b16', color)))
export const orange = '#f04b16', blue = '#102b72', paper = '#fff6e3', pine = '#142f28'
const logo = await mark(orange), reversed = await mark(paper)
export const artwork = {}
for (const name of ['thread','parcel','terminal']) artwork[name] = await loadImage(asset(name + '.png'))

export const formats = {
  x: [1600,900], facebook: [1200,630], square: [1080,1080],
  instagram: [1080,1350], tiktok: [1080,1920]
}

export function sheet(w,h,bg) {
  const c = createCanvas(w,h).getContext('2d')
  c.fillStyle = bg
  c.fillRect(0,0,w,h)
  c.imageSmoothingQuality = 'high'
  return c
}

export function image(c, name, x,y,size) {
  const i = artwork[name], scale = size / Math.max(i.width,i.height)
  c.drawImage(i, x - i.width*scale/2, y - i.height*scale/2, i.width*scale, i.height*scale)
}

export function type(c, size, weight=700, tracking=-0.039) {
  c.font = weight === 'mono' ? '500 '+size+'px GPCode' : weight+' '+size+'px GPBody'
  c.wordSpacing = (weight === 'mono' ? 0 : size*0.052) + 'px'
  c.letterSpacing = (weight === 'mono' ? 0 : size*tracking) + 'px'
}

export function line(c, text, x, y, max, size, color, weight=700, align='left', min=15) {
  for (; size >= min; size--) {
    type(c,size,weight)
    if (c.measureText(text).width <= max) {
      c.textAlign = align
      c.fillStyle = color
      c.fillText(text,x,y)
      return
    }
  }
  throw Error('Text exceeds reserved area: '+text)
}

export function wrap(c, text, width, maxSize, minSize, maxLines) {
  for(let size=maxSize;size>=minSize;size--){
    type(c,size,600,-0.032)
    const parts = text.split(/\s+/)
    const lines = []
    let current = ''
    for(const word of parts){
      const next = current ? current+' '+word : word
      if(c.measureText(next).width>width){
        if(current) lines.push(current)
        current=word
      } else current=next
    }
    lines.push(current)
    if(lines.length <= maxLines && lines.every(l=>c.measureText(l).width<=width)) {
      // Move a word to a very short last line when that improves balance.
      for (let i=lines.length-1;i>0;i--){
        const prev=lines[i-1].split(' ')
        while(prev.length>1){
          const next=prev.at(-1)+' '+lines[i]
          if(c.measureText(next).width >= c.measureText(lines[i-1]).width) break
          prev.pop()
          lines[i-1]=prev.join(' ')
          lines[i]=next
        }
      }
      return {size,lines}
    }
  }
  throw Error('Title needs editorial review: '+text)
}

export function wordmark(c,x,y,size,ink) {
  c.drawImage(logo,x,y,size,size)
  c.textAlign='left'
  type(c,size,850,-0.059)
  const left=x+size*1.25
  c.fillStyle=ink
  c.fillText('get',left,y+size*0.81)
  c.fillStyle=orange
  c.fillText('patched',left+c.measureText('get').width,y+size*0.81)
}

export function avatar(size,background) {
  const c=sheet(size,size,background)
  c.drawImage(background===orange ? reversed : logo,size*.19,size*.19,size*.62,size*.62)
  return c.canvas
}

export function rule(c,x,x2,y,color) {
  c.fillStyle=color
  c.fillRect(x,y,x2-x,2)
}

export function arrow(c,x,y,s,color) {
  c.strokeStyle=color
  c.lineWidth=s*.13
  c.beginPath()
  c.moveTo(x,y)
  c.lineTo(x+s,y-s)
  c.moveTo(x,y-s)
  c.lineTo(x+s,y-s)
  c.lineTo(x+s,y)
  c.stroke()
}

function headline(c,text,x,y,width,max,min,count,ink) {
  const {size,lines}=wrap(c,text,width,max,min,count)
  c.textAlign='left'
  c.fillStyle=ink
  lines.forEach((value,i)=>c.fillText(value,x,y+i*size*1.12))
}

export function post(record,format,art='thread', scaleFactor=1,theme='light'){
  const [w,h]=formats[format]
  if (!['light','dark'].includes(theme)) throw Error('Unknown theme')
  const night=theme==='dark'
  const ink=night?paper:art==='terminal'?blue:pine
  const accent=night?'#ff875a':'#bc390f'
  const c=sheet(w*scaleFactor,h*scaleFactor,night?'#101e38':paper)
  const wide=w>h, tall=h>w*1.5, square=w===h
  // Scale a landscape master to the exact output. Portrait masters reserve room for social controls.
  const scale=wide ? h/840 : 1
  c.scale(scale*scaleFactor,scale*scaleFactor)
  const width=w/scale, left=wide?77:80, right=width-(tall?165:left)
  const top=wide?60:tall?250:68
  const foot=wide?690:tall?1415:h-189
  const brandSize=wide?46:51
  wordmark(c,left,top,brandSize,ink)
  line(c,record.label.toUpperCase(),right,top+brandSize*.79,right-left-brandSize*6.4,wide?26:29,ink,'mono','right',20)
  rule(c,left,right,top+brandSize+42,ink)

  function illustration(x,y,size) {
    if(night) {
      c.fillStyle='#ffdfb8'
      c.beginPath()
      c.arc(x,y,size*.495,0,Math.PI*2)
      c.fill()
      size *= .84
    }
    image(c,art,x,y,size)
  }
  if(wide){
    const textWidth=width*.52
    illustration(width*.765,418,505)
    line(c,record.source,left-5,365,textWidth,184,ink,840,'left',56)
    line(c,record.reference,left,446,textWidth,43,accent,'mono','left',27)
    headline(c,record.title,left,529,textWidth,43,29,3,ink)
  } else {
    const midX=(left+right)/2
    const artSize=tall?458:square?336:415
    const titleY=tall?1024:square?612:786
    illustration(midX,top+(tall?349:square?283:342),artSize)
    line(c,record.source,midX,titleY,right-left, square?117:155,ink,840,'center',56)
    line(c,record.reference,midX,titleY+(square?76:80),right-left,43,accent,'mono','center',29)
    const {size,lines}=wrap(c,record.title,right-left, square?43:48,31,square?2:3)
    const areaTop=titleY+(square?101:109)
    const center=(areaTop+foot)/2
    c.fillStyle=ink
    c.textAlign='center'
    lines.forEach((value,i)=>c.fillText(value,midX,center+size*(.32+(i-(lines.length-1)/2)*1.12)))
  }
  rule(c,left,right,foot,ink)
  line(c,record.platform,left,foot+54,(right-left)*.59,wide?31:34,ink,740)
  line(c,record.detail,left,foot+99,(right-left)*.72,wide?25:27,ink,'mono','left',18)
  line(c,'getpatched.dev',right-41,foot+54,(right-left)*.37,wide?33:34,ink,750,'right')
  arrow(c,right-23,foot+52,21,orange)
  return c.canvas
}
