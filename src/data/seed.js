// Demo data for the Community Leader dashboard.
//
// Two kinds of data:
// 1. Leader-only moderation data (members, proof submissions, reports) kept in
//    localStorage. With the backend these come from the leader APIs (L1–L8
//    in the README).
// 2. Public community content (details, rules, posts, challenges, events) is
//    NOT stored here. Leaders send changes to the Community API; an admin
//    approves them; only then does the website show them.

const now = Date.now();
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const ago = (ms) => new Date(now - ms).toISOString();

// Leaders and the communities they run. Leader access is given when an admin
// approves a leader application (admin panel → Experts & Coaches).
export const LEADERS = [
  { id: "l1", name: "Rohit Varma", phone: "9848011223", title: "Protein Leader", avatar: "avatar-rohit", communityIds: ["build-muscle"] },
  { id: "l2", name: "Priya Sharma", phone: "9440056789", title: "Nutrition Coach", avatar: "avatar-priya", communityIds: ["weight-management", "family-nutrition"] },
  { id: "l3", name: "Sita Reddy", phone: "9900122334", title: "Women's Wellness Lead", avatar: "avatar-meera", communityIds: ["women-protein"] },
  { id: "l4", name: "Manoj Kumar", phone: "9876543210", title: "City Champion", avatar: "avatar-vikram", communityIds: ["vizag-protein"] },
];

export const CATEGORIES = ["Goal Based", "Life Stage", "Diet Type", "Local"];
export const GOALS = ["Build Muscle", "Lose Fat", "Family Nutrition", "Improve Health", "Eat More Protein", "Stay Active"];
export const POST_CATEGORIES = ["Tips", "Progress", "Questions", "Recipes", "Workouts", "Poll"];
export const EVENT_TYPES = ["Webinar", "Workshop", "Meetup", "Live Q&A", "Cook-along"];

const defaultRules = (topic) => [
  `Keep discussions relevant to ${topic}, protein, diet and nutrition.`,
  "Be respectful and supportive to all community members.",
  "Share only genuine experiences and verified nutrition information.",
  "No spam, self-promotions, or irrelevant links.",
  "Follow EatProtein community guidelines at all times.",
];

// What the website shows today for each community (before any leader change).
export const BASE_COMMUNITIES = {
  "build-muscle": {
    id: "build-muscle",
    title: "Build Muscle Community",
    shortTitle: "Build Muscle",
    category: "Goal Based",
    goal: "Build Muscle",
    description: "A supportive community for muscle gain, strength, and high-protein healthy living.",
    about: "A space for anyone who wants to build lean muscle in a healthy and sustainable way with the right protein, strength workouts, and daily habit accountability.",
    benefits: ["High-Protein Diets", "Workout & Fitness Tips", "Muscle Gain Meal Plans", "Expert Guidance", "Community Support"],
    welcomeMessage: "Welcome! Tell us your goal and your daily protein target in your first post.",
    rules: defaultRules("muscle building"),
    membersCount: 4280,
  },
  "weight-management": {
    id: "weight-management",
    title: "Weight Management Community",
    shortTitle: "Weight Management",
    category: "Goal Based",
    goal: "Lose Fat",
    description: "A community for healthy weight management, fat loss, balanced meals, and sustainable habits.",
    about: "A supportive space to build healthier habits, increase satiety with protein-rich meals, stay active, and manage weight sustainably.",
    benefits: ["Healthy Weight Habits", "Balanced Meal Planning", "Daily Activity Tips", "Progress Tracking", "Community Motivation"],
    welcomeMessage: "Welcome! Share your starting point. Small steps every day add up.",
    rules: defaultRules("healthy weight management"),
    membersCount: 3960,
  },
  "family-nutrition": {
    id: "family-nutrition",
    title: "Family Nutrition Community",
    shortTitle: "Family Nutrition",
    category: "Life Stage",
    goal: "Family Nutrition",
    description: "Better protein, balanced meals and healthy habits for the whole family.",
    about: "A community for families to share balanced meal ideas, discover everyday protein foods, and build healthy habits together.",
    benefits: ["Family Meal Ideas", "Protein for All Ages", "Healthy Food Habits", "Simple Recipes", "Family Challenges"],
    welcomeMessage: "Welcome! Share one family meal your kids love.",
    rules: defaultRules("family nutrition"),
    membersCount: 2760,
  },
  "women-protein": {
    id: "women-protein",
    title: "Women's Protein Community",
    shortTitle: "Women's Protein",
    category: "Life Stage",
    goal: "Improve Health",
    description: "Nutrition for women's health, fitness, balanced diets and everyday wellness.",
    about: "A supportive space for women to share healthy habits, strength training journeys, energy optimization, and everyday nutrition ideas.",
    benefits: ["Nutrition & Wellness", "Healthy Protein Choices", "Fitness & Activity", "Healthy Meal Ideas", "Supportive Community"],
    welcomeMessage: "Welcome! This is a safe, supportive space. Introduce yourself when you're ready.",
    rules: defaultRules("women's health"),
    membersCount: 3120,
  },
  "vizag-protein": {
    id: "vizag-protein",
    title: "Vizag Protein Community",
    shortTitle: "Vizag Protein",
    category: "Local",
    goal: "Stay Active",
    description: "Local community for Visakhapatnam meetups, events, protein habits and challenges.",
    about: "Connect with people across Visakhapatnam who share fitness, nutrition, protein, and healthy lifestyle goals.",
    benefits: ["Beach Road Morning Walk Meetups", "Fitness Connections", "Local EatProtein Partner Discovery", "City Challenges", "Community Support"],
    welcomeMessage: "Welcome to Vizag Protein! Join our Sunday 6 AM beach walk.",
    rules: defaultRules("fitness and nutrition in Vizag"),
    membersCount: 2540,
  },
};

