import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BadgeDollarSign, BookPlus, BookOpen, CheckCircle2, ChevronRight, ClipboardList, LayoutDashboard, Library, LogOut, Menu, PackageCheck, Plus, RefreshCw, Trash2, UserRound, Wallet, X } from 'lucide-react'
import { authRequest } from '../auth/authRequest'
import { useAuth } from '../auth/AuthContext'
import SellerBookForm from '../components/SellerBookForm'
import { DashboardCard, Loader, Modal } from '../components/ui'
import './SellerDashboard.css'

const navItems=[
  {id:'overview',label:'Overview',icon:LayoutDashboard},
  {id:'add',label:'Add a new book',icon:BookPlus},
  {id:'books',label:'Manage books',icon:Library},
  {id:'orders',label:'Orders',icon:ClipboardList},
  {id:'earnings',label:'Earnings',icon:Wallet},
  {id:'profile',label:'Seller profile',icon:UserRound},
]
const money=value=>`$${Number(value||0).toFixed(2)}`

export default function SellerDashboard({onLogout,onBookPublished}){
  const [params,setParams]=useSearchParams()
  const tab=navItems.some(item=>item.id===params.get('tab'))?params.get('tab'):'overview'
  const [menuOpen,setMenuOpen]=useState(false)
  const [refreshKey,setRefreshKey]=useState(0)
  const [loading,setLoading]=useState(true)
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState('')
  const [success,setSuccess]=useState('')
  const [overview,setOverview]=useState(null)
  const [books,setBooks]=useState([])
  const [orders,setOrders]=useState([])
  const {user,updateUser}=useAuth()
  const [profile,setProfile]=useState({fullName:user.fullName,email:user.email,phoneNumber:user.phoneNumber,address:''})
  const [editing,setEditing]=useState(null)
  const [deleting,setDeleting]=useState(null)

  useEffect(()=>{
    let active=true
    const jobs={
      overview:()=>Promise.all([authRequest('/api/seller/overview'),authRequest('/api/seller/books')]).then(([summary,listingResult])=>{if(active){setOverview(summary);setBooks(listingResult.books)}}),
      add:()=>Promise.resolve(),
      books:()=>authRequest('/api/seller/books').then(result=>active&&setBooks(result.books)),
      orders:()=>authRequest('/api/seller/orders').then(result=>active&&setOrders(result.orders)),
      earnings:()=>authRequest('/api/seller/overview').then(result=>active&&setOverview(result)),
      profile:()=>authRequest('/api/seller/profile').then(result=>active&&setProfile(result.profile)),
    }
    Promise.resolve(jobs[tab]()).catch(requestError=>{if(active)setError(requestError.message)}).finally(()=>{if(active)setLoading(false)})
    return()=>{active=false}
  },[tab,refreshKey])

  const setTab=id=>{setEditing(null);setLoading(true);setError('');setSuccess('');setParams(id==='overview'?{}:{tab:id});setMenuOpen(false)}
  const refresh=()=>{setLoading(true);setRefreshKey(key=>key+1)}
  const announce=message=>{setSuccess(message);window.setTimeout(()=>setSuccess(''),2600)}
  async function createBook(values){
    setSaving(true);setError('')
    try{const result=await authRequest('/api/seller/books',{method:'POST',body:JSON.stringify(values)});setBooks(current=>[result.book,...current]);onBookPublished(result.book);setTab('books');announce(result.message)}catch(requestError){setError(requestError.message)}finally{setSaving(false)}
  }
  async function editBook(values){
    setSaving(true);setError('')
    try{const result=await authRequest(`/api/seller/books/${editing.id||editing._id}`,{method:'PATCH',body:JSON.stringify(values)});setBooks(current=>current.map(book=>(book.id||book._id)===(editing.id||editing._id)?result.book:book));setEditing(null);announce(result.message)}catch(requestError){setError(requestError.message)}finally{setSaving(false)}
  }
  async function removeBook(book){
    setError('')
    try{await authRequest(`/api/seller/books/${book.id||book._id}`,{method:'DELETE'});setBooks(current=>current.filter(item=>(item.id||item._id)!==(book.id||book._id)));announce('Book listing deleted.');setDeleting(null)}catch(requestError){setError(requestError.message)}
  }
  async function updateOrder(order,item,status){
    setError('')
    try{await authRequest(`/api/seller/orders/${order._id}/items/${item._id}`,{method:'PATCH',body:JSON.stringify({status})});setOrders(current=>current.map(currentOrder=>currentOrder._id===order._id?{...currentOrder,items:currentOrder.items.map(currentItem=>currentItem._id===item._id?{...currentItem,status}:currentItem)}:currentOrder));announce(`Order ${order.orderNumber} marked ${status.toLowerCase()}.`)}catch(requestError){setError(requestError.message)}
  }
  async function saveProfile(event){
    event.preventDefault();setSaving(true);setError('')
    try{const result=await authRequest('/api/seller/profile',{method:'PATCH',body:JSON.stringify(profile)});setProfile(result.profile);updateUser(result.profile);announce(result.message)}catch(requestError){setError(requestError.message)}finally{setSaving(false)}
  }

  const title=navItems.find(item=>item.id===tab)?.label||'Overview'
  return <main className="seller-dashboard-shell">
    <aside className={`seller-sidebar ${menuOpen?'seller-sidebar-open':''}`}>
      <div className="seller-sidebar-brand"><span><BookOpen size={20}/></span><div><b>BookHub</b><small>SELLER STUDIO</small></div><button className="seller-sidebar-close" onClick={()=>setMenuOpen(false)} aria-label="Close navigation"><X size={18}/></button></div>
      <div className="seller-side-label">WORKSPACE</div>
      <nav className="seller-nav">{navItems.map(({id,label,icon:Icon})=><button key={id} className={tab===id?'selected':''} onClick={()=>setTab(id)}><Icon size={17}/><span>{label}</span>{id==='orders'&&overview?.pendingOrders>0&&<i>{overview.pendingOrders}</i>}</button>)}</nav>
      <div className="seller-sidebar-bottom"><div className="seller-user-avatar">{user.fullName.split(' ').map(part=>part[0]).slice(0,2).join('').toUpperCase()}</div><div className="seller-user-name"><b>{user.fullName}</b><small>Seller account</small></div><button onClick={onLogout} aria-label="Log out"><LogOut size={16}/></button></div>
    </aside>
    {menuOpen&&<button className="seller-sidebar-backdrop" onClick={()=>setMenuOpen(false)} aria-label="Close navigation overlay"/>}
    <section className="seller-dashboard-main">
      <header className="seller-topbar"><button className="seller-menu-button" onClick={()=>setMenuOpen(true)} aria-label="Open navigation"><Menu size={19}/></button><div className="seller-breadcrumb">Seller Studio <ChevronRight size={14}/><b>{title}</b></div><div className="seller-topbar-right"><span className="seller-live-dot"/> Seller account active<Link to="/sell" className="seller-topbar-add"><Plus size={15}/> Add book</Link></div></header>
      <div className="seller-content">
        <div className="seller-page-heading"><div><span className="eyebrow">SELLER WORKSPACE</span><h1>{tab==='overview'?`Welcome back, ${user.fullName.split(' ')[0]}`:title}</h1><p>{tab==='overview'?'Here’s how your books and sales are doing.':tab==='add'?'Add your book details and set a price for buyers.':tab==='books'?'Edit your listings, prices, stock, and availability.':tab==='orders'?'Track orders for books sold from your listings.':tab==='earnings'?'Review sales, commission, and your available balance.':'Keep your seller contact details up to date.'}</p></div>{tab!=='add'&&tab!=='profile'&&<button className="seller-refresh" onClick={refresh}><RefreshCw size={15}/> Refresh</button>}</div>
        {error&&<div className="seller-alert seller-alert-error" role="alert">{error}</div>}
        {success&&<div className="seller-alert seller-alert-success" role="status"><CheckCircle2 size={16}/>{success}</div>}
        {loading?<Loader label="Loading seller data" rows={4}/>:<>
          {tab==='overview'&&<OverviewView overview={overview} books={books} setTab={setTab}/>}
          {tab==='add'&&<SellerBookForm onSubmit={createBook} saving={saving}/>}
          {tab==='books'&&(editing?<SellerBookForm key={editing.id||editing._id} initialBook={editing} onSubmit={editBook} onCancel={()=>setEditing(null)} saving={saving} submitLabel="Save listing changes"/>:<ManageBooksView books={books} onEdit={setEditing} onDelete={setDeleting} onAdd={()=>setTab('add')}/>)}
          {tab==='orders'&&<OrdersView orders={orders} onUpdate={updateOrder}/>}
          {tab==='earnings'&&<EarningsView overview={overview}/>}
          {tab==='profile'&&<ProfileView profile={profile} setProfile={setProfile} onSubmit={saveProfile} saving={saving}/>}
        </>}
      </div>
    </section>
    <Modal open={Boolean(deleting)} title="Delete this listing?" onClose={()=>setDeleting(null)} actions={<><button className="button secondary" onClick={()=>setDeleting(null)}>Keep listing</button><button className="button" onClick={()=>removeBook(deleting)}>Delete listing</button></>}>{deleting&&<p>“{deleting.title}” will be removed from your seller listings.</p>}</Modal>
  </main>
}

