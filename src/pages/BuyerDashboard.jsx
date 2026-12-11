import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Activity, ArrowRight, BookOpen, CheckCircle2, ChevronRight, ClipboardList, Heart, Home, LayoutDashboard, LogOut, MapPin, Menu, Minus, PackageCheck, Plus, ShoppingCart, Star, Trash2, UserRound, X } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { authRequest } from '../auth/authRequest'
import './BuyerDashboard.css'
import { Loader } from '../components/ui'

const tabs=[
  {id:'overview',label:'Overview',icon:LayoutDashboard},
  {id:'profile',label:'My profile',icon:UserRound},
  {id:'orders',label:'My orders',icon:ClipboardList},
  {id:'history',label:'Order history',icon:PackageCheck},
  {id:'wishlist',label:'Wishlist',icon:Heart},
  {id:'cart',label:'Shopping cart',icon:ShoppingCart},
  {id:'addresses',label:'Saved addresses',icon:MapPin},
  {id:'tracking',label:'Track orders',icon:Activity},
  {id:'reviews',label:'Reviews & ratings',icon:Star},
]
const currency=value=>`$${Number(value||0).toFixed(2)}`
const toBook=item=>({id:item.listing||item.bookId,title:item.title,author:item.author,cover:item.coverImage,coverImage:item.coverImage,category:item.category,condition:item.condition,sellerName:item.sellerName,price:item.sellingPrice,sellingPrice:item.sellingPrice,old:item.originalPrice,originalPrice:item.originalPrice})

