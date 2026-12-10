import { useState } from 'react'
import { Pencil, Plus, Sunrise, Trash2 } from 'lucide-react'
import { Badge, Button, ConfirmDialog, DataTable, Input, Modal, SectionHeader, Select, TableToolbar, Textarea, useToast } from '../../components/ui'
import { AdminTabs } from '../../components/admin'
import { useAsync } from '../../hooks/useAsync'
import { usePagedQuery } from '../../hooks/usePagedQuery'
import { adminService, morningQuoteService } from '../../services'
import { formatDate } from '../../utils/format'
import './admin.css'

const KINDS = [
  { value: 'BENGALI', label: 'Bengali' },
  { value: 'ENGLISH', label: 'English' },
  { value: 'FESTIVAL', label: 'Festival / special day' },
]
const KIND_LABEL = { BENGALI: 'Bengali', ENGLISH: 'English', FESTIVAL: 'Festival' }
const TABS = [{ value: '', label: 'All' }, ...KINDS.map((k) => ({ value: k.value, label: KIND_LABEL[k.value] }))]

const when = (q) => (q.showOn ? (q.everyYear ? `Every ${formatDate(q.showOn).replace(/,? \d{4}$/, '')}` : formatDate(q.showOn)) : 'Daily turns')

/** Add or edit one quote. A festival needs its date; "every year" repeats it on that day. */
function QuoteModal({ entry, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState({
    kind: entry?.kind || 'BENGALI',
    title: entry?.title || '',
    text: entry?.text || '',
    author: entry?.author || '',
    showOn: entry?.showOn || '',
    everyYear: entry?.everyYear ?? false,
    active: entry?.active ?? true,
  })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const festival = form.kind === 'FESTIVAL'

  const save = async (e) => {
    e?.preventDefault()
    if (festival && !form.showOn) {
      toast.warning("Pick the festival's date")
      return
    }
    setBusy(true)
    const body = {
      kind: form.kind,
      title: form.title.trim() || null,
      text: form.text.trim(),
      author: form.author.trim() || null,
      showOn: form.showOn || null,
      everyYear: Boolean(form.showOn && form.everyYear),
      active: form.active,
    }
    try {
      if (entry) await adminService.updateMorningQuote(entry.id, body)
      else await adminService.addMorningQuote(body)
      toast.success(entry ? 'Saved' : 'Quote added')
      onSaved()
    } catch (err) {
      toast.error(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={entry ? 'Edit quote' : 'Add a morning quote'}
      subtitle="Phones show it at 5 AM. Phones pick up changes the next time the app opens."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy}>
            {entry ? 'Save' : 'Add quote'}
          </Button>
        </>
      }
    >
      <form className="stack" style={{ '--gap': '12px' }} onSubmit={save}>
        <Select label="Kind" value={form.kind} onChange={set('kind')} options={KINDS} />
        <Textarea label="Quote" required value={form.text} onChange={set('text')} maxLength={300} rows={3} placeholder="নতুন সকাল, নতুন আশা…" hint={`${form.text.length}/300`} />
        <Input label="Author (optional)" value={form.author} onChange={set('author')} maxLength={80} placeholder="e.g. Rabindranath Tagore" />
        <Input
          label={festival ? 'Title' : 'Title (optional)'}
          value={form.title}
          onChange={set('title')}
          maxLength={60}
          placeholder={festival ? 'e.g. শুভ বিজয়া 🙏' : form.kind === 'ENGLISH' ? 'Good morning ☀️' : 'সুপ্রভাত ☀️'}
          hint="The notification's first line"
        />
        <Input
          label={festival ? 'Date' : 'Only on this date (optional)'}
          type="date"
          required={festival}
          value={form.showOn}
          onChange={set('showOn')}
          hint={festival ? 'The quote goes out on this morning only' : 'Leave empty to take turns with the other quotes'}
        />
        {form.showOn && (
          <label className="checkbox">
            <input type="checkbox" checked={form.everyYear} onChange={set('everyYear')} />
            <span>Every year on this day (for days with a fixed date, like 26 January)</span>
          </label>
        )}
        <label className="checkbox">
          <input type="checkbox" checked={form.active} onChange={set('active')} />
          <span>Send this quote</span>
        </label>
      </form>
    </Modal>
  )
}

/** What phones will show on the next mornings. */
function ComingUp({ tick }) {
  const q = useAsync(() => morningQuoteService.next(7), [tick])
  if (!q.data?.length) return null
  return (
    <section className="adm-card">
      <h3 className="adm-mq-head">
        <Sunrise size={18} /> Next 7 mornings
      </h3>
      <ul className="adm-mq-list">
        {q.data.map((d) => (
          <li key={d.date}>
            <span className="adm-mq-date">{formatDate(d.date)}</span>
            <span className="adm-mq-text">
              <b>{d.title}</b> {d.text}
              {d.author && <em> — {d.author}</em>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function MorningQuotes() {
  const toast = useToast()
  const list = usePagedQuery(adminService.morningQuotes, { limit: 20, initialFilters: { kind: '' } })
  const [editing, setEditing] = useState(null) // a quote, or {} for a new one
  const [toDelete, setToDelete] = useState(null)
  const [tick, setTick] = useState(0)

  const changed = () => {
    setEditing(null)
    list.reload()
    setTick((n) => n + 1)
  }

  const remove = async () => {
    try {
      await adminService.deleteMorningQuote(toDelete.id)
      toast.success('Deleted')
      changed()
    } catch (err) {
      toast.error(err)
      throw err
    }
  }

  const columns = [
    {
      key: 'text',
      header: 'Quote',
      render: (r) => (
        <div className="adm-cell">
          <span className="adm-cell-main adm-mq-quote">
            {r.title && <b>{r.title} · </b>}
            {r.text}
          </span>
          {r.author && <span className="adm-cell-sub">— {r.author}</span>}
        </div>
      ),
    },
    { key: 'kind', header: 'Kind', render: (r) => <Badge tone={r.kind === 'FESTIVAL' ? 'accent' : 'neutral'}>{KIND_LABEL[r.kind]}</Badge> },
    { key: 'when', header: 'When', render: (r) => <span className="text-sm">{when(r)}</span> },
    { key: 'active', header: 'Sent', render: (r) => <Badge tone={r.active ? 'success' : 'neutral'}>{r.active ? 'Yes' : 'Off'}</Badge> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (r) => (
        <span className="row" style={{ '--gap': '4px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="adm-act"
            onClick={(e) => {
              e.stopPropagation()
              setEditing(r)
            }}
            aria-label="Edit quote"
            title="Edit"
          >
            <Pencil size={16} />
          </button>
          <button
            type="button"
            className="adm-act danger"
            onClick={(e) => {
              e.stopPropagation()
              setToDelete(r)
            }}
            aria-label="Delete quote"
            title="Delete"
          >
            <Trash2 size={16} />
          </button>
        </span>
      ),
    },
  ]

  return (
    <div className="adm-page">
      <SectionHeader
        title="Morning Quotes"
        subtitle="Every phone shows one at 5 AM. Festivals go out on their date; other days take turns between Bengali and English."
        actions={
          <Button icon={<Plus size={16} />} onClick={() => setEditing({})}>
            Add Quote
          </Button>
        }
      />

      <ComingUp tick={tick} />

      <section className="adm-card adm-table-card">
        <AdminTabs items={TABS} value={list.filters.kind || ''} onChange={(v) => list.setFilter('kind', v)} ariaLabel="Quote kind" />
        <TableToolbar search={list.search} onSearch={list.setSearch} placeholder="Search quotes…" />
        <DataTable
          columns={columns}
          rows={list.rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          meta={list.meta}
          onPageChange={list.setPage}
          onRowClick={setEditing}
          noun="quotes"
          empty={{ title: 'No quotes found', message: list.search ? `Nothing matches "${list.search}".` : 'Add the first one with Add Quote.' }}
        />
      </section>

      {editing && <QuoteModal key={editing.id || 'new'} entry={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={changed} />}
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={remove}
        title="Delete this quote?"
        message={toDelete ? `"${toDelete.text.slice(0, 80)}" will no longer be sent.` : ''}
        confirmLabel="Delete"
        tone="danger"
      />
    </div>
  )
}
