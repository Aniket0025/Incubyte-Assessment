import { Search, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { EVENT_CATEGORIES } from '../../utils/formatters';

export default function EventSearchFilter({ filters, onChange, onSearch, onReset, isSearching }) {
  const handleFieldChange = (field) => (event) => {
    onChange({ ...filters, [field]: event.target.value });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSearch();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[#E5DDD0] bg-[#F2EDE4]/80 p-4 sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#5C554E]">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#C84B31]" />
          Filter &amp; Search Programme
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C554E] transition-colors hover:text-[#C84B31]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label htmlFor="filter-name" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            Event Name
          </label>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8C837A]" />
            <input
              id="filter-name"
              type="text"
              value={filters.name}
              onChange={handleFieldChange('name')}
              placeholder="Symphony, Summit..."
              className="w-full rounded-lg border border-[#D8CEBE] bg-white py-2 pr-3 pl-8.5 text-sm text-[#181615] placeholder-[#9B9186] focus:border-[#C84B31] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="filter-venue" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            Venue
          </label>
          <input
            id="filter-venue"
            type="text"
            value={filters.venue}
            onChange={handleFieldChange('venue')}
            placeholder="Hall, Arena..."
            className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-white px-3 py-2 text-sm text-[#181615] placeholder-[#9B9186] focus:border-[#C84B31] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-category" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={handleFieldChange('category')}
            className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-white px-3 py-2 text-sm capitalize text-[#181615] focus:border-[#C84B31] focus:outline-none"
          >
            <option value="">All Categories</option>
            {EVENT_CATEGORIES.map((category) => (
              <option key={category} value={category} className="capitalize">
                {category}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-startDate" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            From Date
          </label>
          <input
            id="filter-startDate"
            type="date"
            value={filters.startDate}
            onChange={handleFieldChange('startDate')}
            className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-white px-2.5 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-endDate" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            To Date
          </label>
          <input
            id="filter-endDate"
            type="date"
            value={filters.endDate}
            onChange={handleFieldChange('endDate')}
            className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-white px-2.5 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid grid-cols-2 gap-3 sm:w-80">
          <div>
            <label htmlFor="filter-minPrice" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
              Min Price (&#8377;)
            </label>
            <input
              id="filter-minPrice"
              type="number"
              min="0"
              value={filters.minPrice}
              onChange={handleFieldChange('minPrice')}
              placeholder="0"
              className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-[#181615] focus:border-[#C84B31] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="filter-maxPrice" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
              Max Price (&#8377;)
            </label>
            <input
              id="filter-maxPrice"
              type="number"
              min="0"
              value={filters.maxPrice}
              onChange={handleFieldChange('maxPrice')}
              placeholder="500"
              className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-white px-3 py-1.5 text-sm font-mono tabular-nums text-[#181615] focus:border-[#C84B31] focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSearching}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#181615] px-5 py-2 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#C84B31] disabled:opacity-60"
        >
          <Search className="h-3.5 w-3.5" />
          {isSearching ? 'Filtering...' : 'Apply Filters'}
        </button>
      </div>
    </form>
  );
}