export default function BuyerDashboard({onLogout,onCartChange,onWishlistChange,onAdd}){
  const [params,setParams]=useSearchParams()
  const tab=tabs.some(item=>item.id===params.get('tab'))?params.get('tab'):'overview'
  const [menuOpen,setMenuOpen]=useState(false)
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  const [summary,setSummary]=useState(null)
  const [orders,setOrders]=useState([])
  const [wishlist,setWishlist]=useState([])
  const [cart,setCart]=useState([])
  const [addresses,setAddresses]=useState([])
  const [profile,setProfile]=useState({fullName:'',email:'',phoneNumber:''})
  const [reviews,setReviews]=useState([])
  const [selectedAddress,setSelectedAddress]=useState('')
  const [reviewDrafts,setReviewDrafts]=useState({})
  const {user,updateUser}=useAuth()

  useEffect(()=>{
    let active=true
    const endpoints={
      overview:['/api/buyer/overview','summary'],profile:['/api/buyer/profile','profile'],
      orders:['/api/buyer/orders','orders'],history:['/api/buyer/orders','orders'],tracking:['/api/buyer/orders','orders'],
      wishlist:['/api/buyer/wishlist','items'],cart:['/api/buyer/cart','items'],addresses:['/api/buyer/addresses','addresses'],reviews:['/api/buyer/reviews','reviews'],
    }
    const [url,key]=endpoints[tab]
    authRequest(url).then(result=>{
      if(!active)return
      const value=result[key]
      if(tab==='overview')setSummary(value)
      if(tab==='profile')setProfile(value)
      if(tab==='orders'||tab==='history'||tab==='tracking')setOrders(value)
      if(tab==='wishlist'){setWishlist(value);onWishlistChange(value)}
      if(tab==='cart'){setCart(value);onCartChange(value);authRequest('/api/buyer/addresses').then(addressResult=>{if(active){setAddresses(addressResult.addresses);setSelectedAddress(addressResult.addresses.find(item=>item.isDefault)?._id||addressResult.addresses[0]?._id||'')}})}
      if(tab==='addresses')setAddresses(value)
      if(tab==='reviews')setReviews(value)
    }).catch(requestError=>{if(active)setError(requestError.message)}).finally(()=>{if(active)setLoading(false)})
    return()=>{active=false}
  },[tab,onCartChange,onWishlistChange])

  const navigateTab=id=>{setLoading(true);setError('');setMessage('');setParams(id==='overview'?{}:{tab:id});setMenuOpen(false)}
  const notify=text=>{setMessage(text);window.setTimeout(()=>setMessage(''),2800)}
  const fail=text=>setError(text)

  async function saveProfile(event){event.preventDefault();setError('');try{const result=await authRequest('/api/buyer/profile',{method:'PATCH',body:JSON.stringify(profile)});setProfile(current=>({...current,...result.profile}));updateUser(result.profile);notify(result.message)}catch(errorValue){fail(errorValue.message)}}
  async function saveAddress(values,id){setError('');try{const result=await authRequest(id?`/api/buyer/addresses/${id}`:'/api/buyer/addresses',{method:id?'PATCH':'POST',body:JSON.stringify(values)});setAddresses(result.addresses);setSelectedAddress(result.addresses.find(item=>item.isDefault)?._id||result.addresses[0]?._id||'');notify(result.message)}catch(errorValue){fail(errorValue.message)}}
  async function removeAddress(id){if(!window.confirm('Remove this saved address?'))return;try{const result=await authRequest(`/api/buyer/addresses/${id}`,{method:'DELETE'});setAddresses(result.addresses);setSelectedAddress(result.addresses.find(item=>item.isDefault)?._id||result.addresses[0]?._id||'');notify(result.message)}catch(errorValue){fail(errorValue.message)}}
  async function removeWishlist(item){try{const result=await authRequest(`/api/buyer/wishlist/items/${encodeURIComponent(item.bookId)}`,{method:'DELETE'});setWishlist(result.items);onWishlistChange(result.items);notify(result.message)}catch(errorValue){fail(errorValue.message)}}
  async function removeCart(item){try{const result=await authRequest(`/api/buyer/cart/items/${item._id}`,{method:'DELETE'});setCart(result.items);onCartChange(result.items);notify(result.message)}catch(errorValue){fail(errorValue.message)}}
  async function changeQuantity(item,quantity){try{const result=await authRequest(`/api/buyer/cart/items/${item._id}`,{method:'PATCH',body:JSON.stringify({quantity})});setCart(result.items);onCartChange(result.items)}catch(errorValue){fail(errorValue.message)}}
  async function checkout(){setError('');try{const result=await authRequest('/api/buyer/orders',{method:'POST',body:JSON.stringify({addressId:selectedAddress})});setCart([]);onCartChange([]);navigateTab('orders');notify(result.message)}catch(errorValue){fail(errorValue.message)}}
  async function cancelOrder(order){if(!window.confirm(`Cancel order ${order.orderNumber}?`))return;try{const result=await authRequest(`/api/buyer/orders/${order._id}/cancel`,{method:'PATCH'});setOrders(current=>current.map(item=>item._id===order._id?result.order:item));notify(result.message)}catch(errorValue){fail(errorValue.message)}}
  async function submitReview(order,item){const draft=reviewDrafts[item.listing]||{rating:5,comment:''};try{const result=await authRequest('/api/buyer/reviews',{method:'POST',body:JSON.stringify({listingId:item.listing,rating:draft.rating,comment:draft.comment})});setReviews(current=>[result.review,...current]);notify(result.message)}catch(errorValue){fail(errorValue.message)}}

  const title=tabs.find(item=>item.id===tab)?.label||'Overview'
  const activeOrders=orders.filter(order=>order.items.some(item=>['Processing','Shipped'].includes(item.status)))
  const historicalOrders=orders.filter(order=>order.items.every(item=>['Delivered','Cancelled'].includes(item.status)))
  return <main className="buyer-dashboard-shell">
    <aside className={`buyer-sidebar ${menuOpen?'buyer-sidebar-open':''}`}><div className="buyer-sidebar-brand"><span><BookOpen size={20}/></span><div><b>BookHub</b><small>READER SPACE</small></div><button className="buyer-sidebar-close" onClick={()=>setMenuOpen(false)} aria-label="Close navigation"><X size={18}/></button></div><div className="buyer-side-label">MY ACCOUNT</div><nav className="buyer-nav">{tabs.map(({id,label,icon:Icon})=><button key={id} className={tab===id?'selected':''} onClick={()=>navigateTab(id)}><Icon size={17}/><span>{label}</span>{id==='orders'&&summary?.activeOrders>0&&<i>{summary.activeOrders}</i>}</button>)}</nav><div className="buyer-sidebar-bottom"><div className="buyer-user-avatar">{user.fullName.split(' ').map(part=>part[0]).slice(0,2).join('').toUpperCase()}</div><div className="buyer-user-name"><b>{user.fullName}</b><small>BookHub buyer</small></div><button onClick={onLogout} aria-label="Log out"><LogOut size={16}/></button></div></aside>
    {menuOpen&&<button className="buyer-sidebar-backdrop" onClick={()=>setMenuOpen(false)} aria-label="Close navigation overlay"/>}
    <section className="buyer-dashboard-main"><header className="buyer-topbar"><button className="buyer-menu-button" onClick={()=>setMenuOpen(true)} aria-label="Open navigation"><Menu size={19}/></button><div className="buyer-breadcrumb">Reader Space <ChevronRight size={14}/><b>{title}</b></div><div className="buyer-topbar-right"><span className="buyer-live-dot"/> Your BookHub account<Link to="/books" className="buyer-browse-link">Browse books <ArrowRight size={14}/></Link></div></header>
      <div className="buyer-content"><div className="buyer-page-heading"><div><span className="eyebrow">YOUR BOOKHUB</span><h1>{tab==='overview'?`Hello, ${user.fullName.split(' ')[0]}`:title}</h1><p>{tab==='overview'?'Your books, orders, and reading list in one place.':pageSubtitle(tab)}</p></div></div>
        {error&&<div className="buyer-alert buyer-alert-error" role="alert">{error}</div>}{message&&<div className="buyer-alert buyer-alert-success" role="status"><CheckCircle2 size={16}/>{message}</div>}
        {loading?<Loader label="Loading your account" rows={4}/>:<>
          {tab==='overview'&&<Overview summary={summary} orders={orders.length?orders:summary?.recentOrders||[]} setTab={navigateTab}/>}
          {tab==='profile'&&<ProfileForm profile={profile} setProfile={setProfile} onSubmit={saveProfile}/>}
          {tab==='orders'&&<OrdersList orders={activeOrders} onCancel={cancelOrder} onTracking={()=>navigateTab('tracking')}/>}
          {tab==='history'&&<OrdersList orders={historicalOrders} history onCancel={cancelOrder}/>}
          {tab==='tracking'&&<TrackingList orders={activeOrders}/>}
          {tab==='wishlist'&&<WishlistView items={wishlist} onRemove={removeWishlist} onAdd={book=>onAdd(toBook(book))}/>}
          {tab==='cart'&&<CartView items={cart} addresses={addresses} selectedAddress={selectedAddress} setSelectedAddress={setSelectedAddress} onRemove={removeCart} onQuantity={changeQuantity} onCheckout={checkout} setTab={navigateTab}/>}
          {tab==='addresses'&&<AddressesView addresses={addresses} onSave={saveAddress} onRemove={removeAddress}/>}
          {tab==='reviews'&&<ReviewsView orders={orders} reviews={reviews} drafts={reviewDrafts} setDrafts={setReviewDrafts} onSubmit={submitReview} setTab={navigateTab}/>}
        </>}
      </div>
    </section>
  </main>
}

