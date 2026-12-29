import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { Mutex } from './Mutex.js'

/**
 * xterm.js based terminal output for the execution dialog.
 *
 * the xterm.js methods for write(), reset() and clear() appear to be async,
 * but they do not return a Promise and instead use a callback. When calling
 * these methods in quick succession, the output can get garbled due to race
 * conditions.
 *
 * To avoid this, this class uses Mutex around those methods to ensure that
 * only one write OR reset is executed at a time, is completed, and the calls
 * occour in sequential order.
 */
export class OutputTerminal {
  constructor () {
    this.writeMutex = new Mutex()

    // Read terminal configuration from webUiSettings (provided via environment variables)
    // Falls back to defaults if not set
    const scrollback = parseInt((window.settings && window.settings.TerminalScrollback) || '10000', 10)
    const cols = parseInt((window.settings && window.settings.TerminalCols) || '200', 10)
    const rows = parseInt((window.settings && window.settings.TerminalRows) || '40', 10)

    this.terminal = new Terminal({
      convertEol: true,
      scrollback: scrollback,
      cols: cols,
      rows: rows
    })

    // Store original dimensions for horizontal scrolling
    this.configuredCols = cols
    this.configuredRows = rows

    const fitAddon = new FitAddon()
    this.terminal.loadAddon(fitAddon)
    this.terminal.fit = fitAddon
  }

  async write (out, then) {
    const unlock = await this.writeMutex.lock()

    try {
      await new Promise(resolve => {
        this.terminal.write(out, () => {
          resolve()
        })
      })
    } finally {
      unlock()
      if (then) {
        then()
      }
    }
  }

  async reset () {
    const unlock = await this.writeMutex.lock()

    try {
      await new Promise(resolve => {
        this.terminal.clear()
        this.terminal.reset()
        resolve()
      })
    } finally {
      unlock()
    }
  }

  fit () {
    // Don't let fit() reduce terminal width below configured cols
    // This enables horizontal scrolling for long lines
    this.terminal.fit.fit()

    // After fitting, restore the configured column width if fit made it smaller
    if (this.terminal.cols < this.configuredCols) {
      this.terminal.resize(this.configuredCols, this.terminal.rows)
    }
  }

  open (el) {
    this.terminal.open(el)
  }

  resize (cols, rows) {
    this.terminal.resize(cols, rows)
  }
}
