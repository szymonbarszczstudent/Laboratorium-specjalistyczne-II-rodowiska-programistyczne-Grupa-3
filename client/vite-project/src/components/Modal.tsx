import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

type ModalProps = {
  labelledBy: string
  onClose: () => void
  children: ReactNode
}

export function Modal({ labelledBy, onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // Zapobiega zamknięciu okna, gdy zaznaczanie tekstu zaczyna się w środku, a kończy poza nim
  const pressedOutside = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onMouseDown={(event) => { pressedOutside.current = event.target === event.currentTarget }}
      onClick={(event) => {
        if (pressedOutside.current && event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modal-body">
        {children}
        <button className="modal-close" type="button" aria-label="Zamknij" onClick={onClose}>×</button>
      </div>
    </dialog>
  )
}
