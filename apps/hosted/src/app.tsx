import { Navigate, Route, Routes } from 'react-router';
import RuntimeQuiz from '@/pages/runtime-quiz';

function App() {
  return (
    <Routes>
      <Route index element={<Navigate to="/q/example" replace />} />
      <Route path="q/:slug" element={<RuntimeQuiz />} />
      <Route path="*" element={<Navigate to="/q/example" replace />} />
    </Routes>
  );
}

export default App;
