const vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const js=fs.readFileSync('pipa.html','utf8').split('<script>')[1].split('</script>')[0]
for(const lang of ['pt','en','es'])test('Love Match screens '+lang,()=>{
const main={focus(){},style:{}},link={},sel={}
const context={URLSearchParams,matchMedia:()=>({matches:true}),document:{documentElement:{},querySelector:s=>s==='select'?sel:s==='#pairLink'?link:main,body:{}},location:{hash:'#love',search:'?lang='+lang},assert,history:{replaceState(){}},localStorage:{getItem(){},setItem(){}},scrollTo(){},clearTimeout,setTimeout(){}}
vm.runInNewContext(js.slice(0,js.lastIndexOf('init()')).replace('const pairReady=false','const pairReady=true')+`
assert(modes().includes("choosePair('distance')"))
for(const mode of ['distance','gift','together']){
 choosePair(mode);assert(main.innerHTML.includes("newPair('"+mode+"')"))
 pair={mode,role:'owner',paid:false}
 pairScreen()
 if(mode==='gift'){assert(main.innerHTML.includes('guarded(payPair)'));pair.paid=true;pairScreen()}
 for(let i=0;i<(mode==='together'?30:15);i++){
 if(i===15){phase=2;render()}
 assert(main.innerHTML.includes('answers.push'))
 answers.push(0);render()
 }
 assert(main.innerHTML.includes('sendPair()'))
 phase=0;answers=[];pair.submitted=true
 if(mode!=='together'){
 shareURL='https://example.org/#invite=demo';pairScreen()
 assert.equal(document.querySelector('#pairLink').value,shareURL)
 inviteScreen();assert(main.innerHTML.includes('joinPair'))
 pair.role='guest';pair.submitted=false;pairScreen()
 assert.equal(phase,2);assert(main.innerHTML.includes('answers.push'))
 phase=0;pair.submitted=true
 }
 pair.scores=[6,5,4,3,2];pairScreen()
 assert(main.innerHTML.includes('67%'))
 pair.paid=true;pairScreen();assert(main.innerHTML.includes('recover()'))
}
`,context)
})