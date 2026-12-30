import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import './styles/base.css'
import './styles/activities.css'
import './styles/pipeline.css'
import './styles/dashboard.css'

const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App initialTheme={theme} />
  </BrowserRouter>,
)
