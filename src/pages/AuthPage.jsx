import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, BookOpen, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { authRequest } from '../auth/authRequest'
import './AuthPage.css'

const dashboardFor = role => `/dashboard/${role}`

export default function AuthPage({ mode = 'login' }) {
  const [form,setForm]=useState({fullName:'',email:'',phoneNumber:'',password:'',confirmPassword:'',role:'buyer'})
  const [error,setError]=useState('')
  const [success,setSuccess]=useState('')
  const [resetLink,setResetLink]=useState('')
  const [submitting,setSubmitting]=useState(false)
  const [showPassword,setShowPassword]=useState(false)
  const [searchParams]=useSearchParams()
  const navigate=useNavigate()
  const location=useLocation()
  const {login,register}=useAuth()
  const update=(key,value)=>setForm(current=>({...current,[key]:value}))
  const isRegister=mode==='register', isForgot=mode==='forgot', isReset=mode==='reset'
  const heading=isRegister?'Create your account':isForgot?'Reset your password':isReset?'Choose a new password':'Welcome back'

  async function submit(event){
    event.preventDefault();setError('');setSuccess('');setSubmitting(true)
    try{
      if(isRegister){
        if(form.password!==form.confirmPassword) throw new Error('Your passwords do not match.')
        if(form.password.length<10) throw new Error('Use at least 10 characters for your password.')
        const user=await register({fullName:form.fullName,email:form.email,phoneNumber:form.phoneNumber,password:form.password,role:form.role})
        navigate(location.state?.from||dashboardFor(user.role),{replace:true})
      }else if(mode==='login'){
        const user=await login({email:form.email,password:form.password})
        navigate(location.state?.from||dashboardFor(user.role),{replace:true})
      }else if(isForgot){
        const result=await authRequest('/api/auth/forgot-password',{method:'POST',body:JSON.stringify({email:form.email})})
        setSuccess(result.message)
        setResetLink(result.developmentResetUrl||'')
      }else{
        if(form.password!==form.confirmPassword) throw new Error('Your passwords do not match.')
        if(form.password.length<10) throw new Error('Use at least 10 characters for your password.')
        const result=await authRequest('/api/auth/reset-password',{method:'POST',body:JSON.stringify({token:searchParams.get('token'),password:form.password})})
        setSuccess(result.message)
      }
    }catch(requestError){setError(requestError.message)}finally{setSubmitting(false)}
  }

  return <main className="auth-page-shell"><section className="auth-page-card">
    <Link to="/" className="auth-logo"><span><BookOpen size={20}/></span>Book<span>Hub</span></Link>
    <div className="auth-page-eyebrow">{isRegister?'JOIN THE READER COMMUNITY':isForgot||isReset?'ACCOUNT RECOVERY':'YOUR NEXT CHAPTER STARTS HERE'}</div>
    <h1>{heading}</h1>
    <p className="auth-page-subtitle">{isRegister?'Create an account to find books and pass stories along.':isForgot?'Enter the email on your account and we’ll send reset instructions.':isReset?'Your new password must be at least 10 characters.':'Sign in to pick up where your last chapter left off.'}</p>
    {error&&<div className="auth-message auth-error" role="alert">{error}</div>}
    {success&&<div className="auth-message auth-success" role="status"><CheckCircle2 size={16}/><span>{success}</span></div>}
    {resetLink&&<div className="dev-reset"><b>Local development reset link</b><Link to={resetLink.replace(window.location.origin,'')}>Open password reset page <ArrowRight size={14}/></Link></div>}
    {!(isForgot&&success)&&!(isReset&&success)&&<form className="auth-form" onSubmit={submit}>
      {isRegister&&<>
        <label>Full name<input autoComplete="name" value={form.fullName} onChange={e=>update('fullName',e.target.value)} placeholder="Your full name" minLength="2" maxLength="80" required/></label>
        <label>Phone number<input type="tel" autoComplete="tel" value={form.phoneNumber} onChange={e=>update('phoneNumber',e.target.value)} placeholder="+1 555 010 1234" pattern="\+?[1-9][0-9\s()-]{7,19}" title="Enter a valid phone number" required/></label>
      </>}
      {!isReset&&<label>Email address<span className="auth-input-wrap"><Mail size={16}/><input type="email" autoComplete="email" value={form.email} onChange={e=>update('email',e.target.value)} placeholder="you@example.com" maxLength="254" required/></span></label>}
      {isRegister&&<label>Account role<select value={form.role} onChange={e=>update('role',e.target.value)}><option value="buyer">Buyer</option><option value="seller">Seller</option></select><small className="field-help">Admin accounts are created through a protected setup process.</small></label>}
      {!isForgot&&<label>{isReset?'New password':'Password'}<span className="auth-input-wrap"><LockKeyhole size={16}/><input type={showPassword?'text':'password'} autoComplete={isRegister||isReset?'new-password':'current-password'} value={form.password} onChange={e=>update('password',e.target.value)} placeholder="At least 10 characters" minLength="10" maxLength="72" required/><button type="button" className="password-toggle" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(value=>!value)}>{showPassword?<EyeOff size={16}/>:<Eye size={16}/>}</button></span></label>}
      {(isRegister||isReset)&&<label>Confirm password<span className="auth-input-wrap"><LockKeyhole size={16}/><input type={showPassword?'text':'password'} autoComplete="new-password" value={form.confirmPassword} onChange={e=>update('confirmPassword',e.target.value)} placeholder="Enter your password again" minLength="10" maxLength="72" required/></span></label>}
      {mode==='login'&&<Link className="auth-forgot" to="/forgot-password">Forgot password?</Link>}
      <button type="submit" className="home-primary auth-submit" disabled={submitting}>{submitting?'Please wait…':isRegister?'Create account':isForgot?'Send reset link':isReset?'Save new password':'Log in'} <ArrowRight size={16}/></button>
    </form>}
    <div className="auth-page-switch">{isRegister?<>Already have an account? <Link to="/login">Log in</Link></>:isForgot||isReset?<>Remembered your password? <Link to="/login">Back to log in</Link></>:<>New to BookHub? <Link to="/register">Create an account</Link></>}</div>
    <div className="auth-secure-note"><ShieldCheck size={14}/> Your password is encrypted before it is stored.</div>
  </section></main>
}
