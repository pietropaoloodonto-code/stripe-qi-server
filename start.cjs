const fs = require('node:fs');
// The mounted Railway volume replaces the directory created during build.
if (process.getuid() === 0) {
  fs.chownSync('/data',1000,1000);
  process.setgroups([]);
  process.setgid(1000);
  process.setuid(1000);
}
if (process.getuid() === 0) throw Error('Refusing to serve as root');
const app = require('./server')(process.env);
app.listen(Number(process.env.PORT || 3000));