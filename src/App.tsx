import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { WorkoutHome } from './pages/WorkoutHome';
import { ActiveWorkoutPage } from './pages/ActiveWorkout';
import { SummaryPage } from './pages/Summary';
import { RoutineEditorPage } from './pages/RoutineEditor';
import { HistoryPage } from './pages/History';
import { WorkoutDetailPage } from './pages/WorkoutDetail';
import { ExercisesPage } from './pages/Exercises';
import { ExerciseDetailPage } from './pages/ExerciseDetail';
import { ProgressPage } from './pages/Progress';
import { ProfilePage } from './pages/Profile';
import { PlanBuilderPage } from './pages/PlanBuilder';
import { MovementPage } from './pages/Movement';

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<WorkoutHome />} />
          <Route path="workout" element={<ActiveWorkoutPage />} />
          <Route path="summary/:id" element={<SummaryPage />} />
          <Route path="routine/:id" element={<RoutineEditorPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="history/:id" element={<WorkoutDetailPage />} />
          <Route path="exercises" element={<ExercisesPage />} />
          <Route path="exercises/:id" element={<ExerciseDetailPage />} />
          <Route path="progress" element={<ProgressPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="plan" element={<PlanBuilderPage />} />
          <Route path="movement/:id" element={<MovementPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
