const fs=require('node:fs');
if(process.getuid()===0){
 if(fs.existsSync('/data'))fs.chownSync('/data',1000,1000);
 process.setgroups([]);process.setgid(1000);process.setuid(1000);
}
if(!process.getuid())throw Error('Root not allowed');
require('./dna-server.cjs')(process.env).listen(Number(process.env.PORT||3000))