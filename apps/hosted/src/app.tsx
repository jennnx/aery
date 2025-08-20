import { Routes, Route, Navigate } from "react-router";

function App() {
  return (
    <Routes>
      <Route index element={<Navigate to="/quiz" replace />} />
      <Route
        path="quiz"
        element={<div className="p-6">Hosted Quiz Shell</div>}
      />
      <Route path="*" element={<Navigate to="/quiz" replace />} />
    </Routes>
  );
}

export default App;