function OverviewView({overview,books,setTab}){
  const metrics=[['Total books listed',overview?.totalBooksListed||0,Library],['Total books sold',overview?.totalBooksSold||0,PackageCheck],['Total earnings',money(overview?.totalEarnings),BadgeDollarSign],['Pending orders',overview?.pendingOrders||0,ClipboardList],['Active listings',overview?.activeListings||0,BookOpen]]
  return <><div className="seller-metrics">{metrics.map(([label,value,Icon])=><DashboardCard key={label} title={label} value={value} detail="Updated from your seller account" icon={Icon}/>)}</div><section className="seller-panel seller-overview-panel"><div className="seller-panel-heading"><div><h2>Your latest listings</h2><p>Keep your inventory details current.</p></div><button onClick={()=>setTab('books')}>Manage books <ChevronRight size={15}/></button></div>{books.length?<div className="seller-mini-list">{books.slice(0,4).map(book=><div className="seller-mini-row" key={book.id||book._id}><img src={book.coverImage||book.cover||'/favicon.svg'} alt=""/><div><b>{book.title}</b><small>{book.category} · {book.condition}</small></div><strong>{money(book.sellingPrice)}</strong><span className={`seller-status ${book.availability==='unavailable'||book.quantity===0?'unavailable':''}`}>{book.availability==='unavailable'||book.quantity===0?'Unavailable':'Active'}</span></div>)}</div>:<EmptyState title="Your shelf is ready" text="Add your first book listing to start selling." action="Add a book" onClick={()=>setTab('add')}/>}</section></>
}

