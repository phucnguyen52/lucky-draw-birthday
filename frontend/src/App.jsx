import './App.css';
import './styles/game.css';
import './styles/admin.css';
import { Toaster } from 'react-hot-toast';
import { LanguageProvider } from './services/LanguageContext.jsx';
import { DrawProvider } from './services/DrawContext.jsx';
import { ConfirmProvider } from './components/Shared/ConfirmDialog.jsx';
import AppRouter from './router/routing.jsx';

export default function App() {
  return (
    <LanguageProvider>
      <DrawProvider>
        <ConfirmProvider>
          <AppRouter />
        </ConfirmProvider>
        <Toaster position="top-center" gutter={10} toastOptions={{
          duration: 3500,
          style: { background: '#2a0d14', color: '#fff3d6', border: '1px solid #e9b94966', fontSize: '15px', maxWidth: '520px' },
          success: { iconTheme: { primary: '#4ade80', secondary: '#2a0d14' } },
          error: { duration: 6000, iconTheme: { primary: '#f87171', secondary: '#2a0d14' } },
        }} />
      </DrawProvider>
    </LanguageProvider>
  );
}
