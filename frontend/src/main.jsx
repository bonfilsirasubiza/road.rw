import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { I18nextProvider } from 'react-i18next'
import i18n from './i18n'
import App from './App'
import './index.css'
import './styles/motion.css'
import './styles/public-pages.css'
import './styles/auth-premium.css'
import './styles/login-cinematic.css'
import './styles/auth-journey.css'
import './styles/portal-premium.css'
import './styles/portal-cinematic.css'
import { setStoryStorageProvider, createApiStoryProvider } from './services/storyService'
import * as storiesApi from './api/stories'

// Swap the mock story store for the real backend (24h ephemeral stories).
setStoryStorageProvider(createApiStoryProvider(storiesApi))

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <I18nextProvider i18n={i18n}>
      <BrowserRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <App />
      </BrowserRouter>
    </I18nextProvider>
  </React.StrictMode>
)
