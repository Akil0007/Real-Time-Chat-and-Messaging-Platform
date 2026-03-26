import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Auth from './components/Auth';
import ChatLayout from './components/ChatLayout';

function App() {
  const { currentUser } = useAuth();

  return (
    <Routes>
      <Route 
        path="/login" 
        element={!currentUser ? <Auth /> : <Navigate to="/" />} 
      />
      <Route 
        path="/" 
        element={currentUser ? <ChatLayout /> : <Navigate to="/login" />} 
      />
    </Routes>
  );
}

export default App;
