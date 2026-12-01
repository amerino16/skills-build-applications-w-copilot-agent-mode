import { isObjectIdOrHexString } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (
    typeof input !== 'object' || input === null ||
    !('userId' in input) || !('teamId' in input) ||
    !('type' in input) || !('minutes' in input)
  ) {
    throw Object.assign(new Error('userId, teamId, type, and minutes are required'), { status: 400 });
  }
  const { userId, teamId, type, minutes } = input;
  if (
    typeof userId !== 'string' || !isObjectIdOrHexString(userId) ||
    typeof teamId !== 'string' || !isObjectIdOrHexString(teamId) ||
    typeof type !== 'string' || !type.trim() ||
    typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0
  ) {
    throw Object.assign(new Error('Provide valid user and team IDs, an activity type, and positive minutes'), { status: 400 });
  }
  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('User or team not found'), { status: 404 });
  }
  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (
    typeof input !== 'object' || input === null ||
    !('name' in input) || !('mascot' in input) ||
    typeof input.name !== 'string' || !input.name.trim() ||
    typeof input.mascot !== 'string' || !input.mascot.trim()
  ) {
    throw Object.assign(new Error('A team name and mascot are required'), { status: 400 });
  }
  const members = 'members' in input ? input.members : [];
  if (
    !Array.isArray(members) ||
    !members.every((member: unknown) => typeof member === 'string' && isObjectIdOrHexString(member))
  ) {
    throw Object.assign(new Error('Members must be an array of valid user IDs'), { status: 400 });
  }
  return Team.create({ name: input.name, mascot: input.mascot, members });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ teamName: string; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    { $lookup: { from: Team.collection.name, localField: '_id', foreignField: '_id', as: 'team' } },
    { $unwind: '$team' },
    { $sort: { totalPoints: -1 } },
    { $project: { _id: 0, teamName: '$team.name', totalPoints: 1 } },
  ]);
  return totals.map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }
  const workouts = await Workout.find({ focus: user.fitnessGoal }).lean();
  return workouts.map((workout) => ({
    ...workout,
    reason: `Matches your ${user.fitnessGoal} fitness goal.`,
  }));
}

export { User };
