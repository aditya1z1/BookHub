import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, ArrowUpRight } from 'lucide-react'
import './ui.css'

export default function SearchBar({ books = [], value = '', onChange, placeholder = 'Search books, authors...' }) {
  const [open, setOpen] = useState(false), navigate = useNavigate()
  const matches = useMemo(() => { const q=value.trim().toLowerCase();return q.length<2?[]:books.filter(book=>`${book.title} ${book.author} ${book.category}`.toLowerCase().includes(q)).slice(0,5) },[books,value])
  const submit = event => { event.preventDefault();setOpen(false);navigate(`/books${value.trim()?`?q=${encodeURIComponent(value.trim())}`:''}`) }
  return <form className="ui-search" onSubmit={submit} role="search"><Search size={17}/><input value={value} onFocus={()=>setOpen(true)} onBlur={()=>window.setTimeout(()=>setOpen(false),130)} onChange={e=>{onChange?.(e.target.value);setOpen(true)}} placeholder={placeholder} aria-label="Search books" aria-expanded={open&&matches.length>0}/><button aria-label="Search"><Search size={15}/></button>{open&&matches.length>0&&<div className="ui-suggestions">{matches.map(book=><button type="button" key={book.id||book._id} onMouseDown={e=>e.preventDefault()} onClick={()=>{setOpen(false);navigate(`/books/${book.id||book._id}`)}}><span><b>{book.title}</b><small>{book.author} · {book.category}</small></span><ArrowUpRight size={15}/></button>)}<button type="submit" className="ui-all-results">See all results</button></div>}</form>
}
