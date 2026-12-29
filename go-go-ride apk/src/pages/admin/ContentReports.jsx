import { useState } from 'react'
import { CheckCircle2, Eye } from 'lucide-react'
import { Badge, Button, DataTable, Modal, SectionHeader, StarRating, useToast } from '../../components/ui'
import { AdminTabs, DateTimeCell, useStatusCounts } from '../../components/admin'
import { REPORT_REASONS } from '../../components/passenger/ReportModal'
import { usePagedQuery } from '../../hooks/usePagedQuery'
import { adminService } from '../../services'
import { formatPhone } from '../../utils/format'
import './admin.css'

const TABS = [
  { value: 'NEW', label: 'New' },
  { value: 'REMOVED', label: 'Removed' },
  { value: 'KEPT', label: 'Kept' },
]

const reasonOf = (r) => REPORT_REASONS.find((x) => x.value === r.reason)?.label || r.reason
const aboutOf = (r) => (r.kind === 'REVIEW' ? `Review of ${r.review?.about || 'a bus'}` : `Listing of ${r.vehicle?.driverName || 'a driver'}`)

function ReportDetails({ report, onClose, onChanged }) {
  const toast = useToast()
  const [busy, setBusy] = useState('')
  const isReview = report.kind === 'REVIEW'
  const person = isReview ? report.review?.user : null
  const textNow = report.review?.comment || ''

  const settle = async (status) => {
    setBusy(status)
    try {
      await adminService.settleContentReport(report.id, status)
      toast.success(status === 'REMOVED' ? 'Removed: it no longer shows in the app' : 'Kept in the app')
      onChanged()
    } catch (err) {
      toast.error(err)
    } finally {
      setBusy('')
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={aboutOf(report)}
      subtitle={`Reported by ${report.reportedBy?.name || 'a user'}${report.reportedBy?.phone ? ` · ${formatPhone(report.reportedBy.phone)}` : ''}`}
      footer={
        <>
          {report.status !== 'KEPT' && (
            <Button variant="outline" onClick={() => settle('KEPT')} loading={busy === 'KEPT'} disabled={Boolean(busy)}>
              {report.status === 'REMOVED' ? 'Put it back' : 'Keep it'}
            </Button>
          )}
          {report.status !== 'REMOVED' && (
            <Button variant="danger" onClick={() => settle('REMOVED')} loading={busy === 'REMOVED'} disabled={Boolean(busy)}>
              {isReview ? 'Hide this review' : 'Switch off this listing'}
            </Button>
          )}
        </>
      }
    >
      <div className="stack" style={{ '--gap': '12px' }}>
        <div className="soft-panel stack" style={{ '--gap': '6px' }}>
          {isReview && report.review && <StarRating value={report.review.rating} size={16} />}
          <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{report.reportedText || 'Stars only, no text'}</p>
          {person && <span className="text-xs text-muted">Written by {person.name}{person.phone ? ` · ${formatPhone(person.phone)}` : ''}</span>}
          {report.vehicle && <span className="text-xs text-muted">{[report.vehicle.vehicleNumber, report.vehicle.area].filter(Boolean).join(' · ')}</span>}
        </div>
        {isReview && textNow !== (report.reportedText || '') && <p className="text-sm text-muted">The writer has changed it since: {textNow || 'no text now'}</p>}
        <p className="text-sm">
          <strong>What is wrong:</strong> {reasonOf(report)}
        </p>
        {report.details && <p className="text-sm text-2">{report.details}</p>}
        <p className="text-xs text-muted">If someone keeps posting bad things, block their account under Users.</p>
      </div>
    </Modal>
  )
}

export default function ContentReports() {
  const list = usePagedQuery(adminService.contentReports, { limit: 10, initialFilters: { status: 'NEW' } })
  const counts = useStatusCounts(adminService.contentReports, 'status', TABS.map((t) => t.value))
  const [open, setOpen] = useState(null)

  const changed = () => {
    setOpen(null)
    list.reload()
    counts.reload()
  }

  const columns = [
    {
      key: 'about',
      header: 'Reported',
      render: (r) => (
        <div className="adm-cell">
          <span className="adm-cell-main">{aboutOf(r)}</span>
          <span className="adm-cell-sub truncate">{r.reportedText || 'Stars only, no text'}</span>
        </div>
      ),
    },
    { key: 'reason', header: 'What is wrong', render: (r) => <Badge tone="warning">{reasonOf(r)}</Badge> },
    { key: 'by', header: 'Reported By', render: (r) => r.reportedBy?.name || '-' },
    { key: 'at', header: 'Date', render: (r) => <DateTimeCell value={r.createdAt} /> },
    {
      key: 'actions',
      header: '',
      render: (r) => (
        <button type="button" className="icon-btn" onClick={() => setOpen(r)} aria-label={`Check: ${aboutOf(r)}`} title="Check">
          <Eye size={16} />
        </button>
      ),
    },
  ]

  const tab = list.filters.status
  return (
    <div className="adm-page">
      <SectionHeader title="Reported Posts" subtitle="Reviews and local vehicle listings that people reported. Check them within a day or two." />
      <section className="adm-card adm-table-card">
        <AdminTabs items={TABS.map((t) => ({ ...t, count: counts.data?.[t.value] ?? undefined }))} value={tab} onChange={(v) => list.setFilter('status', v)} ariaLabel="Report status" />
        <DataTable
          columns={columns}
          rows={list.rows}
          loading={list.loading}
          error={list.error}
          onRetry={list.reload}
          meta={list.meta}
          onPageChange={list.setPage}
          onRowClick={setOpen}
          noun="reports"
          empty={
            tab === 'NEW'
              ? { icon: <CheckCircle2 size={24} />, title: 'All caught up', message: 'Nothing is waiting to be checked.' }
              : { title: 'No reports here', message: 'Reports show here after you check them.' }
          }
        />
      </section>
      {open && <ReportDetails key={open.id} report={open} onClose={() => setOpen(null)} onChanged={changed} />}
    </div>
  )
}
