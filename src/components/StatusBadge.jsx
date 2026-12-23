import { getStatus, STATUSES } from '../utils/status'

export default function StatusBadge({ product }) {
  const status = STATUSES[getStatus(product)]
  return <span className={`badge ${status.className}`}>{status.label}</span>
}