function pageSubtitle(tab){return({profile:'Manage the details connected to your buyer account.',orders:'Orders that are being prepared or delivered to you.',history:'A record of the books already delivered or cancelled.',wishlist:'Books you saved for your next reading adventure.',cart:'Review your books and choose a saved delivery address.',addresses:'Manage the places you would like your books delivered.',tracking:'Follow the latest status for every active order.',reviews:'Share your experience after a book has been delivered.'})[tab]||''}

function Overview({summary,orders,setTab}){
  const stats=[['Orders placed',summary?.totalOrders||0,ClipboardList,'orders'],['On their way',summary?.activeOrders||0,Activity,'tracking'],['Books delivered',summary?.deliveredOrders||0,PackageCheck,'history'],['Wishlist books',summary?.wishlistCount||0,Heart,'wishlist']]
  return <><div className="buyer-welcome-banner"><div><span className="buyer-banner-tag">A READER'S LITTLE CORNER</span><h2>Good stories look good on you.</h2><p>Keep track of your books and discover what to read next.</p><Link to="/books" className="buyer-primary-button">Find a book <ArrowRight size={15}/></Link></div><div className="buyer-banner-art"><span>BOOKS</span><BookOpen size={47}/></div></div><div className="buyer-stat-grid">{stats.map(([label,value,Icon,target])=><button key={label} onClick={()=>setTab(target)}><span><Icon size={17}/></span><small>{label}</small><b>{value}</b><i>View details <ChevronRight size={12}/></i></button>)}</div><section className="buyer-panel"><PanelHeading title="Recent orders" action="View all orders" onAction={()=>setTab('orders')}/>{orders.length?<OrdersList orders={orders.slice(0,2)} compact onTracking={()=>setTab('tracking')}/>:<EmptyBuyer title="Your reading journey starts here" text="When you order a book, its delivery updates will show up here." action="Browse books" to="/books"/>}</section></>
}

