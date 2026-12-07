const runtime = require('../../process')

const entries = {
  ready() {},
  early(ipc, ready) {
    ready()

    return new Promise(() => {})
  },
  echo(ipc) {
    ipc.on('data', (data) => ipc.write(data))
  },
  error() {
    throw new Error('boom')
  },
  stop(ipc) {
    return () => ipc.write(Buffer.from('goodbye'))
  },
  stall() {
    return () => new Promise(() => {})
  },
  throws(ipc) {
    ipc.on('data', () =>
      setTimeout(() => {
        throw new Error('boom')
      })
    )
  },
  rejects(ipc) {
    ipc.on('data', () => {
      Promise.reject(new Error('boom'))
    })
  },
  handles(ipc) {
    const onerror = (err) => ipc.write(Buffer.from(err.message))

    Bare.on('uncaughtException', onerror).on('unhandledRejection', onerror)

    ipc.on('data', (data) =>
      setTimeout(() => {
        if (data.toString() === 'throw') throw new Error('thrown')
        else Promise.reject(new Error('rejected'))
      })
    )
  }
}

const loaders = {
  esm: () => require('./esm.mjs'),
  transpiled: () => require('./transpiled.js'),
  import: () => import('./esm.mjs')
}

const mode = Bare.argv[2]

const ipc = runtime.attach(Bare.IPC)

ipc.run(loaders[mode] || (() => entries[mode]), ipc)
