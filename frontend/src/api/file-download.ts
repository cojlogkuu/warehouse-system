/** Name used when the server does not name the file. */
const FALLBACK_FILE_NAME = 'download'

/**
 * Reads the file name of a `Content-Disposition` header. The encoded `filename*` form wins over
 * the plain one, as the HTTP standard says.
 *
 * @param contentDisposition - The header, if the response had one.
 * @param fallbackName - Name used when the header names no file.
 * @returns The file name without any path.
 */
export function readAttachmentName(
  contentDisposition: string | undefined,
  fallbackName = FALLBACK_FILE_NAME,
): string {
  const header = contentDisposition ?? ''
  const encodedName = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(header)?.[1]
  const quotedName = /filename\s*=\s*"([^"]+)"/.exec(header)?.[1]
  const plainName = /filename\s*=\s*([^;"\s]+)/.exec(header)?.[1]
  let fileName = quotedName ?? plainName
  if (encodedName) {
    try {
      fileName = decodeURIComponent(encodedName)
    } catch {
      // A malformed encoding keeps the plain name
    }
  }
  // Only the last part counts, so that a name cannot point into a folder
  const baseName = fileName?.split(/[\\/]/).pop()?.trim()
  return baseName !== undefined && baseName !== '' ? baseName : fallbackName
}

/**
 * Hands a downloaded file to the browser, which saves it in the download folder.
 *
 * @param fileContent - Content of the file.
 * @param fileName - Name it is saved under.
 */
export function saveBlobAsFile(fileContent: Blob, fileName: string): void {
  const objectUrl = URL.createObjectURL(fileContent)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = fileName
  anchor.style.display = 'none'
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  // The browser has taken the file over once the click has been handled
  window.setTimeout(() => {
    URL.revokeObjectURL(objectUrl)
  }, 0)
}