function PanelHeading({title,action,onAction}){return <div className="buyer-panel-heading"><h2>{title}</h2>{action&&<button onClick={onAction}>{action} <ChevronRight size={14}/></button>}</div>}
function EmptyBuyer({title,text,action,to,onAction}){return <div className="buyer-empty"><span><BookOpen size={23}/></span><h3>{title}</h3><p>{text}</p>{action&&(to?<Link to={to} className="buyer-primary-button">{action}<ArrowRight size={14}/></Link>:<button onClick={onAction} className="buyer-primary-button">{action}<ArrowRight size={14}/></button>)}</div>}

function OrdersList({orders,onCancel,history=false,compact=false,onTracking}){
  if(!orders.length)return <section className="buyer-panel"><EmptyBuyer title={history?'No order history yet':'No active orders'} text={history?'Delivered and cancelled orders will be saved here.':'Your active orders will appear here after checkout.'} action="Browse books" to="/books"/></section>
  return <div className="buyer-orders-list">{orders.map(order=>{const canCancel=order.items.every(item=>item.status==='Processing');return <article className="buyer-order-card" key={order._id}><header><div><b>{order.orderNumber}</b><small>Placed {new Date(order.createdAt).toLocaleDateString()} · Cash on delivery</small></div><strong>{currency(order.total)}</strong></header>{order.items.map(item=><div className="buyer-order-item" key={item._id}><img src={item.coverImage||'/favicon.svg'} alt=""/><div className="buyer-order-item-info"><b>{item.title}</b><small>Sold by {item.sellerName||'BookHub seller'} · Qty {item.quantity}</small><span className={`buyer-order-status status-${item.status.toLowerCase()}`}>{item.status}</span></div>{item.listing&&<Link className="buyer-small-link" to={`/books/${item.listing}`}>Book details</Link>}</div>)}{!compact&&<footer>{onTracking&&order.items.some(item=>['Processing','Shipped'].includes(item.status))&&<button className="buyer-text-button" onClick={onTracking}>Track order <ArrowRight size={13}/></button>}{canCancel&&onCancel&&<button className="buyer-cancel-button" onClick={()=>onCancel(order)}>Cancel order</button>}</footer>}</article>})}</div>
}

function TrackingList({orders}){
  return orders.length?<div className="buyer-orders-list">{orders.map(order=><article className="buyer-order-card buyer-track-card" key={order._id}><header><div><b>{order.orderNumber}</b><small>Ordered {new Date(order.createdAt).toLocaleDateString()}</small></div><strong>{currency(order.total)}</strong></header>{order.items.map(item=><div className="buyer-track-item" key={item._id}><div className="buyer-track-book"><img src={item.coverImage||'/favicon.svg'} alt=""/><div><b>{item.title}</b><small>{item.status==='Processing'?'Seller is preparing your order':item.status==='Shipped'?'Your book is on its way':'Delivered'}</small></div></div><div className="buyer-tracking-steps">{['Processing','Shipped','Delivered'].map((step,index)=>{const current=['Processing','Shipped','Delivered'].indexOf(item.status);return <div key={step} className={index<=current?'step-done':''}><i>{index<current?'✓':index+1}</i><span>{step}</span></div>})}</div></div>)}</article>)}</div>:<section className="buyer-panel"><EmptyBuyer title="Nothing to track right now" text="Order tracking will appear here as soon as you place an order." action="Browse books" to="/books"/></section>
}

function ProfileForm({profile,setProfile,onSubmit}){return <form className="buyer-panel buyer-profile-form" onSubmit={onSubmit}><div className="buyer-profile-intro"><span>{profile.fullName?.split(' ').map(part=>part[0]).slice(0,2).join('').toUpperCase()}</span><div><b>{profile.fullName}</b><small>BookHub buyer account</small></div></div><div className="buyer-form-grid"><label>Full name<input required minLength="2" maxLength="80" value={profile.fullName||''} onChange={e=>setProfile(current=>({...current,fullName:e.target.value}))}/></label><label>Email address<input value={profile.email||''} disabled/><small>Email is managed by your login settings.</small></label><label>Phone number<input type="tel" required value={profile.phoneNumber||''} onChange={e=>setProfile(current=>({...current,phoneNumber:e.target.value}))} placeholder="+1 555 010 1234"/></label></div><button className="buyer-primary-button">Save profile <CheckCircle2 size={15}/></button></form>}

