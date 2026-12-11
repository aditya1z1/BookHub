import { useEffect, useState } from 'react'
import { ChevronRight, Heart, ShoppingCart, UserRound } from 'lucide-react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import HomeHeader from './components/HomeHeader'
import HomeFooter from './components/HomeFooter'
import HomePage from './pages/HomePage'
import BooksPage from './pages/BooksPage'
import SellBookPage from './pages/SellBookPage'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import SellerDashboard from './pages/SellerDashboard'
import BuyerDashboard from './pages/BuyerDashboard'
import ProtectedRoute from './auth/ProtectedRoute'
import { AuthProvider, useAuth } from './auth/AuthContext'
import { authRequest } from './auth/authRequest'
import { books as initialBooks } from './data/books'
import { Toast } from './components/ui'
import './App.css'

function BookDetails({ books, onAdd, onWish }) {
  const { id } = useParams()
  const book = books.find(item => String(item.id || item._id) === id)
  if (!book) return <main className="page-wrap"><h1>Book not found</h1><Link to="/books">Back to books</Link></main>
  return <BookDetailsPage book={book} onAdd={onAdd} onWish={onWish}/>
}

function BookDetailsPage({book,onAdd,onWish}){
  const [reviews,setReviews]=useState([])
  useEffect(()=>{if(!/^[\da-f]{24}$/i.test(String(book.id||book._id)))return;let active=true;authRequest(`/api/books/${book.id||book._id}/reviews`).then(result=>{if(active)setReviews(result.reviews)}).catch(()=>{});return()=>{active=false}},[book.id,book._id])
  const average=reviews.length?reviews.reduce((sum,review)=>sum+review.rating,0)/reviews.length:Number(book.rating||0)
  return <main className="page-wrap"><div className="breadcrumbs"><Link to="/">Home</Link><ChevronRight/> <Link to="/books">Books</Link><ChevronRight/>{book.title}</div><div className="detail-layout"><div className="detail-cover" style={{background:book.color||'#e8e2f3'}}><img src={book.cover||book.coverImage} alt={book.title}/></div><div className="detail-copy"><span className="condition">{book.condition}</span><h1>{book.title}</h1><p className="author">by {book.author}</p><div className="detail-rating">★ {average.toFixed(1)} <span>({book.reviewCount||reviews.length} reviews)</span></div><p className="detail-description">{book.description||'A reader-loved book ready for its next home. Shop this listing directly from the seller.'}</p><div className="detail-price"><b>${Number(book.sellingPrice??book.price).toFixed(2)}</b>{Number(book.originalPrice??book.old)>Number(book.sellingPrice??book.price)&&<del>${Number(book.originalPrice??book.old).toFixed(2)}</del>}</div><div className="seller-information"><span className="seller-info-avatar"><UserRound size={17}/></span><div><small>Sold by</small><b>{book.sellerName||'BookHub Books'}</b></div><span className="seller-info-protected">Seller listed</span></div><div className="detail-actions"><button className="button" onClick={()=>onAdd(book)}><ShoppingCart size={16}/> Add to cart</button><button className="button secondary" onClick={()=>onWish(book)}><Heart size={16}/> Wishlist</button><Link className="detail-buy-now" to="/books">Browse more</Link></div><div className="detail-facts"><span>Category</span><b>{book.category}</b><span>Language</span><b>{book.language||'English'}</b><span>Availability</span><b>{book.availability||'Available'}</b></div></div></div><section className="detail-reviews"><h2>Reader reviews</h2>{reviews.length?reviews.map(review=><article key={review.id}><b>{review.buyerName}</b><span>{'★'.repeat(review.rating)}<i>{'★'.repeat(5-review.rating)}</i></span><p>{review.comment||'No written comment.'}</p></article>):<p>Reviews from verified buyers will appear here after delivery.</p>}</section></main>
}

