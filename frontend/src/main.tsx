import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { applyTheme, readTheme } from './theme'
import './styles/theme.css'
import './styles/base.css'
import './styles/activities.css'
import './styles/pipeline.css'
import './styles/dashboard.css'

const theme = readTheme()
applyTheme(theme)

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <App initialTheme={theme} />
  </BrowserRouter>,
)
