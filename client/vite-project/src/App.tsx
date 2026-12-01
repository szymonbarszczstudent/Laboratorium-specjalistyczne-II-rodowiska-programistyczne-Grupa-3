import { useState } from 'react'
import './App.css'
import { LoginForm } from './components/LoginForm'
import { RegisterForm } from './components/RegisterForm'

function App() {
  const [view, setView] = useState<'register' | 'login'>('register')

  if (view === 'login') {
    return <LoginForm onSwitchToRegister={() => setView('register')} />
  }

  return <RegisterForm onSwitchToLogin={() => setView('login')} />
}

export default App
