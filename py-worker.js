'use strict';
// Runs Python in the background so a never-ending loop can be stopped without freezing the app.
importScripts('pyodide/pyodide.js');

const HELPERS = `
import io, contextlib

def _run(src):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        exec(src, {"__name__": "__main__"})
    return buf.getvalue()

def _call(fn, *args):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        result = fn(*args)
    return buf.getvalue(), result
`;

let py, runHelper, callHelper;
const boot = loadPyodide({ indexURL: new URL('pyodide/', self.location.href).href })
  .then((p) => {
    py = p;
    py.runPython(HELPERS);
    runHelper = py.globals.get('_run');
    callHelper = py.globals.get('_call');
    postMessage({ type: 'ready' });
    return true;
  })
  .catch((e) => {
    postMessage({ type: 'bootError', error: String(e) });
    return false;
  });

self.onmessage = async (e) => {
  const { id, code, check } = e.data;
  if (!(await boot)) return;
  let out = '';
  const dec = new TextDecoder();
  const sink = { write: (buf) => { out += dec.decode(buf, { stream: true }); return buf.length; } };
  py.setStdout(sink);
  py.setStderr(sink);

  const ns = py.globals.get('dict')();
  ns.set('__name__', '__main__');
  let error = null, pass = null, failMsg = null;
  try {
    py.runPython(code, { globals: ns });
  } catch (err) {
    error = String((err && err.message) || err);
  }
  if (!error && check) {
    const shown = out;
    ns.set('_out', out);
    ns.set('_code', code);
    ns.set('_run', runHelper);
    ns.set('_call', callHelper);
    try {
      py.runPython(check, { globals: ns });
      pass = true;
    } catch (err) {
      pass = false;
      failMsg = String((err && err.message) || err);
    }
    out = shown; // never show what the check printed
  }
  ns.destroy();
  postMessage({ type: 'result', id, out, error, pass, failMsg });
};
