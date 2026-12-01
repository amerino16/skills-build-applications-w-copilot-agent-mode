import { getJson } from '../api/client.js';
import { useApiData } from '../api/useApiData.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { _id?: string; name: string; members: string[] };
const loadTeams = () => getJson<{ teams: Team[] }>('/api/teams');

export default function Teams() {
  const state = useApiData(loadTeams);

  return (
    <CapabilityCard title="Teams" description="Manage teams and members.">
      {state.status === 'loading' && <p role="status">Loading teams...</p>}
      {state.status === 'error' && <p role="alert">Unable to load teams: {state.message}</p>}
      {state.status === 'success' && (
        state.data.teams.length === 0 ? <p>No teams yet.</p> : (
          <ul>
            {state.data.teams.map((team, index) => (
              <li key={team._id ?? index}>{team.name}: {team.members.length} members</li>
            ))}
          </ul>
        )
      )}
    </CapabilityCard>
  );
}
