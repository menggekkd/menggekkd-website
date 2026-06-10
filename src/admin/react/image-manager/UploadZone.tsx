import { type ReactElement, type RefObject } from 'react'

interface UploadZoneProps {
  inputRef: RefObject<HTMLInputElement | null>
  isUploading: boolean
  isEmptyLibrary: boolean
  ready: boolean
  onUploadFiles: (fileList: FileList | null) => void
}

export function UploadZone({ inputRef, isUploading, isEmptyLibrary, ready, onUploadFiles }: UploadZoneProps): ReactElement {
  return (
    <div
      className={`admin-upload-zone${isUploading ? ' uploading' : ''}`}
      id="im-zone"
      style={{ display: isEmptyLibrary ? '' : 'none' }}
      onClick={() => inputRef.current?.click()}
      onDragOver={event => {
        event.preventDefault()
        event.currentTarget.classList.add('drag-over')
      }}
      onDragLeave={event => event.currentTarget.classList.remove('drag-over')}
      onDrop={event => {
        event.preventDefault()
        event.currentTarget.classList.remove('drag-over')
        onUploadFiles(event.dataTransfer.files)
      }}
    >
      <i className="fa-solid fa-cloud-arrow-up" />
      <p>{ready ? 'Drop images here or click to upload' : 'Loading images...'}</p>
      <p className="upload-hint">JPG, PNG, WebP, GIF - Max 10MB - Auto WebP</p>
      <input
        type="file"
        id="im-input"
        multiple
        accept="image/*"
        style={{ display: 'none' }}
        ref={inputRef}
        onClick={event => event.stopPropagation()}
        onChange={event => {
          onUploadFiles(event.currentTarget.files)
          event.currentTarget.value = ''
        }}
      />
    </div>
  )
}
