import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, BookOpen, CheckCircle2, Tag } from 'lucide-react'
import { categoryGroups, schoolClasses, bookConditions, boards, languages, getDiscountPercentage } from '../data/categories'
import './SellBookPage.css'

const blankBook = { title:'', author:'', category:'', class:'', board:'', language:'English', condition:'Like New', sellerName:'', originalPrice:'', sellingPrice:'', availability:true }

export default function SellBookPage({ onPublish }) {
  const [form,setForm]=useState(blankBook)
  const [saved,setSaved]=useState(false)
  const navigate=useNavigate()
  const update=(key,value)=>setForm(current=>({...current,[key]:value}))
  const preview={originalPrice:Number(form.originalPrice)||0,sellingPrice:Number(form.sellingPrice)||0}
  const discount=getDiscountPercentage(preview)
  const hasClass=form.category==='NCERT Class 1 to Class 12'

  const submit=(event)=>{
    event.preventDefault()
    if(!form.title.trim()||!form.author.trim()||!form.category||!form.sellerName.trim()||Number(form.originalPrice)<=0||Number(form.sellingPrice)<=0) return
    onPublish({
      ...form,
      id:Date.now(),
      title:form.title.trim(), author:form.author.trim(), sellerName:form.sellerName.trim(),
      originalPrice:Number(form.originalPrice), sellingPrice:Number(form.sellingPrice),
      old:Number(form.originalPrice), price:Number(form.sellingPrice), discountPercentage:discount,
      class:hasClass?form.class:'', availability:form.availability?'Available':'Out of stock', stock:form.availability?1:0,
      genre:form.category, rating:0, cover:'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=500&q=85', color:'#e9e4f5', tag:'Reader listed',
    })
    setSaved(true)
    window.setTimeout(()=>navigate('/books'),900)
  }

  return <main className="page-wrap sell-page"><div className="sell-page-intro"><div className="sell-intro-icon"><BookOpen size={21}/></div><span className="eyebrow">GIVE A GOOD BOOK A NEW HOME</span><h1>List a book for sale</h1><p>Set a fair price, share a few details, and connect your book with its next reader.</p></div>
    <form className="sell-form" onSubmit={submit}>
      <div className="sell-form-heading"><div><span>01</span><div><h2>Book details</h2><p>Help readers find the right edition.</p></div></div><BookOpen size={19}/></div>
      <div className="sell-form-grid"><label>Book title <em>*</em><input required value={form.title} onChange={e=>update('title',e.target.value)} placeholder="e.g. Introduction to Data Science"/></label><label>Author <em>*</em><input required value={form.author} onChange={e=>update('author',e.target.value)} placeholder="Author's name"/></label>
        <label>Category <em>*</em><select required value={form.category} onChange={e=>update('category',e.target.value)}><option value="">Choose a category</option>{categoryGroups.map(group=><optgroup label={group.name} key={group.name}>{group.categories.map(category=><option key={category}>{category}</option>)}</optgroup>)}</select></label>
        {hasClass&&<label>Class <em>*</em><select required value={form.class} onChange={e=>update('class',e.target.value)}><option value="">Choose class</option>{schoolClasses.map(item=><option key={item}>{item}</option>)}</select></label>}
        <label>Board<select value={form.board} onChange={e=>update('board',e.target.value)}><option value="">Select board (optional)</option>{boards.map(item=><option key={item}>{item}</option>)}</select></label><label>Language<select value={form.language} onChange={e=>update('language',e.target.value)}>{languages.map(item=><option key={item}>{item}</option>)}</select></label>
      </div>
      <div className="sell-form-heading price-heading"><div><span>02</span><div><h2>Condition & pricing</h2><p>Second-hand sellers set their own selling price. New books can be priced by the seller or admin.</p></div></div><Tag size={19}/></div>
      <div className="sell-form-grid"><label>Book condition <em>*</em><select required value={form.condition} onChange={e=>update('condition',e.target.value)}>{bookConditions.map(item=><option key={item}>{item}</option>)}</select></label><label>Seller name <em>*</em><input required value={form.sellerName} onChange={e=>update('sellerName',e.target.value)} placeholder="Name shown to buyers"/></label><label>Original price ($) <em>*</em><input required min="0.01" step="0.01" type="number" value={form.originalPrice} onChange={e=>update('originalPrice',e.target.value)} placeholder="0.00"/></label><label>Your selling price ($) <em>*</em><input required min="0.01" step="0.01" type="number" value={form.sellingPrice} onChange={e=>update('sellingPrice',e.target.value)} placeholder="Set the price buyers pay"/></label></div>
      <div className="price-preview"><div><span>Buyer price</span><strong>${(Number(form.sellingPrice)||0).toFixed(2)}</strong></div><div><span>Original price</span><b>${(Number(form.originalPrice)||0).toFixed(2)}</b></div><div><span>Discount</span><b className="preview-discount">{discount}% off</b></div></div>
      <label className="availability-toggle"><input type="checkbox" checked={form.availability} onChange={e=>update('availability',e.target.checked)}/><span><b>Available for purchase</b><small>Turn this off to save the listing as unavailable.</small></span></label>
      <div className="seller-form-note"><CheckCircle2 size={16}/><span>Your chosen selling price is displayed to buyers. BookHub does not change seller-set prices.</span></div>
      {saved&&<div className="sell-saved"><CheckCircle2 size={17}/> Book listing saved. Opening the catalog…</div>}
      <button type="submit" className="home-primary sell-submit">Publish book <ArrowRight size={17}/></button>
    </form>
  </main>
}
