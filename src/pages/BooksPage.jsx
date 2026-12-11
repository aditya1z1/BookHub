import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, RotateCcw, ChevronDown } from 'lucide-react'
import { categoryGroups, schoolClasses, bookConditions, boards, languages } from '../data/categories'
import { BookCard, Pagination } from '../components/ui'
import './BooksPage.css'

const initialFilters = { className: '', author: '', condition: '', board: '', language: '', sort: 'featured' }
const PAGE_SIZE = 8

function BookResultCard({ book, onAdd, onWish }) {
  return <BookCard book={book} onAdd={onAdd} onWish={onWish}/>
}

export default function BooksPage({ books, onAdd, onWish }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filters, setFilters] = useState(initialFilters)
  const [page, setPage] = useState(1)
  const category = searchParams.get('category') || ''
  const search = (searchParams.get('q') || '').trim().toLowerCase()
  const authors = useMemo(() => [...new Set(books.map(book => book.author))].sort(), [books])
  const hasFilters = Boolean(category || search || Object.entries(filters).some(([key, value]) => value && !(key === 'sort' && value === 'featured')))

  const update = (key, value) => {
    if (key === 'category') {
      const next = new URLSearchParams(searchParams)
      if (value) next.set('category', value)
      else next.delete('category')
      setPage(1); setSearchParams(next)
      return
    }
    setPage(1); setFilters(current => ({ ...current, [key]: value }))
  }
  const reset = () => { setPage(1); setFilters(initialFilters); setSearchParams({}) }

  const visibleBooks = useMemo(() => {
    const filtered = books.filter(book => {
      const text = `${book.title} ${book.author} ${book.category} ${book.sellerName}`.toLowerCase()
      return (!search || text.includes(search))
        && (!category || book.category === category)
        && (!filters.className || book.class === filters.className)
        && (!filters.author || book.author === filters.author)
        && (!filters.condition || book.condition === filters.condition)
        && (!filters.board || book.board === filters.board)
        && (!filters.language || book.language === filters.language)
    })
    if (filters.sort === 'low') filtered.sort((a, b) => a.sellingPrice - b.sellingPrice)
    if (filters.sort === 'high') filtered.sort((a, b) => b.sellingPrice - a.sellingPrice)
    return filtered
  }, [books, filters, search, category])
  const pages = Math.max(1, Math.ceil(visibleBooks.length / PAGE_SIZE))
  const currentPage = Math.min(page, pages)
  const pageBooks = visibleBooks.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  return <main className="page-wrap books-page">
    <div className="books-page-intro"><div><span className="eyebrow">THE BOOKHUB SHELVES</span><h1>Find a book to love.</h1><p>Browse new and pre-loved books across every subject.</p></div><div className="books-count"><b>{visibleBooks.length}</b><span>books to explore</span></div></div>
    <div className="books-layout">
      <aside className="books-filter-panel">
        <div className="filter-panel-title"><span><SlidersHorizontal size={17} /> Refine your search</span><button onClick={reset} aria-label="Reset all filters"><RotateCcw size={14} /></button></div>
        <label className="filter-field"><span>Category</span><span className="filter-select-wrap"><select value={category} onChange={event => update('category', event.target.value)}><option value="">All categories</option>{categoryGroups.map(group => <optgroup label={group.name} key={group.name}>{group.categories.map(categoryName => <option value={categoryName} key={categoryName}>{categoryName}</option>)}</optgroup>)}</select><ChevronDown size={14}/></span></label>
        <label className="filter-field"><span>Class</span><span className="filter-select-wrap"><select value={filters.className} onChange={event => update('className', event.target.value)}><option value="">All classes</option>{schoolClasses.map(item => <option key={item}>{item}</option>)}</select><ChevronDown size={14}/></span></label>
        <label className="filter-field"><span>Author</span><span className="filter-select-wrap"><select value={filters.author} onChange={event => update('author', event.target.value)}><option value="">All authors</option>{authors.map(author => <option key={author}>{author}</option>)}</select><ChevronDown size={14}/></span></label>
        <label className="filter-field"><span>Condition</span><span className="filter-select-wrap"><select value={filters.condition} onChange={event => update('condition', event.target.value)}><option value="">Any condition</option>{bookConditions.map(item => <option key={item}>{item}</option>)}</select><ChevronDown size={14}/></span></label>
        <label className="filter-field"><span>Board</span><span className="filter-select-wrap"><select value={filters.board} onChange={event => update('board', event.target.value)}><option value="">All boards</option>{boards.map(item => <option key={item}>{item}</option>)}</select><ChevronDown size={14}/></span></label>
        <label className="filter-field"><span>Language</span><span className="filter-select-wrap"><select value={filters.language} onChange={event => update('language', event.target.value)}><option value="">All languages</option>{languages.map(item => <option key={item}>{item}</option>)}</select><ChevronDown size={14}/></span></label>
      </aside>
      <section className="books-results">

        <div className="books-results-toolbar"><span>Showing <b>{visibleBooks.length}</b> {visibleBooks.length === 1 ? 'book' : 'books'}{search && <> for <b>“{searchParams.get('q')}”</b></>}</span><label>Sort by <select value={filters.sort} onChange={event => update('sort', event.target.value)}><option value="featured">Featured</option><option value="low">Price: Low to High</option><option value="high">Price: High to Low</option></select></label></div>
        {visibleBooks.length ? <div className="results-grid">{pageBooks.map(book => <BookResultCard key={book.id || book._id} book={book} onAdd={onAdd} onWish={onWish} />)}</div> : <div className="books-empty"><div>⌕</div><h2>No books match those filters</h2><p>Try a different category or clear some filters to see more books.</p><button onClick={reset}>Clear filters</button></div>}
        <Pagination page={currentPage} pages={pages} onChange={setPage}/>
      </section>
    </div>
    {hasFilters && <button className="books-reset-bottom" onClick={reset}>Clear all filters</button>}
  </main>
}
