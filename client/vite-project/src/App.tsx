import { useState } from 'react'
import './App.css'
import { HomePage } from './components/HomePage'
import { LoginForm } from './components/LoginForm'
import { RegisterForm } from './components/RegisterForm'

function App() {
  const [view, setView] = useState<'home' | 'register' | 'login'>('home')

  if (view === 'login') {
    return (
      <LoginForm
        onSwitchToRegister={() => setView('register')}
        onLoginSuccess={() => setView('home')}
      />
    )
  }

  if (view === 'register') {
    return <RegisterForm onSwitchToLogin={() => setView('login')} />
  }

  return (
    <HomePage
      onOpenLogin={() => setView('login')}
      onOpenRegister={() => setView('register')}
    />
  )
}

export default App
