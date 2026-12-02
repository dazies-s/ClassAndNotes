# StudyQuest

## 1. Project Title

StudyQuest

## 2. Project Description

Studying for exams or mastering complex subjects can often feel tedious, repetitive, and unengaging, leading to burnout and low retention. **StudyQuest** is a gamified web application designed to solve this problem by transforming traditional study sessions into interactive learning games. Students can use the application to practice study sets, test their knowledge, and stay motivated through gamification elements. Users would want to use StudyQuest because it turns the chore of studying into an engaging, rewarding experience.

With this application, users can create and manage study sets, play study-based mini-games (including a multiple-choice quiz arena and a matching card game), earn virtual currency based on their performance, track daily login streaks, and spend earned coins in a shop to purchase custom cosmetics to personalize their user profile. Additionally, the platform persists user accounts, study sets, questions, inventory, and mastery progress in PostgreSQL via a Node.js/Express REST API.

## 3. Target Users

- **Students (High School and College):** Individuals looking for a more interactive and entertaining alternative to traditional flashcards or notes to prepare for tests.

## 4. Core Features

- **Account Authentication & Welcome Screen:** Users can log in or create an account on the welcome screen, with starter cosmetics (`Wizard Hat` and `Bronze Frame`) available to profiles.
- **Study Game Mode & Matching Card Game:** Users can select a study set to play a multiple-choice question game (with randomized choices built from study set answers) or a matching card game pairing questions with answers.
- **Economy & Reward System:** Users earn virtual currency based on correct answers and game completion metrics.
- **Cosmetic Shop & Inventory Customization:** Users can spend earned virtual currency in the shop to buy avatars and profile borders, view owned items in their inventory, and equip them on their profile.
- **Progress Dashboard, Daily Streaks & Analytics:** Users can view their daily login streak, coin balance, and mastery progress across study sets.
- **Study Set Management:** Users can create, view, edit, or delete their own custom study sets and questions.

## 5. Project Scope & Feasibility

This project is scoped to be realistically completed within an 8-week timeframe by focusing on core functionality while keeping advanced features optional.

- **Essential Functionality:** Core study mini-game mechanics, matching card game, point/coin tracking, daily login streaks, profile/shop/inventory views, and PostgreSQL persistence through Express.
- **Optional / Stretch Features:** Advanced multiplayer mini-games or an extensive animated shop inventory.
- **Anticipated Challenges:** Managing frontend state across multiple views (gameplay, matching cards, shop, inventory, and profile dashboard), wiring React `fetch()` calls to Express endpoints, and mapping relational tables cleanly in PostgreSQL.

## 6. My Initial UI Sketch

### 1. Dashboard / Home Page

- **Purpose:** Serves as the central hub where users land upon logging in, providing quick access to games, study sets, and a summary of their current status.
- **Layout Structure:**
  - **Top Navigation Bar:** Logo ("StudyQuest"), Currency Balance tracker, and Navigation Links (*Dashboard, Study/Edit Sets, Shop, Inventory, Profile, Log Out*).
  - **Hero / Welcome Banner:** "Welcome back, [Username]!" with quick study actions.
  - **Quick Stats Widget:** Daily streak counter, total currency earned, and study set mastery progress.
  - **Quick Actions / Shortcuts Grid:** Cards allowing the user to "Play a Game", "View Study Sets", or "Visit Shop".

### 2. Game Page & Matching Card Game

- **Purpose:** Interactive spaces where users test their knowledge using study sets, earn coins, and build mastery progress.
- **Layout Structure:**
  - **Header Bar:** Active Study Set Title, question or move counter, and mastery progress percentage.
  - **Game Arena (Center):** Multiple-choice question options in `GameView` or shuffled question/answer cards in `MatchGameView`.
  - **Feedback / Action Footer:** Answer feedback, coin/progress rewards, and controls to advance, play again, or return to study sets.

### 3. Profile Page & Inventory (Including Progressions)

- **Purpose:** Showcases the user's customized avatar, profile border, inventory items, daily streak, and study set progress.
- **Layout Structure:**
  - **Profile Header Section:** Equipped Avatar and equipped Border, username, and coin balance.
  - **Study Progress Analytics Section:** Mastery percentages across study sets and shortcuts to **Open Inventory** or **Go to Shop**.

### 4. Shop Page

- **Purpose:** A marketplace where students can spend the virtual currency they earned from studying to buy new cosmetics.
- **Layout Structure:**
  - **Shop Header:** User's current coin balance.
  - **Item Grid (Catalog):** Cards displaying item names, prices in coins, and **Buy Item** / owned-equipped actions.

### 5. Edit Study Set Page

- **Purpose:** Allows users to modify an existing study set by updating its title, category, or individual questions and answers.
- **Layout Structure:**
  - **Header:** "Edit Study Set" with a save action.
  - **Metadata Form:** Input fields for updating the Study Set Title and Category.
  - **Question List Editor:** Dynamic rows for editing questions and answers, adding questions, or removing questions.

### 6. Create a Study Set Page

