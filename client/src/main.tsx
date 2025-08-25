import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.css'
import Home from './routes/Home'
import Practice from './routes/Practice'
import Session from './routes/Session'
import Plan from './routes/Plan'

const router = createBrowserRouter([
  { path: '/', element: <Home /> },
  { path: '/practice', element: <Practice /> },
  { path: '/session', element: <Session /> },
  { path: '/plan', element: <Plan /> },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
