import { CATEGORIES } from '../utils/categories'
import { SORTS } from '../utils/sorting'
import { STATUSES } from '../utils/status'

// `filters` is { q, category, status, sort }; `onChange(key, value)` updates one of them.
export default function ProductFilters({ filters, onChange, onClear, filtersOn }) {
  return (
    <div className="filters">
      <label className="filter filter-search">
        <span className="visually-hidden">Search</span>
        <input
          type="search"
          placeholder="Search name or SKU"
          value={filters.q}
          onChange={(e) => onChange('q', e.target.value)}
        />
      </label>
      <label className="filter">
        <span className="filter-label">Category</span>
        <select value={filters.category} onChange={(e) => onChange('category', e.target.value)}>
          <option value="">All</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="filter">
        <span className="filter-label">Status</span>
        <select value={filters.status} onChange={(e) => onChange('status', e.target.value)}>
          <option value="">All</option>
          {Object.entries(STATUSES).map(([key, { label }]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="filter">
        <span className="filter-label">Sort</span>
        <select value={filters.sort} onChange={(e) => onChange('sort', e.target.value)}>
          {Object.entries(SORTS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {filtersOn && (
        <button type="button" className="link-button filter-clear" onClick={onClear}>
          Clear filters
        </button>
      )}
    </div>
  )
}