function ManageBooksView({books,onEdit,onDelete,onAdd}){
  return <section className="seller-panel"><div className="seller-panel-heading"><div><h2>Book listings <span className="seller-count-pill">{books.length}</span></h2><p>Only you can manage listings created by your seller account.</p></div><button className="seller-panel-primary" onClick={onAdd}><Plus size={15}/> Add a book</button></div>{books.length?<div className="seller-table-wrap"><table className="seller-table"><thead><tr><th>Book</th><th>Category</th><th>Condition</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead><tbody>{books.map(book=><tr key={book.id||book._id}><td><div className="seller-table-book"><img src={book.coverImage||book.cover||'/favicon.svg'} alt=""/><span><b>{book.title}</b><small>{book.author}{book.isbn?` · ISBN ${book.isbn}`:''}</small></span></div></td><td>{book.category}{book.className&&<small className="seller-table-sub">{book.className}</small>}</td><td>{book.condition}</td><td><b>{money(book.sellingPrice)}</b>{book.originalPrice>book.sellingPrice&&<small className="seller-table-sub">Was {money(book.originalPrice)}</small>}</td><td>{book.quantity}</td><td><span className={`seller-status ${book.availability==='unavailable'||book.quantity===0?'unavailable':''}`}>{book.availability==='unavailable'||book.quantity===0?'Unavailable':'Active'}</span></td><td><div className="seller-row-actions"><button onClick={()=>onEdit(book)} title="Edit listing">Edit</button><button className="seller-delete" onClick={()=>onDelete(book)} title="Delete listing"><Trash2 size={14}/></button></div></td></tr>)}</tbody></table></div>:<EmptyState title="No books listed yet" text="Add a book to create your first seller listing." action="Add a book" onClick={onAdd}/>}</section>
}

