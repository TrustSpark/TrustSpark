import { db } from "./db";
import { profiles, matches, users, type Profile, type InsertProfile, type Match, type InsertMatch } from "@shared/schema";
import { eq, and, or, ne, notInArray, sql } from "drizzle-orm";

export interface IStorage {
  getProfile(userId: string): Promise<Profile | undefined>;
  createProfile(profile: InsertProfile): Promise<Profile>;
  updateProfile(userId: string, updates: Partial<InsertProfile>): Promise<Profile>;
  getFeed(userId: string): Promise<(Profile & { user: { firstName: string | null, lastName: string | null } })[]>;
  createMatch(match: InsertMatch): Promise<Match>;
  getMatch(userId1: string, userId2: string): Promise<Match | undefined>;
  getMatches(userId: string): Promise<(Profile & { user: { firstName: string | null, lastName: string | null } })[]>;
  verifyProfile(userId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getProfile(userId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId));
    return profile;
  }

  async createProfile(profile: InsertProfile): Promise<Profile> {
    const [newProfile] = await db.insert(profiles).values(profile).returning();
    return newProfile;
  }

  async updateProfile(userId: string, updates: Partial<InsertProfile>): Promise<Profile> {
    const [updated] = await db.update(profiles)
      .set(updates)
      .where(eq(profiles.userId, userId))
      .returning();
    return updated;
  }

  async getFeed(userId: string): Promise<(Profile & { user: { firstName: string | null, lastName: string | null } })[]> {
    // Logic: Get profiles not already matched/swiped by current user
    const swiped = await db.select({ targetId: matches.targetId })
      .from(matches)
      .where(eq(matches.requesterId, userId));

    const swipedIds = swiped.map(m => m.targetId);
    swipedIds.push(userId); // Exclude self

    const feed = await db.select({
      profile: profiles,
      user: {
        firstName: users.firstName,
        lastName: users.lastName,
      }
    })
    .from(profiles)
    .innerJoin(users, eq(profiles.userId, users.id))
    .where(notInArray(profiles.userId, swipedIds))
    .limit(20);

    // Simulate match score calculation based on shared values/interests
    const userProfile = await this.getProfile(userId);
    
    return feed.map(item => {
      let score = 70; // Base score
      if (userProfile) {
        const sharedInterests = item.profile.interests.filter(i => userProfile.interests.includes(i));
        const sharedValues = item.profile.values.filter(v => userProfile.values.includes(v));
        score += (sharedInterests.length * 5) + (sharedValues.length * 10);
      }
      return { ...item.profile, user: item.user, matchScore: Math.min(score, 99) };
    });
  }

  async createMatch(match: InsertMatch): Promise<Match> {
    const [newMatch] = await db.insert(matches).values(match).returning();
    return newMatch;
  }

  async getMatch(userId1: string, userId2: string): Promise<Match | undefined> {
    const [match] = await db.select().from(matches)
      .where(and(
        eq(matches.requesterId, userId1),
        eq(matches.targetId, userId2)
      ));
    return match;
  }

  async getMatches(userId: string): Promise<(Profile & { user: { firstName: string | null, lastName: string | null } })[]> {
    // Find mutual likes (accepted matches)
    // Complex query simplification: Find accepted matches where user is either requester or target
    // For MVP, simplified to: find matches where I am requester and status is accepted (assuming immediate match check on swipe)
    // Actually, a match is mutual. 
    
    // Simplification: We will store 'accepted' only when both swipe right.
    // Swipe logic will handle the status update.
    
    const relevantMatches = await db.select()
      .from(matches)
      .where(and(
         or(eq(matches.requesterId, userId), eq(matches.targetId, userId)),
         eq(matches.status, 'accepted')
      ));

    const friendIds = relevantMatches.map(m => m.requesterId === userId ? m.targetId : m.requesterId);

    if (friendIds.length === 0) return [];

    const friends = await db.select({
      profile: profiles,
      user: {
        firstName: users.firstName,
        lastName: users.lastName,
      }
    })
    .from(profiles)
    .innerJoin(users, eq(profiles.userId, users.id))
    .where(sql`${profiles.userId} IN (${friendIds})`);

    return friends.map(item => ({ ...item.profile, user: item.user }));
  }

  async verifyProfile(userId: string): Promise<void> {
    await db.update(profiles).set({ isVerified: true }).where(eq(profiles.userId, userId));
  }
}

export const storage = new DatabaseStorage();
