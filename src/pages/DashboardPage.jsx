import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { authRequest } from '../auth/authRequest'
import './AuthPage.css'

const dashboardCopy = {
  buyer: ['Buyer dashboard', 'Browse your orders, saved books, and reading list.'],
  seller: ['Seller dashboard', 'Manage your listings and keep your books moving.'],
  admin: ['Admin dashboard', 'BookHub administration tools are ready.'],
}

export default function DashboardPage({ role, onLogout }) {
  const { user } = useAuth()
  const [serverMessage,setServerMessage]=useState('Loading your protected dashboard…')
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    let active=true
    authRequest(`/api/dashboards/${role}`).then(()=>{
      if(active){setServerMessage('Your session and dashboard permissions have been verified.');setFailed(false)}
    }).catch(error=>{
      if(active){setServerMessage(error.message);setFailed(true)}
    })
    return()=>{active=false}
  },[role])
  const [title,description]=dashboardCopy[role]
  return <main className="protected-dashboard"><div className="protected-dashboard-head"><div><span className="eyebrow">BOOKHUB ACCOUNT · {role.toUpperCase()}</span><h1>{title}</h1><p>Welcome, {user.fullName}.</p></div><button className="dashboard-logout" onClick={onLogout}>Log out</button></div><section className="protected-dashboard-card"><p>{description}</p><div className={failed?'access-denied':''}>{serverMessage}</div></section></main>
}