// Live challenges and events the website already shows (read-only here).
export const BASE_CHALLENGES = {
  "build-muscle": [
    { id: "21-day-protein-challenge", title: "21-Day Protein Challenge", subtitle: "Build a consistent protein habit for a stronger, fitter and healthier you.", durationDays: 21, participantsCount: 12480, rewardCoins: 50, official: true },
    { id: "strength-basics-challenge", title: "Strength Basics (7 Days)", subtitle: "Pair 90g+ daily protein intake with 3 progressive resistance workouts.", durationDays: 7, participantsCount: 3840, rewardCoins: 40, official: true },
  ],
};

const FIRST = ["Aarav", "Ananya", "Vihaan", "Diya", "Arjun", "Isha", "Kabir", "Meera", "Rahul", "Sneha", "Karthik", "Pooja", "Nikhil", "Divya", "Sai", "Lakshmi", "Ravi", "Neha", "Varun", "Kavya", "Aditya", "Swathi", "Harsha", "Bhavana", "Teja", "Anusha"];
const LAST = ["Reddy", "Sharma", "Iyer", "Nair", "Patel", "Rao", "Kumar", "Varma", "Menon", "Gupta", "Naidu", "Joshi"];
const CITIES = ["Visakhapatnam", "Hyderabad", "Chennai", "Bengaluru", "Pune", "Kochi", "Vijayawada", "Mumbai"];

function makeMembers(communityId, leader, seedNo) {
  const list = [
    { id: `${communityId}-m0`, name: leader.name, role: "leader", city: "Visakhapatnam", joinedAt: ago(300 * DAY), lastActiveAt: ago(20 * MIN), streak: 42, posts: 186, proteinGoalHit: 92, status: "active" },
  ];
  for (let i = 1; i <= 24; i++) {
    const n = (i * 7 + seedNo * 3) % FIRST.length;
    const l = (i * 5 + seedNo) % LAST.length;
    list.push({
      id: `${communityId}-m${i}`,
      name: `${FIRST[n]} ${LAST[l]}`,
      role: i <= 2 ? "moderator" : "member",
      city: CITIES[(i + seedNo) % CITIES.length],
      joinedAt: ago(((i * 13) % 200) * DAY + i * HOUR),
      lastActiveAt: ago(((i * 17) % 96) * HOUR),
      streak: (i * 11) % 30,
      posts: (i * 19) % 60,
      proteinGoalHit: 40 + ((i * 23) % 58),
      status: i === 9 ? "muted" : "active",
    });
  }
  return list;
}

function makeSubmissions(communityId, members) {
  const notes = ["Paneer bhurji with sprouts, 28 g protein.", "Day 5 workout done: push day + 110 g protein.", "Egg curry and curd rice for the family.", "Rajma quinoa bowl.", "Morning walk 5 km, protein shake after."];
  return members.slice(3, 9).map((m, i) => ({
    id: `${communityId}-s${i}`,
    memberId: m.id,
    memberName: m.name,
    challenge: i % 2 ? "Strength Basics (7 Days)" : "21-Day Protein Challenge",
    dayNo: 3 + i * 2,
    note: notes[i % notes.length],
    fileType: i === 2 ? "video" : "photo",
    status: i < 4 ? "pending" : i === 4 ? "approved" : "rejected",
    reason: i === 5 ? "Photo does not show a meal." : "",
    createdAt: ago((i + 1) * 2 * HOUR),
  }));
}

function makeReports(communityId, members) {
  return [
    { id: `${communityId}-r1`, memberId: members[11].id, memberName: members[11].name, excerpt: "DM me for a miracle fat burner, lose 10 kg in 10 days!!!", reason: "Spam or misleading health claims", count: 6, status: "open", createdAt: ago(3 * HOUR) },
    { id: `${communityId}-r2`, memberId: members[14].id, memberName: members[14].name, excerpt: "This advice is useless, nobody cares.", reason: "Harassment", count: 2, status: "open", createdAt: ago(9 * HOUR) },
    { id: `${communityId}-r3`, memberId: members[7].id, memberName: members[7].name, excerpt: "Buy my whey at wholesale price, WhatsApp now", reason: "Spam", count: 11, status: "hidden", createdAt: ago(3 * DAY) },
  ];
}

const growth = (base) => ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((month, i) => ({ month, members: Math.round(base * (0.62 + i * 0.076)), posts: Math.round(base * 0.05 * (0.7 + i * 0.09)) }));

export function buildSeed() {
  const communities = {};
  LEADERS.forEach((leader, li) => {
    leader.communityIds.forEach((cid, ci) => {
      const members = makeMembers(cid, leader, li * 3 + ci);
      communities[cid] = {
        members,
        submissions: makeSubmissions(cid, members),
        reports: makeReports(cid, members),
        growth: growth(BASE_COMMUNITIES[cid].membersCount),
        activity: [
          { id: `${cid}-a1`, text: `${members[5].name} joined the community`, at: ago(25 * MIN) },
          { id: `${cid}-a2`, text: `${members[3].name} sent a Day 5 proof`, at: ago(2 * HOUR) },
          { id: `${cid}-a3`, text: `${members[11].name}'s post was reported 6 times`, at: ago(3 * HOUR) },
          { id: `${cid}-a4`, text: `${members[8].name} hit a 21-day streak`, at: ago(1 * DAY) },
        ],
      };
    });
  });
  return { communities, settings: { emailDigest: true, pushReports: true, pushApprovals: true, weeklySummary: false } };
}
