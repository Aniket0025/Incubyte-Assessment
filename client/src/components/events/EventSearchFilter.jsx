import { useState } from 'react';
import { ChevronDown, Search, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { EVENT_CATEGORIES } from '../../utils/formatters';

export default function EventSearchFilter({ filters, onChange, onSearch, onReset, isSearching }) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeFilterCount = Object.values(filters).filter((v) => v !== '').length;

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
      className="rounded-xl border border-[#E5DDD0] bg-[#F2EDE4]/80 p-3.5 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#5C554E]">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#C84B31]" />
          <span>Filter &amp; Search</span>
          {activeFilterCount > 0 && (
            <span className="font-mono rounded-full bg-[#C84B31] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5C554E] transition-colors hover:text-[#C84B31]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
          {activeFilterCount === 0 && (
            <button
              type="button"
              onClick={onReset}
              className="hidden items-center gap-1 text-xs font-semibold text-[#5C554E] transition-colors hover:text-[#C84B31] md:inline-flex"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-expanded={filtersOpen}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D8CEBE] bg-white px-2.5 py-1 text-xs font-semibold text-[#181615] md:hidden"
          >
            {filtersOpen ? 'Hide' : 'Options'}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${filtersOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Always visible quick name search on mobile when collapsed */}
      {!filtersOpen && (
        <div className="mt-2.5 flex gap-2 md:hidden">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8C837A]" />
            <input
              type="text"
              value={filters.name}
              onChange={handleFieldChange('name')}
              placeholder="Search show or artist..."
              aria-label="Quick search event name"
              className="w-full rounded-lg border border-[#D8CEBE] bg-white py-2 pr-3 pl-8.5 text-sm text-[#181615] placeholder-[#9B9186] focus:border-[#C84B31] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching}
            className="shrink-0 rounded-lg bg-[#181615] px-4 py-2 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#C84B31] disabled:opacity-60"
          >
            {isSearching ? '...' : 'Go'}
          </button>
        </div>
      )}

      <div className={`${filtersOpen ? 'mt-3 block' : 'hidden md:mt-3 md:block'}`}>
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
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#181615] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#C84B31] disabled:opacity-60 sm:w-auto sm:py-2"
        >
          <Search className="h-3.5 w-3.5" />
          {isSearching ? 'Filtering...' : 'Apply Filters'}
        </button>
      </div>
      </div>
    </form>
  );
}
