// A press belongs to one input and one phase. Releasing it is idempotent.
export function createPress(root, doc, change) {
  let active = null
  function stop(commit = false) {
    if (!active) return
    const old = active
    active = null
    change(false)
    if (commit) old.release?.()
  }
  function bind(button, release, stopOutside) {
    const start = input => {
      if (active || doc.hidden || !button.isConnected) return
      active = { ...input, button, release, stopOutside }
      change(true)
    }
    button.oncontextmenu = e => e.preventDefault()
    button.onpointerdown = e => {
      if (active || e.button !== 0 || e.isPrimary === false) return
      try { button.setPointerCapture(e.pointerId) } catch { return }
      start({id:e.pointerId, type:e.pointerType})
    }
    button.onlostpointercapture = e => {
      if (active?.button === button && active.id === e.pointerId) stop()
    }
    button.onkeydown = e => {
      if (e.key !== ' ' && e.key !== 'Enter') return
      e.preventDefault()
      if (!e.repeat) start({key:e.key})
    }
    button.onblur = () => {
      if (active?.button === button && active.key) stop()
    }
  }
  const owns = e => active && active.id !== undefined && active.id === e.pointerId
  root.addEventListener('pointerup', e => { if (owns(e)) stop(true) }, true)
  root.addEventListener('pointercancel', e => { if (owns(e)) stop() }, true)
  root.addEventListener('pointermove', e => {
    if (!owns(e)) return
    if (e.buttons === 0) return stop()
    if (!active.stopOutside) return
    const r = active.button.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right ||
        e.clientY < r.top || e.clientY > r.bottom) stop()
  }, true)
  root.addEventListener('keyup', e => {
    if (active && active.key === e.key) stop(true)
  }, true)
  root.addEventListener('touchend', e => {
    if (active?.type === 'touch' && !e.touches.length) stop(true)
  }, {capture:true, passive:true})
  root.addEventListener('touchcancel', () => {
    if (active?.type === 'touch') stop()
  }, {capture:true, passive:true})
  for (const type of ['blur','pagehide']) root.addEventListener(type, () => stop())
  doc.addEventListener('visibilitychange', () => stop())
  return {bind, cancel:()=>stop()}
}
