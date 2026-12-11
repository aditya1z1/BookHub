import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, ShoppingCart, Heart, Menu, X } from 'lucide-react'
import SearchBar from './ui/SearchBar'

export default function HomeHeader({ cartCount, query, setQuery, user, onLogout, books = [] }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return <>
    <div className="announcement">A little more reading, a little less spending <span>·</span> Free shipping over $35</div>
    <header className="header">
      <Link to="/" className="brand"><span className="brand-icon"><BookOpen size={20}/></span>Book<span>Hub</span></Link>
      <nav className={`nav ${menuOpen ? 'nav-open' : ''}`}>
        <Link to="/">Home</Link><Link to="/books">All Books</Link><a href="/#categories">Categories</a>
        <Link to="/sell">Sell Books</Link><a href="/#about">About Us</a>
        {user?<><Link className="mobile-auth" to={`/dashboard/${user.role}`}>My dashboard</Link><button className="mobile-auth mobile-logout" onClick={onLogout}>Log out</button></>:<Link className="mobile-auth" to="/login">Login / Register</Link>}
      </nav>
      <SearchBar books={books} value={query} onChange={setQuery}/>
      <div className="head-actions"><Link aria-label="Wishlist" to="/wishlist"><Heart size={20}/></Link><Link aria-label="Cart" to="/cart" className="cart-icon"><ShoppingCart size={20}/>{cartCount>0&&<i>{cartCount}</i>}</Link>{user?<><Link to={`/dashboard/${user.role}`} className="login-link">{user.fullName.split(' ')[0]}</Link><button className="button small header-logout" onClick={onLogout}>Log out</button></>:<><Link to="/login" className="login-link">Login</Link><Link to="/register" className="button small">Register</Link></>}<button className="mobile-menu" aria-label="Toggle menu" onClick={()=>setMenuOpen(x=>!x)}>{menuOpen?<X/>:<Menu/>}</button></div>
    </header>
  </>
}
