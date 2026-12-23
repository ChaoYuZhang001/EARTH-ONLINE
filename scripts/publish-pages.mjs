// Build an independent Pages tree from committed blobs, never from the user's
// working directory. No branch switches, credentials, force pushes or site secrets.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

const repo='ChaoYuZhang001/EARTH-ONLINE'
const url='https://github.com/'+repo
const ref='refs/heads/gh-pages'
const scratch=mkdtempSync(join(tmpdir(),'earth-pages-'))
const env={...process.env,GIT_INDEX_FILE:join(scratch,'index')}
const git=(args,input)=>execFileSync('git',args,{env,input,encoding:'utf8',maxBuffer:2**22,stdio:['pipe','pipe','inherit']}).trimEnd()
const rev=name=>git(['rev-parse','--verify',name])
const hash=text=>git(['hash-object','-w','--stdin'],text)
const add=(file,oid)=>git(['update-index','--add','--cacheinfo','100644',oid,file])
const fileAt=(commit,path)=>git(['show',commit+':'+path])
const change=(text,before,after)=>{
  assert(text.includes(before),'Missing site link '+before)
  return text.replace(before,after)
}
try{
  for(const arg of [[],['--push']]){
    const remote=git(['remote','get-url',...arg,'origin'])
    assert([url,url+'.git','git@github.com:'+repo+'.git'].includes(remote),'Unexpected origin for '+repo)
  }
  const source=rev('HEAD')
  const refs=git(['ls-remote','--heads','origin','refs/heads/main',ref]).split('\n')
  const remoteHead=branch=>refs.find(row=>row.endsWith('\t'+branch))?.split('\t')[0]
  assert.equal(source,remoteHead('refs/heads/main'),'Push the verified revision to main before publishing')
  const previous=remoteHead(ref)
  if(previous)git(['fetch','--quiet','--no-tags','origin',ref])
  git(['read-tree',source+':dist'])
  add('.nojekyll',hash(''))
  for(const path of ['docs/cover.jpg','public/earth.svg','showcase.mp4','reports/showcase.srt','reports/stress-500.json','reports/sensitivity.json','reports/endings.json','examples/studio.json','examples/newborn.json','EarthOnline.html','THIRD_PARTY.txt']){
    add(path,rev(source+':'+path))
  }
  const player=change(change(change(fileAt(source,'Start.html'),'href="EarthOnline.html"','href="./"'),'href="README.md"','href="'+url+'#readme"'),'preload="auto"','preload="metadata"')
  add('Start.html',hash(player+'\n'))
  add('reports/validation.html',hash(change(fileAt(source,'reports/validation.html'),'href="../EarthOnline.html"','href="../"')+'\n'))
  const tree=git(['write-tree'])
  const count=git(['ls-tree','-r','--name-only',tree]).split('\n').length
  console.log('Pages content:',tree,'('+count+' files)')
  if(previous && rev(previous+'^{tree}')===tree){
    console.log('Already published at',previous)
  }else if(process.argv.includes('--dry-run')){
    console.log(git(['ls-tree','-r','--name-only',tree]))
  }else{
    const commit=git(['commit-tree',tree,...(previous?['-p',previous]:[]),'-m','Publish Earth Online from '+source])
    git(['push','origin',commit+':'+ref])
    assert.equal(git(['ls-remote','origin',ref]).split('\t')[0],commit)
    console.log('Published gh-pages',commit)
  }
}finally{
  rmSync(scratch,{recursive:true,force:true})
}
