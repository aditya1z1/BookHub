import { useState } from 'react'
import { ArrowLeft, ImagePlus, Save } from 'lucide-react'
import { categoryGroups, schoolClasses, bookConditions, boards, languages } from '../data/categories'

const blank = { title:'', author:'', isbn:'', category:'', className:'', subject:'', board:'', description:'', coverImage:'', originalPrice:'', sellingPrice:'', condition:'Like New', language:'English', quantity:'1', publicationName:'', availability:'active' }

export default function SellerBookForm({ initialBook, onSubmit, onCancel, saving, submitLabel='Publish book' }) {
  const [form,setForm]=useState(()=>initialBook?{
    ...blank,...initialBook,
    className:initialBook.className||initialBook.class||'',
    coverImage:initialBook.coverImage||initialBook.cover||'',
    originalPrice:initialBook.originalPrice??initialBook.old??'',
    sellingPrice:initialBook.sellingPrice??initialBook.price??'',
    quantity:initialBook.quantity??1,
    availability:initialBook.availability==='unavailable'?'unavailable':'active',
  }:blank)
  const [validationError,setValidationError]=useState('')
  const set=(key,value)=>setForm(current=>({...current,[key]:value}))
  const ncert=form.category==='NCERT Class 1 to Class 12'

  function submit(event){
    event.preventDefault();setValidationError('')
    if(Number(form.sellingPrice)>Number(form.originalPrice)){setValidationError('Selling price cannot be higher than the original price.');return}
    onSubmit({...form,originalPrice:Number(form.originalPrice),sellingPrice:Number(form.sellingPrice),quantity:Number(form.quantity)})
  }

  return <form className="seller-book-form" onSubmit={submit}>
    {onCancel&&<button className="seller-back-link" type="button" onClick={onCancel}><ArrowLeft size={15}/> Back to my books</button>}
    <div className="seller-form-section-title"><span>01</span><div><h3>Book information</h3><p>Enter the details readers will use to find this book.</p></div></div>
    <div className="seller-form-grid">
      <label>Book title <i>*</i><input required maxLength="180" value={form.title} onChange={e=>set('title',e.target.value)} placeholder="Book title"/></label>
      <label>Author <i>*</i><input required maxLength="120" value={form.author} onChange={e=>set('author',e.target.value)} placeholder="Author name"/></label>
      <label>ISBN<input maxLength="32" value={form.isbn} onChange={e=>set('isbn',e.target.value)} placeholder="ISBN-13 (optional)"/></label>
      <label>Category <i>*</i><select required value={form.category} onChange={e=>set('category',e.target.value)}><option value="">Choose a category</option>{categoryGroups.map(group=><optgroup key={group.name} label={group.name}>{group.categories.map(category=><option key={category}>{category}</option>)}</optgroup>)}</select></label>
      {ncert&&<label>Class <i>*</i><select required value={form.className} onChange={e=>set('className',e.target.value)}><option value="">Choose a class</option>{schoolClasses.map(item=><option key={item}>{item}</option>)}</select></label>}
      <label>Subject<input maxLength="100" value={form.subject} onChange={e=>set('subject',e.target.value)} placeholder="e.g. Mathematics"/></label>
      <label>Board<select value={form.board} onChange={e=>set('board',e.target.value)}><option value="">Choose a board</option>{boards.map(item=><option key={item}>{item}</option>)}</select></label>
      <label>Language <i>*</i><select required value={form.language} onChange={e=>set('language',e.target.value)}>{languages.map(item=><option key={item}>{item}</option>)}</select></label>
      <label>Publication name<input maxLength="160" value={form.publicationName} onChange={e=>set('publicationName',e.target.value)} placeholder="Publisher (optional)"/></label>
      <label className="seller-form-wide">Book description<textarea rows="4" maxLength="5000" value={form.description} onChange={e=>set('description',e.target.value)} placeholder="Describe the edition, highlights, and any notes for buyers..."/></label>
      <label className="seller-form-wide">Book cover image URL <i>*</i><span className="seller-label-note">Use a public https image address.</span><span className="cover-url-input"><ImagePlus size={16}/><input required type="url" value={form.coverImage} onChange={e=>set('coverImage',e.target.value)} placeholder="https://example.com/book-cover.jpg"/></span></label>
      {form.coverImage&&<div className="cover-preview seller-form-wide"><img src={form.coverImage} alt="Book cover preview" onError={event=>{event.currentTarget.style.display='none'}}/><span>Cover preview</span></div>}
    </div>
    <div className="seller-form-section-title seller-form-pricing-title"><span>02</span><div><h3>Condition, price & stock</h3><p>For pre-loved books, enter the price you want buyers to pay.</p></div></div>
    <div className="seller-form-grid">
      <label>Condition <i>*</i><select required value={form.condition} onChange={e=>set('condition',e.target.value)}>{bookConditions.map(item=><option key={item}>{item}</option>)}</select></label>
      <label>Quantity available <i>*</i><input required type="number" min="0" max="10000" step="1" value={form.quantity} onChange={e=>set('quantity',e.target.value)}/></label>
      <label>Original price ($) <i>*</i><input required type="number" min="0.01" step="0.01" value={form.originalPrice} onChange={e=>set('originalPrice',e.target.value)} placeholder="0.00"/></label>
      <label>Selling price ($) <i>*</i><input required type="number" min="0.01" step="0.01" value={form.sellingPrice} onChange={e=>set('sellingPrice',e.target.value)} placeholder="0.00"/></label>
      <label>Listing availability<select value={form.availability} onChange={e=>set('availability',e.target.value)}><option value="active">Active</option><option value="unavailable">Unavailable</option></select></label>
    </div>
    {validationError&&<div className="seller-form-error" role="alert">{validationError}</div>}
    <div className="seller-book-form-actions">{onCancel&&<button type="button" className="seller-plain-button" onClick={onCancel}>Cancel</button>}<button type="submit" className="seller-submit-button" disabled={saving}>{saving?'Saving…':submitLabel}<Save size={16}/></button></div>
  </form>
}
