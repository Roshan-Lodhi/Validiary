import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
// 1. Router ko import kiya
import { BrowserRouter } from 'react-router-dom' 

const rootElement = document.getElementById('root');
if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    // 2. App ko BrowserRouter ke andar wrap kar diya
    <BrowserRouter>
      <App />
    </BrowserRouter>
  );
}