import { Navigate, Route, Routes } from 'react-router';
import RuntimeQuiz from '@/pages/runtime-quiz';

function App() {
  return (
    <Routes>
      <Route index={true} element={<Navigate to="/q/example" replace={true} />} />
      <Route path="q/:slug" element={<RuntimeQuiz />} />
      <Route path="*" element={<Navigate to="/q/example" replace={true} />} />
    </Routes>
  );
}

export default App;