function WishlistView({items,onRemove,onAdd}){return <section className="buyer-panel"><PanelHeading title={`Saved books · ${items.length}`}/>{items.length?<div className="buyer-product-list">{items.map(item=><article key={item._id}><img src={item.coverImage||'/favicon.svg'} alt=""/><div><b>{item.title}</b><small>by {item.author||'BookHub author'}</small><small>{item.category} · {item.condition}</small><strong>{currency(item.sellingPrice)}</strong></div><button onClick={()=>onAdd(item)} className="buyer-mini-primary"><ShoppingCart size={14}/> Add to cart</button><button onClick={()=>onRemove(item)} className="buyer-icon-remove" aria-label="Remove from wishlist"><Trash2 size={15}/></button></article>)}</div>:<EmptyBuyer title="Your wishlist is waiting for a story" text="Save books you are interested in and find them here later." action="Browse books" to="/books"/>}</section>}

function CartView({items,addresses,selectedAddress,setSelectedAddress,onRemove,onQuantity,onCheckout,setTab}){
  const subtotal=items.reduce((sum,item)=>sum+item.sellingPrice*item.quantity,0)
  const hasDemo=items.some(item=>!item.listing)
  return items.length?<div className="buyer-cart-layout"><section className="buyer-panel"><PanelHeading title={`Shopping cart · ${items.reduce((sum,item)=>sum+item.quantity,0)} items`}/><div className="buyer-cart-list">{items.map(item=><article key={item._id}><img src={item.coverImage||'/favicon.svg'} alt=""/><div className="buyer-cart-item-info"><b>{item.title}</b><small>by {item.author||'BookHub author'}</small><small>Sold by {item.sellerName||'BookHub seller'}</small><div className="buyer-quantity-control"><button onClick={()=>item.quantity>1?onQuantity(item,item.quantity-1):onRemove(item)} aria-label="Decrease quantity"><Minus size={13}/></button><span>{item.quantity}</span><button onClick={()=>onQuantity(item,item.quantity+1)} aria-label="Increase quantity"><Plus size={13}/></button></div></div><strong>{currency(item.sellingPrice*item.quantity)}</strong><button className="buyer-icon-remove" onClick={()=>onRemove(item)} aria-label="Remove from cart"><Trash2 size={15}/></button></article>)}</div><Link to="/books" className="buyer-text-button"><ArrowRight size={13}/> Continue browsing</Link></section><aside className="buyer-panel buyer-cart-summary"><h2>Order summary</h2><div><span>Subtotal</span><b>{currency(subtotal)}</b></div><div><span>Shipping</span><b>Calculated at checkout</b></div><hr/><div className="buyer-cart-total"><span>Total</span><strong>{currency(subtotal)}</strong></div><label>Delivery address<select value={selectedAddress} onChange={e=>setSelectedAddress(e.target.value)}><option value="">Choose a saved address</option>{addresses.map(address=><option key={address._id} value={address._id}>{address.label}: {address.line1}, {address.city}</option>)}</select></label>{!addresses.length&&<button className="buyer-inline-link" onClick={()=>setTab('addresses')}>Add a delivery address</button>}{hasDemo&&<p className="buyer-checkout-note">Demo catalog books cannot be checked out. Remove them and choose a seller-listed book.</p>}<button className="buyer-primary-button buyer-checkout-button" disabled={!selectedAddress||hasDemo} onClick={onCheckout}>Place cash-on-delivery order <ArrowRight size={15}/></button><small className="buyer-cod-note">Cash is due when your order arrives. No online payment is collected here.</small></aside></div>:<section className="buyer-panel"><EmptyBuyer title="Your cart is taking a little break" text="Add a book to your cart and it will be ready for checkout here." action="Browse books" to="/books"/></section>
}

