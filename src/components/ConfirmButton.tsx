import { useState, type KeyboardEvent, type ReactNode } from 'react'
import './ConfirmButton.css'

type ConfirmButtonProps = {
  children: ReactNode
  // What the student is about to do, asked before doing it.
  message: ReactNode
  confirmLabel: string
  onConfirm: () => void
  // When false the action runs straight away, e.g. there's nothing to replace yet.
  needsConfirm?: boolean
  className?: string
  ariaLabel?: string
  title?: string
}

// A button that asks "are you sure?" right where it was clicked, before an
// action that replaces or deletes something. The browser's own confirm popup
// isn't used because some browsers and embedded views block it silently, which
// made the action quietly do nothing.
function ConfirmButton({
  children,
  message,
  confirmLabel,
  onConfirm,
  needsConfirm = true,
  className,
  ariaLabel,
  title,
}: ConfirmButtonProps) {
  const [asking, setAsking] = useState(false)

  const confirm = () => {
    setAsking(false)
    onConfirm()
  }

  const cancelOnEscape = (event: KeyboardEvent) => {
    if (event.key === 'Escape') setAsking(false)
  }

  if (asking) {
    return (
      <div className="confirm" role="group" aria-label="Confirm" onKeyDown={cancelOnEscape}>
        <p className="confirm-message">{message}</p>
        <div className="confirm-actions">
          <button type="button" className="confirm-yes" autoFocus onClick={confirm}>
            {confirmLabel}
          </button>
          <button type="button" className="confirm-no" onClick={() => setAsking(false)}>
            Cancel
          </button>
        </div>
      </div>
    )
  }

  return (
    <button
      type="button"
      className={className}
      aria-label={ariaLabel}
      title={title}
      onClick={() => (needsConfirm ? setAsking(true) : onConfirm())}
    >
      {children}
    </button>
  )
}

export default ConfirmButton