function AppContent() {
  const [bookList, setBookList] = useState(initialBooks)
  const [query, setQuery] = useState('')
  const [cart, setCart] = useState([])
  const [wishlist, setWishlist] = useState([])
  const [notice, setNotice] = useState('')
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  useEffect(() => {
    let active = true
    authRequest('/api/books').then(result => {
      if (active && result.books?.length) setBookList(current => {
        const serverIds = new Set(result.books.map(book => String(book.id)))
        return [...result.books, ...current.filter(book => !serverIds.has(String(book.id)))]
      })
    }).catch(() => {})
    return () => { active = false }
  }, [])
  useEffect(() => {
    if(user?.role!=='buyer')return
    let active=true
    Promise.all([authRequest('/api/buyer/cart'),authRequest('/api/buyer/wishlist')]).then(([cartResult,wishlistResult])=>{
      if(active){setCart(cartResult.items);setWishlist(wishlistResult.items)}
    }).catch(()=>{})
    return()=>{active=false}
  },[user?.id,user?.role])
  const toast = message => { setNotice(message); window.setTimeout(() => setNotice(''), 2200) }
  const add = async book => {
    if(user?.role==='buyer'){
      try{const result=await authRequest('/api/buyer/cart/items',{method:'POST',body:JSON.stringify({bookId:String(book.id||book._id),book})});setCart(result.items);toast(result.message)}catch(error){toast(error.message)}
      return
    }
    setCart(items => [...items, book]); toast(`${book.title} added to cart`)
  }
  const wish = async book => {
    if(user?.role==='buyer'){
      const bookId=String(book.id||book._id)
      try{
        const exists=wishlist.some(item=>String(item.bookId)===bookId)
        const result=await authRequest(exists?`/api/buyer/wishlist/items/${encodeURIComponent(bookId)}`:'/api/buyer/wishlist/items',{method:exists?'DELETE':'POST',...(exists?{}:{body:JSON.stringify({bookId,book})})})
        setWishlist(result.items);toast(result.message)
      }catch(error){toast(error.message)}
      return
    }
    setWishlist(items => items.some(item => String(item.id||item.bookId)===String(book.id||book._id)) ? items.filter(item => String(item.id||item.bookId)!==String(book.id||book._id)) : [...items, book])
    toast('Wishlist updated')
  }

  return <>
    <HomeHeader cartCount={cart.reduce((sum,item)=>sum+(item.quantity||1),0)} query={query} setQuery={setQuery} user={user} books={bookList} onLogout={async () => { await logout(); navigate('/') }}/>
    <Toast message={notice} onClose={() => setNotice('')}/>
    <Routes>
      <Route path="/" element={<HomePage books={bookList} onAdd={add} onWish={wish}/>}/>
      <Route path="/books" element={<BooksPage books={bookList} onAdd={add} onWish={wish}/>}/>
      <Route path="/books/:id" element={<BookDetails books={bookList} onAdd={add} onWish={wish}/>}/>
      <Route path="/sell" element={<SellBookPage onPublish={book => setBookList(current => [book, ...current])}/>}/>
      <Route path="/login" element={<AuthPage mode="login"/>}/>
      <Route path="/register" element={<AuthPage mode="register"/>}/>
      <Route path="/forgot-password" element={<AuthPage mode="forgot"/>}/>
      <Route path="/reset-password" element={<AuthPage mode="reset"/>}/>
      <Route path="/dashboard/buyer" element={<ProtectedRoute roles={['buyer']}><BuyerDashboard onLogout={async () => { await logout(); navigate('/') }} onCartChange={setCart} onWishlistChange={setWishlist} onAdd={add}/></ProtectedRoute>}/>
      <Route path="/cart" element={<ProtectedRoute roles={['buyer']}><Navigate to="/dashboard/buyer?tab=cart" replace/></ProtectedRoute>}/>
      <Route path="/wishlist" element={<ProtectedRoute roles={['buyer']}><Navigate to="/dashboard/buyer?tab=wishlist" replace/></ProtectedRoute>}/>
      <Route path="/dashboard/seller" element={<ProtectedRoute roles={['seller']}><SellerDashboard onLogout={async () => { await logout(); navigate('/') }} onBookPublished={book => setBookList(current => [book, ...current])}/></ProtectedRoute>}/>
      <Route path="/dashboard/admin" element={<ProtectedRoute roles={['admin']}><DashboardPage role="admin" onLogout={async () => { await logout(); navigate('/') }}/></ProtectedRoute>}/>
      <Route path="/dashboard" element={user?<Navigate to={`/dashboard/${user.role}`} replace/>:<Navigate to="/login" replace/>}/>
      <Route path="*" element={<HomePage books={bookList} onAdd={add} onWish={wish}/>}/>
    </Routes>
    <HomeFooter/>
  </>
}

function App() {
  return <BrowserRouter><AuthProvider><AppContent/></AuthProvider></BrowserRouter>
}

export default App