const emptyAddress={label:'Home',fullName:'',phoneNumber:'',line1:'',line2:'',city:'',state:'',postalCode:'',country:'United States',isDefault:false}
function AddressesView({addresses,onSave,onRemove}){const[editing,setEditing]=useState(null),[form,setForm]=useState(emptyAddress),[showForm,setShowForm]=useState(false);const edit=address=>{setEditing(address._id);setForm({...address});setShowForm(true)};const start=()=>{setEditing(null);setForm(emptyAddress);setShowForm(true)};const submit=event=>{event.preventDefault();onSave(form,editing);setShowForm(false)};return <div className="buyer-address-layout"><section className="buyer-panel"><PanelHeading title="Saved delivery addresses" action={showForm?'Cancel':'Add address'} onAction={()=>showForm?setShowForm(false):start()}/>{showForm&&<form className="buyer-address-form" onSubmit={submit}><div className="buyer-form-grid"><label>Address label<input value={form.label} onChange={e=>setForm(current=>({...current,label:e.target.value}))} placeholder="Home, School, Work"/></label><label>Recipient name<input required value={form.fullName} onChange={e=>setForm(current=>({...current,fullName:e.target.value}))}/></label><label>Phone number<input required type="tel" value={form.phoneNumber} onChange={e=>setForm(current=>({...current,phoneNumber:e.target.value}))}/></label><label>Street address<input required value={form.line1} onChange={e=>setForm(current=>({...current,line1:e.target.value}))}/></label><label>Apartment / unit<input value={form.line2||''} onChange={e=>setForm(current=>({...current,line2:e.target.value}))}/></label><label>City<input required value={form.city} onChange={e=>setForm(current=>({...current,city:e.target.value}))}/></label><label>State / region<input required value={form.state} onChange={e=>setForm(current=>({...current,state:e.target.value}))}/></label><label>Postal code<input required value={form.postalCode} onChange={e=>setForm(current=>({...current,postalCode:e.target.value}))}/></label><label>Country<input required value={form.country} onChange={e=>setForm(current=>({...current,country:e.target.value}))}/></label></div><label className="buyer-default-check"><input type="checkbox" checked={Boolean(form.isDefault)} onChange={e=>setForm(current=>({...current,isDefault:e.target.checked}))}/> Set as default delivery address</label><button className="buyer-primary-button">{editing?'Save address':'Add address'} <CheckCircle2 size={15}/></button></form>}{addresses.length?<div className="buyer-address-list">{addresses.map(address=><article key={address._id}><span><Home size={17}/></span><div><b>{address.label}{address.isDefault&&<i>DEFAULT</i>}</b><small>{address.fullName} · {address.phoneNumber}</small><small>{[address.line1,address.line2,address.city,address.state,address.postalCode,address.country].filter(Boolean).join(', ')}</small></div><button onClick={()=>edit(address)}>Edit</button><button className="buyer-icon-remove" onClick={()=>onRemove(address._id)} aria-label="Delete address"><Trash2 size={15}/></button></article>)}</div>:!showForm&&<EmptyBuyer title="Add a delivery address" text="Save an address to check out your books faster." action="Add address" onClick={start}/>}</section></div>}

function ReviewsView({orders,reviews,drafts,setDrafts,onSubmit,setTab}){const reviewed=new Set(reviews.map(review=>String(review.listing?._id||review.listing)));const purchased=orders.flatMap(order=>order.items.filter(item=>item.status==='Delivered'&&item.listing).map(item=>({order,item}))).filter(entry=>!reviewed.has(String(entry.item.listing)));return <div className="buyer-review-layout"><section className="buyer-panel"><PanelHeading title="Books ready for a review"/>{purchased.length?<div className="buyer-review-list">{purchased.map(({order,item})=>{const draft=drafts[item.listing]||{rating:5,comment:''};return <article key={item._id}><img src={item.coverImage||'/favicon.svg'} alt=""/><div className="buyer-review-book"><b>{item.title}</b><small>Delivered · Order {order.orderNumber}</small><div className="buyer-star-picker">{[1,2,3,4,5].map(rating=><button type="button" key={rating} className={rating<=draft.rating?'active':''} onClick={()=>setDrafts(current=>({...current,[item.listing]:{...draft,rating}}))} aria-label={`${rating} stars`}><Star size={17} fill={rating<=draft.rating?'currentColor':'none'}/></button>)}</div><textarea value={draft.comment} onChange={e=>setDrafts(current=>({...current,[item.listing]:{...draft,comment:e.target.value}}))} rows="3" maxLength="2000" placeholder="Share a helpful note about the book and seller..."/><button className="buyer-primary-button" onClick={()=>onSubmit(order,item)}>Post review <ArrowRight size={14}/></button></div></article>})}</div>:<EmptyBuyer title="Reviews are unlocked after delivery" text="Once an order is delivered, you can rate the book and share a review here." action="View order history" onClick={()=>setTab('history')}/>}</section><section className="buyer-panel"><PanelHeading title="Your reviews"/>{reviews.length?reviews.map(review=><article className="buyer-existing-review" key={review._id}><b>{review.listing?.title||'Book review'}</b><span>{'★'.repeat(review.rating)}<i>{'★'.repeat(5-review.rating)}</i></span><p>{review.comment||'No written comment.'}</p></article>):<p className="buyer-muted">Your posted reviews will show here.</p>}</section></div>}
