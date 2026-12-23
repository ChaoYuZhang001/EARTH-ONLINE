import { random } from '../game/random.ts'

export function surface(w:number,h:number) {
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas
}
export function mix(a:string,b:string,t:number) {
  const q=Math.min(1,Math.max(0,t))
  let c='#'
  for(let i=1;i<=5;i+=2){
    const v=parseInt(a.slice(i,i+2),16),w=parseInt(b.slice(i,i+2),16)
    c+=Math.round(v+(w-v)*q).toString(16).padStart(2,'0')
  }
  return c
}
export class Pixel {
  canvas:HTMLCanvasElement
  c:CanvasRenderingContext2D
  w:number
  h:number
  rng:number
  constructor(canvas:HTMLCanvasElement,seed=45707) {
    this.canvas=canvas
    this.c=canvas.getContext('2d')!
    this.c.imageSmoothingEnabled=false
    this.w=canvas.width;this.h=canvas.height;this.rng=seed
  }
  f(){return random(this)}
  n(a:number,b:number){return a+Math.floor(this.f()*(b-a+1))}
  pick<T>(xs:T[]){return xs[this.n(0,xs.length-1)]}
  r(x:number,y:number,w:number,h:number,col:string) {
    this.c.fillStyle=col
    this.c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  dot(x:number,y:number,c:string){this.r(x,y,1,1,c)}
  line(x:number,y:number,x2:number,y2:number,c:string,w=1) {
    const l=Math.ceil(Math.max(Math.abs(x2-x),Math.abs(y2-y)))
    for(let i=0;i<=l;i++)this.r(x+(x2-x)*i/(l||1),y+(y2-y)*i/(l||1),w,w,c)
  }
  orb(x:number,y:number,rx:number,ry:number,c:string){
    for(let j=-Math.floor(ry);j<=ry;j++){
      const dx=Math.round(rx*Math.sqrt(1-j*j/(ry*ry||1)))
      this.r(x-dx,y+j,1+dx*2,1,c)
    }
  }
  path(points:number[][],c:string){
    const y0=Math.min(...points.map(t=>t[1])),y1=Math.max(...points.map(t=>t[1]))
    for(let y=y0;y<=y1;y++){
      const at=[]
      for(let i=0;i<points.length;i++){
        const [x0,ya]=points[i], [x1,yb]=points[(i+1)%points.length]
        if(ya===yb||y<Math.min(ya,yb)||y>=Math.max(ya,yb))continue
        at.push(x0+(y-ya)*(x1-x0)/(yb-ya))
      }
      at.sort((a,b)=>a-b)
      for(let i=1;i<at.length;i+=2)this.r(at[i-1],y,Math.round(at[i])-Math.round(at[i-1])+1,1,c)
    }
  }
  halo(x:number,y:number,r:number,c:string,a:number) {
    const grad=this.c.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,c);grad.addColorStop(1,c+'00')
    this.c.fillStyle=grad;this.c.globalAlpha=a;this.c.fillRect(x-r,y-r,r*2,r*2)
    this.c.globalAlpha=1
  }
  draw(img:HTMLCanvasElement,x=0,y=0){this.c.drawImage(img,Math.round(x),Math.round(y))}
  sprite(x:number,y:number,rows:string[],pal:Record<string,string>,size=1) {
    rows.forEach((row,j)=>{[...row].forEach((s,i)=>{
      if(pal[s])this.r(x+i*size,y+j*size,size,size,pal[s])
    })})
  }
}
