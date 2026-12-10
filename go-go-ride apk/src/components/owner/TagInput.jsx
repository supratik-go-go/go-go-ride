import { useEffect, useId, useMemo, useState } from 'react'
import { Plus, X } from 'lucide-react'

const same = (a, b) => a.toLowerCase() === b.toLowerCase()

/**
 * Several short values (places, districts, PIN codes) as removable tags. Type, then Enter, a comma,
 * the + button or leaving the box adds it. `suggest(text)` (async) or `options` (filtered here) offer
 * matches under the box; with `strict` only one of the `options` can be added.
 */
export function TagInput({
  label,
  hint,
  error,
  required,
  values,
  onChange,
  max = 10,
  placeholder,
  icon,
  inputMode,
  normalize = (t) => t.replace(/\s+/g, ' ').trim(),
  check,
  suggest,
  options,
  strict = false,
}) {
  const id = useId()
  const [text, setText] = useState('')
  const [remote, setRemote] = useState([])
  const [problem, setProblem] = useState(null)
  const typed = text.trim()
  const full = values.length >= max

  const local = useMemo(() => {
    if (!options || !typed) return []
    const low = typed.toLowerCase()
    return options.filter((o) => o.toLowerCase().includes(low) && !values.some((v) => same(v, o))).slice(0, 6)
  }, [options, typed, values])

  // Suggestions from the server, a moment after typing stops.
  useEffect(() => {
    if (options || !suggest || typed.length < 2) return undefined
    let live = true
    const timer = setTimeout(() => {
      suggest(typed)
        .then((list) => live && setRemote(list.filter((o) => !values.some((v) => same(v, o))).slice(0, 6)))
        .catch(() => {})
    }, 250)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [options, suggest, typed, values])

  const found = options ? local : typed.length >= 2 ? remote : []

  const add = (raw) => {
    const v = normalize(raw)
    if (!v) return
    if (values.some((x) => same(x, v))) {
      setText('')
      return
    }
    if (full) return setProblem(`You can add up to ${max}`)
    const listed = options?.find((o) => same(o, v))
    if (strict && !listed) return setProblem('Choose one from the list')
    const msg = check?.(v)
    if (msg) return setProblem(msg)
    onChange([...values, listed || v])
    setText('')
    setRemote([])
    setProblem(null)
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      add(strict && found.length === 1 ? found[0] : text)
    } else if (e.key === 'Backspace' && !text && values.length) {
      onChange(values.slice(0, -1))
    }
  }

  const onType = (e) => {
    const t = e.target.value
    setProblem(null)
    // Phone keyboards often send no key events: a typed comma adds the tag.
    if (t.endsWith(',')) add(t.slice(0, -1))
    else setText(t)
  }

  const message = problem || error
  return (
    <div className="field own-tags-field">
      <label className="field-label" htmlFor={id}>
        {label}
        {required && <span className="req">*</span>}
      </label>
      <div className={`own-tags ${message ? 'invalid' : ''}`}>
        {values.map((v) => (
          <span key={v} className="own-tag">
            {v}
            <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}>
              <X size={13} />
            </button>
          </span>
        ))}
        {!full && (
          <div className="own-tag-entry">
            {icon && <span className="own-tag-icon">{icon}</span>}
            <input
              id={id}
              value={text}
              onChange={onType}
              onKeyDown={onKeyDown}
              onBlur={() => typed && !strict && add(text)}
              placeholder={values.length ? 'Add another' : placeholder}
              inputMode={inputMode}
              enterKeyHint="done"
              autoComplete="off"
            />
            {typed && (
              <button type="button" className="own-tag-add" onMouseDown={(e) => e.preventDefault()} onClick={() => add(strict && found.length === 1 ? found[0] : text)} aria-label={`Add ${typed}`}>
                <Plus size={16} />
              </button>
            )}
          </div>
        )}
      </div>
      {found.length > 0 && (
        <div className="own-tag-suggest" role="listbox" aria-label={`Suggestions for ${label}`}>
          {found.map((o) => (
            <button key={o} type="button" role="option" aria-selected="false" onMouseDown={(e) => e.preventDefault()} onClick={() => add(o)}>
              {o}
            </button>
          ))}
        </div>
      )}
      {message ? (
        <span className="field-error">{message}</span>
      ) : (
        <span className="field-hint">
          {hint ? `${hint} ` : ''}({values.length}/{max})
        </span>
      )}
    </div>
  )
}
