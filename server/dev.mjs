import {spawn} from 'node:child_process'

const processes = ['dev:api','dev:web'].map(script=>spawn('npm',['run',script],{stdio:'inherit',detached:true}))
let stopping = false
function shutdown(code) {
  if (stopping) return
  stopping = true
  process.exitCode = code
  for (const child of processes) {
    if (child.pid && child.exitCode===null && child.signalCode===null) {
      try {process.kill(-child.pid,'SIGTERM')} catch (error) {if(error.code!=='ESRCH') throw error}
    }
  }
}
for (const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>shutdown(0))
for (const child of processes) {
  child.on('exit',code=>shutdown(code??1))
  child.on('error',error=>{console.error(error.message);shutdown(1)})
}
