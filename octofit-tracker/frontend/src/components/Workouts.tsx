import { getJson } from '../api/client.js';
import { useApiData } from '../api/useApiData.js';
import { CapabilityCard } from './CapabilityCard.js';

type Workout = { _id?: string; title: string; reason: string };
const userEmail = 'mona@example.com';
const loadWorkouts = () => getJson<{ suggestions: Workout[] }>(
  `/api/workouts/suggestions/${encodeURIComponent(userEmail)}`,
);

export default function Workouts() {
  const state = useApiData(loadWorkouts);

  return (
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns.">
      {state.status === 'loading' && <p role="status">Loading workout suggestions...</p>}
      {state.status === 'error' && <p role="alert">Unable to load workout suggestions: {state.message}</p>}
      {state.status === 'success' && (
        state.data.suggestions.length === 0 ? <p>No workout suggestions yet.</p> : (
          <ul>
            {state.data.suggestions.map((workout, index) => (
              <li key={workout._id ?? index}>{workout.title}: {workout.reason}</li>
            ))}
          </ul>
        )
      )}
    </CapabilityCard>
  );
}
