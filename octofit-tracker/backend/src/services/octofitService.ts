import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(_input: unknown) {
  const input = _input as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown };
  if (
    typeof input?.userId !== 'string'
    || typeof input.teamId !== 'string'
    || typeof input.type !== 'string'
    || input.type.trim() === ''
    || typeof input.minutes !== 'number'
    || !Number.isFinite(input.minutes)
    || input.minutes < 1
  ) {
    throw Object.assign(new Error('Valid userId, teamId, type, and minutes are required'), { status: 400 });
  }
  if (!mongoose.isValidObjectId(input.userId) || !mongoose.isValidObjectId(input.teamId)) {
    throw Object.assign(new Error('User and team IDs must be valid MongoDB IDs'), { status: 400 });
  }
  const [user, team] = await Promise.all([
    User.findById(input.userId).select('_id'),
    Team.findById(input.teamId).select('_id'),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('User or team does not exist'), { status: 404 });
  }
  const activity = await Activity.create({
    user: user._id,
    team: team._id,
    type: input.type.trim(),
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(_input: unknown) {
  const input = _input as { name?: unknown; mascot?: unknown; members?: unknown };
  if (typeof input?.name !== 'string' || input.name.trim() === '') {
    throw Object.assign(new Error('Team name is required'), { status: 400 });
  }
  if (typeof input.mascot !== 'string' || input.mascot.trim() === '') {
    throw Object.assign(new Error('Team mascot is required'), { status: 400 });
  }

  let memberIds: mongoose.Types.ObjectId[] = [];
  if (input.members !== undefined) {
    if (!Array.isArray(input.members)) {
      throw Object.assign(new Error('Team members must be an array'), { status: 400 });
    }
    if (input.members.some((member) => typeof member !== 'string' || !mongoose.isValidObjectId(member))) {
      throw Object.assign(new Error('Team member IDs must be valid MongoDB IDs'), { status: 400 });
    }
    memberIds = input.members.map((member) => new mongoose.Types.ObjectId(member));
  }

  const team = await Team.create({
    name: input.name.trim(),
    mascot: input.mascot.trim(),
    members: memberIds,
  });
  return team.toObject();
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const totalByTeam = new Map(totals.map((entry) => [entry._id.toString(), entry.totalPoints]));
  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totalByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(_userEmail: string) {
  const user = await User.findOne({ email: _userEmail }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }
  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean();
  const activityType = recentActivity?.type?.toLowerCase();
  const focusByActivity: Record<string, string> = {
    run: 'endurance',
    cycle: 'endurance',
    walk: 'endurance',
    strength: 'strength',
    mobility: 'mobility',
  };
  const focus = activityType && focusByActivity[activityType]
    ? focusByActivity[activityType]
    : typeof user.fitnessGoal === 'string'
    ? user.fitnessGoal.toLowerCase()
      : 'endurance';
  const suggestion = await Workout.findOne({ focus }).lean();
  if (suggestion) {
    return [{ ...suggestion, reason: recentActivity
      ? `Matched from your recent ${recentActivity.type} activity and ${focus} goal`
      : `Matched to your ${focus} fitness goal`
    }];
  }
  const fallback = await Workout.find().limit(1).lean();
  if (fallback.length === 0) return [];
  return [{ ...fallback[0], reason: `Matched to your ${focus} fitness goal` }];
}

export { User };
