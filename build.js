const fs=require('node:fs');
const {items,score}=require('./quiz');
const template=fs.readFileSync(__dirname+'/index.html','utf8');
function build(preview=false){
  return template.replace('</style>',fs.readFileSync(__dirname+'/nexo.css','utf8')+'</style>').replace('__QUESTIONS__',JSON.stringify(items.map(q=>q.slice(0,4))))
    .replace('__OFFLINE__',preview?'(()=>{const items='+JSON.stringify(items)+';return '+score.toString()+'})()':'null');
}
if(require.main===module)fs.writeFileSync('Nexo.html',build(true));
module.exports=build;