function OrdersView({orders,onUpdate}){
  return <section className="seller-panel"><div className="seller-panel-heading"><div><h2>Buyer orders</h2><p>Update each order item as it moves to the buyer.</p></div><span className="seller-count-pill">{orders.length} orders</span></div>{orders.length?<div className="seller-orders-list">{orders.map(order=><article className="seller-order-card" key={order._id}><header><div><b>{order.orderNumber}</b><small>Placed {new Date(order.createdAt).toLocaleDateString()} · {order.buyer?.fullName||'BookHub buyer'}</small></div><span>{order.buyer?.email}</span></header>{order.items.map(item=><div className="seller-order-item" key={item._id}><span className="seller-order-book-icon"><BookOpen size={17}/></span><div className="seller-order-item-info"><b>{item.title}</b><small>Quantity {item.quantity} · {money(item.unitPrice)} each</small>{order.shippingAddress&&<small className="seller-shipping-address">Ship to: {order.shippingAddress}</small>}</div><span className={`seller-order-status seller-order-${item.status.toLowerCase()}`}>{item.status}</span><OrderStatusAction order={order} item={item} onUpdate={onUpdate}/></div>)}</article>)}</div>:<EmptyState title="No buyer orders yet" text="Orders for your books will appear here when a buyer checks out."/>}</section>
}
function OrderStatusAction({order,item,onUpdate}){
  const next={Processing:'Shipped',Shipped:'Delivered',Delivered:null}[item.status]
  return next?<button className="seller-status-button" onClick={()=>onUpdate(order,item,next)}>Mark {next.toLowerCase()} <ChevronRight size={14}/></button>:<span className="seller-complete-label">{item.status==='Cancelled'?'Cancelled':'Order complete'}</span>
}

function EarningsView({overview}){
  const summary=[['Total sales',money(overview?.totalSales),'All order items'],['Delivered revenue',money(overview?.revenue),'Delivered books'],['Commission',money(overview?.commission),`${Math.round((overview?.commissionRate||0)*100)}% platform fee`],['Available balance',money(overview?.availableBalance),'After commission']]
  return <><div className="seller-earnings-highlight"><span className="seller-earnings-icon"><Wallet size={22}/></span><div><small>AVAILABLE BALANCE</small><strong>{money(overview?.availableBalance)}</strong><p>Net revenue from delivered orders, after platform commission.</p></div></div><div className="seller-earnings-grid">{summary.map(([label,value,caption])=><article key={label}><span>{label}</span><b>{value}</b><small>{caption}</small></article>)}</div><div className="seller-info-note"><BadgeDollarSign size={17}/><p>Commission is calculated from delivered orders at the configured platform rate. Current rate: <b>{Math.round((overview?.commissionRate||0)*100)}%</b>.</p></div></>
}

function ProfileView({profile,setProfile,onSubmit,saving}){
  return <form className="seller-profile-form" onSubmit={onSubmit}><div className="seller-profile-banner"><span className="seller-profile-avatar">{profile.fullName.split(' ').map(part=>part[0]).slice(0,2).join('').toUpperCase()}</span><div><b>{profile.fullName}</b><small>Verified seller account</small></div></div><div className="seller-profile-grid"><label>Full name<input required minLength="2" maxLength="80" value={profile.fullName} onChange={event=>setProfile(current=>({...current,fullName:event.target.value}))}/></label><label>Email address<input value={profile.email} disabled/><small>Email address is managed by your account security settings.</small></label><label>Phone number<input required type="tel" value={profile.phoneNumber} onChange={event=>setProfile(current=>({...current,phoneNumber:event.target.value}))} placeholder="+1 555 010 1234"/></label><label className="seller-profile-wide">Address<textarea rows="3" maxLength="300" value={profile.address||''} onChange={event=>setProfile(current=>({...current,address:event.target.value}))} placeholder="Street, city, region, postal code"/></label></div><button className="seller-submit-button" disabled={saving}>{saving?'Saving…':'Save profile'} <ChevronRight size={16}/></button></form>
}

function EmptyState({title,text,action,onClick}){return <div className="seller-empty"><span><BookOpen size={22}/></span><h3>{title}</h3><p>{text}</p>{action&&<button onClick={onClick}><Plus size={15}/>{action}</button>}</div>}