- **Purpose:** A form-based page where users can build a brand new study set from scratch.
- **Layout Structure:**
  - **Header:** "Create New Study Set" with a create/publish action.
  - **Metadata Form:** Input fields for *Title* and *Category*.
  - **Dynamic Question Builder:** Form blocks to enter each *Question* and *Answer* and add additional questions.

### 7. View All Study Sets Page (Including Progressions)

- **Purpose:** Displays all saved study sets for the signed-in user along with category, mastery progress, and action buttons.
- **Layout Structure:**
  - **Header:** "My Study Sets" with a **+ Create New Set** button.
  - **Study Set Cards Grid:** Cards showing set title, category, and progress percentage, with buttons for **Study**, **Match Cards**, **Edit**, and **Delete**.

## 7. Data & Architecture Requirements

- **Users (`users`):** Stores account credentials (`username`, `password_hash`), progression (`streak`, `last_active_date`, `coins`), equipped cosmetics (`equipped_avatar`, `equipped_border`), and `created_at`.
- **Study Sets (`study_sets`):** Stores each user's sets (`id`, `user_id`, `title`, `category`, `progress`).
- **Questions (`questions`):** Stores each set's ordered questions, answers, and optional choices (`id`, `study_set_id`, `position`, `question`, `answer`, `choice_a`, `choice_b`, `choice_c`, `choice_d`).
- **User Inventory (`user_inventory`):** Stores unlocked cosmetic items per user (`id`, `user_id`, `item_id`, `item_name`, `item_category`, `item_color`).

---

## Live Prototype URL

[https://dazies-s.github.io/ClassAndNotes/](https://dazies-s.github.io/ClassAndNotes/)

## Setup & Run Instructions

1. **Set up PostgreSQL:** Create the `studyquest` database and tables (`users`, `study_sets`, `questions`, and `user_inventory`) in PostgreSQL / pgAdmin.
2. **Configure & start the Express backend (`server/`):**
   - Create a `.env` file inside `server/` with your database connection environment variables.
   - Install dependencies and start the API server:
     ```bash
     cd server
     npm install
     npm start
     ```
3. **Install & run the React frontend (`StudyQuest/`):**
   - In a separate terminal, install dependencies and start the dev server:
     ```bash
     cd StudyQuest
     npm install
     npm run dev
     ```

## API and Database Overview

- **Database Tables (PostgreSQL):**
  - `users`: Stores accounts (`id`, `username`, `password_hash`, `streak`, `last_active_date`, `coins`, `equipped_avatar`, `equipped_border`, `created_at`).
  - `study_sets`: Stores user-owned study sets (`id`, `user_id`, `title`, `category`, `progress`).
  - `questions`: Stores questions, answers, and optional choices linked to `study_set_id` with `position` ordering.
  - `user_inventory`: Stores owned cosmetic items linked to `user_id` (`item_id`, `item_name`, `item_category`, `item_color`).
- **Main API Endpoints (Express on `http://localhost:3001`):**
  - `POST /api/auth/register` & `POST /api/auth/login`: Registers a new user or authenticates an existing user and returns their profile and inventory.
  - `GET /api/profile/:userId` & `PATCH /api/profile/:userId`: Reads or updates a user's coins, streak, last active date, equipped avatar/border, and inventory items.
  - `GET /api/study-sets` & `POST /api/study-sets`: Lists all study sets (with questions) for a `userId` or creates a new study set and its questions.
  - `PUT /api/study-sets/:id` & `DELETE /api/study-sets/:id`: Updates a study set's title, category, progress, or questions, or deletes a study set.

---

### Interactive Views
1. **Welcome (`welcome`)**: Login and account creation view backed by `/api/auth/login` and `/api/auth/register`.
2. **Dashboard (`dashboard`)**: Home view displaying user streak, coin balance, and quick actions.
3. **Study Sets (`studySets`)**: Lists study sets with category, progress, and buttons to study, play the matching card game, edit, or delete.
4. **Create / Edit Set (`createSet` / `editSet`)**: Form view for creating new study sets or updating existing ones.
5. **Study Game (`game`) & Matching Card Game (`matchGame`)**: Interactive study modes that award coins and update study set mastery progress.
6. **Shop (`shop`) & Inventory (`inventory`)**: Purchase cosmetic items with coins and equip avatars or borders.
7. **Profile (`profile`)**: Displays equipped cosmetics, coins, and study set progress.

## My Theme & Palette

Custom CSS color variables are defined in `src/index.css`:

- **Background Dark Blue:** `#0f0f1a` (`var(--bg-darkblue)`)
- **Card Container:** `#1e1e2e` (`var(--bg-card)`)
- **Navigation Bar:** `#161622` (`var(--bg-nav)`)
- **Purple (Primary Accent):** `#646cff` (`var(--color-purple)`)
- **Gold (Coins/Rewards):** `#eab308` (`var(--color-gold)`)
- **Green (Success/Actions):** `#22c55e` (`var(--color-green)`)
- **Orange (Streak/Highlight):** `#ff9900` (`var(--color-orange)`)
- **Blue (Secondary Buttons):** `#3b82f6` (`var(--color-blue)`)
- **Red (Delete Actions):** `#ef4444` (`var(--color-red)`)
- **Grey (Subtext/Borders):** `#94a3b8` (`var(--color-grey)`)