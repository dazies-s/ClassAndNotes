import express from 'express';
import { randomUUID } from 'node:crypto';
import { pool } from './db.js';

const app = express();
const PORT = 3001;

app.use(express.json());

// Default free starter cosmetics granted to every user account.
const STARTER_ITEMS = [
    {
        itemId: 'starter-wizard-hat',
        name: 'Wizard Hat',
        category: 'Avatar',
        color: '#7c3aed'
    },
    {
        itemId: 'starter-bronze-frame',
        name: 'Bronze Frame',
        category: 'Border',
        color: '#cd7f32'
    }
];

// Ensures a user has Wizard Hat and Bronze Frame in user_inventory so existing
// and newly created accounts both receive the default free starter items.
// * This was added to the shop because you were able to buy deafult items.
async function ensureStarterInventory(userId) {
    await Promise.all(
        STARTER_ITEMS.map(async starter => {
            const existing = await pool.query(
                'SELECT id FROM user_inventory WHERE user_id = $1 AND item_name = $2',
                [userId, starter.name]
            );

            if (existing.rowCount === 0) {
                await pool.query(
                    'INSERT INTO user_inventory (user_id, item_id, item_name, item_category, item_color) VALUES ($1, $2, $3, $4, $5)',
                    [userId, starter.itemId, starter.name, starter.category, starter.color]
                );
            }
        })
    );
}

// load one user's profile and inventory rows from PostgreSQL
async function getUserProfileById(userId) {
    const userResult = await pool.query(
        'SELECT id, username, streak, last_active_date, coins, equipped_avatar, equipped_border FROM users WHERE id::text = $1',
        [userId]
    );

    if (userResult.rowCount === 0) {
        return null;
    }

    const user = userResult.rows[0];

    // Backfill default starter items if missing before querying inventory rows.
    await ensureStarterInventory(user.id);

    const invResult = await pool.query(
        'SELECT id, item_id, item_name, item_category, item_color FROM user_inventory WHERE user_id = $1 ORDER BY item_name',
        [user.id]
    );

    const inventory = invResult.rows.map(row => ({
        id: row.item_id,
        name: row.item_name,
        category: row.item_category,
        color: row.item_color
    }));

    return {
        id: user.id,
        username: user.username,
        streak: user.streak,
        lastActiveDate: user.last_active_date,
        coins: user.coins,
        equippedAvatar: user.equipped_avatar,
        equippedBorder: user.equipped_border,
        inventory
    };
}

// load all question rows for one study_set_id ordered by position
async function getQuestionsForSet(studySetId) {
    const qResult = await pool.query(
        'SELECT id, question, answer, choice_a, choice_b, choice_c, choice_d FROM questions WHERE study_set_id = $1 ORDER BY position',
        [studySetId]
    );

    return qResult.rows.map(row => {
        const item = {
            id: row.id,
            question: row.question,
            answer: row.answer
        };

        const rawChoices = [row.choice_a, row.choice_b, row.choice_c, row.choice_d];
        const choices = rawChoices.filter(choice => choice !== null && choice !== '');
        if (choices.length > 0) {
            item.choices = choices;
        }

        return item;
    });
}

// insert question rows into the questions table for one study set
async function saveQuestionsForSet(studySetId, questions) {
    await Promise.all(
        questions.map((q, idx) => {
            let questionId = `q-${randomUUID()}-${idx}`;
            if (q.id) {
                questionId = String(q.id);
            }

            let choiceA = null;
            let choiceB = null;
            let choiceC = null;
            let choiceD = null;

            if (Array.isArray(q.choices)) {
                if (q.choices[0] !== undefined) choiceA = String(q.choices[0]);
                if (q.choices[1] !== undefined) choiceB = String(q.choices[1]);
                if (q.choices[2] !== undefined) choiceC = String(q.choices[2]);
                if (q.choices[3] !== undefined) choiceD = String(q.choices[3]);
            }

            let questionText = '';
            if (q.question) {
                questionText = String(q.question).trim();
            }

            let answerText = '';
            if (q.answer) {
                answerText = String(q.answer).trim();
            }

            return pool.query(
                'INSERT INTO questions (id, study_set_id, position, question, answer, choice_a, choice_b, choice_c, choice_d) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
                [
                    questionId,
                    studySetId,
                    idx,
                    questionText,
                    answerText,
                    choiceA,
                    choiceB,
                    choiceC,
                    choiceD
                ]
            );
        })
    );
}

// CREATE ACCOUNT: POST /api/auth/register
app.post('/api/auth/register', async (req, res) => {
    const username = req.body?.username;
    const password = req.body?.password;

    if (typeof username !== 'string' || !username.trim()) {
        return res.status(400).json({ error: 'Username is required' });
    }

    if (typeof password !== 'string' || password.length < 4) {
        return res.status(400).json({ error: 'Password must be at least 4 characters' });
    }

    try {
        const trimmedUsername = username.trim();

        const existing = await pool.query(
            'SELECT id FROM users WHERE username = $1',
            [trimmedUsername]
        );

        if (existing.rowCount > 0) {
            return res.status(400).json({ error: 'That username is already taken' });
        }

        const insertResult = await pool.query(
            'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id',
            [trimmedUsername, password]
        );

        const newUserId = insertResult.rows[0].id;

        // Seed default starter items so Wizard Hat and Bronze Frame are already owned
        await ensureStarterInventory(newUserId);

        const createdProfile = await getUserProfileById(newUserId);
        res.status(201).json(createdProfile);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Could not create account' });
    }
});

// LOG IN: POST /api/auth/login
app.post('/api/auth/login', async (req, res) => {
    const username = req.body?.username;
    const password = req.body?.password;

    if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
        return res.status(400).json({ error: 'Username and password are required' });
    }

    try {
        const result = await pool.query(
            'SELECT id, password_hash FROM users WHERE username = $1',
            [username.trim()]
        );

        if (result.rowCount === 0 || result.rows[0].password_hash !== password) {
            return res.status(400).json({ error: 'Invalid username or password' });
        }

        const userProfile = await getUserProfileById(result.rows[0].id);
        res.json(userProfile);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Could not log in' });
    }
});

// READ PROFILE: GET /api/profile/:userId
app.get('/api/profile/:userId', async (req, res) => {
    try {
        const userProfile = await getUserProfileById(req.params.userId);
        if (!userProfile) {
            return res.status(404).json({ error: 'User profile not found' });
        }
        res.json(userProfile);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Could not read profile' });
    }
});

// UPDATE PROFILE: PATCH /api/profile/:userId
app.patch('/api/profile/:userId', async (req, res) => {
    if (req.body?.coins !== undefined) {
        if (typeof req.body.coins !== 'number' || req.body.coins < 0) {
            return res.status(400).json({ error: 'coins must be a non-negative number' });
        }
    }

    if (req.body?.username !== undefined) {
        if (typeof req.body.username !== 'string' || !req.body.username.trim()) {
            return res.status(400).json({ error: 'username must be a non-empty string' });
        }
    }

    if (req.body?.streak !== undefined) {
        if (typeof req.body.streak !== 'number' || req.body.streak < 0) {
            return res.status(400).json({ error: 'streak must be a non-negative number' });
        }
    }

    if (req.body?.lastActiveDate !== undefined) {
        if (typeof req.body.lastActiveDate !== 'string' && req.body.lastActiveDate !== null) {
            return res.status(400).json({ error: 'lastActiveDate must be a string or null' });
        }
    }

    if (req.body?.inventory !== undefined && !Array.isArray(req.body.inventory)) {
        return res.status(400).json({ error: 'inventory must be an array' });
    }

    try {
        const existingProfile = await getUserProfileById(req.params.userId);
        if (!existingProfile) {
            return res.status(404).json({ error: 'User profile not found' });
        }

        let nextUsername = existingProfile.username;
        if (typeof req.body?.username === 'string') {
            nextUsername = req.body.username.trim();
        }

        let nextStreak = existingProfile.streak;
        if (typeof req.body?.streak === 'number') {
            nextStreak = req.body.streak;
        }

        let nextLastActiveDate = existingProfile.lastActiveDate;
        if (req.body?.lastActiveDate !== undefined) {
            nextLastActiveDate = req.body.lastActiveDate;
        }

        let nextCoins = existingProfile.coins;
        if (typeof req.body?.coins === 'number') {
            nextCoins = req.body.coins;
        }

        let nextAvatar = existingProfile.equippedAvatar;
        if (typeof req.body?.equippedAvatar === 'string') {
            nextAvatar = req.body.equippedAvatar;
        }

        let nextBorder = existingProfile.equippedBorder;
        if (typeof req.body?.equippedBorder === 'string') {
            nextBorder = req.body.equippedBorder;
        }

        await pool.query(
            'UPDATE users SET username = $1, streak = $2, last_active_date = $3, coins = $4, equipped_avatar = $5, equipped_border = $6 WHERE id = $7',
            [
                nextUsername,
                nextStreak,
                nextLastActiveDate,
                nextCoins,
                nextAvatar,
                nextBorder,
                existingProfile.id
            ]
        );

        if (Array.isArray(req.body?.inventory)) {
            const newItems = req.body.inventory.filter(item => {
                const alreadyInDb = existingProfile.inventory.find(
                    owned => owned.name === item.name
                );
                return !alreadyInDb;
            });

            await Promise.all(
                newItems.map(item => {
                    let itemId = `item-${randomUUID()}`;
                    if (item.id !== undefined && item.id !== null) {
                        itemId = String(item.id);
                    }

                    let itemCategory = 'Item';
                    if (item.category) {
                        itemCategory = String(item.category);
                    }

                    let itemColor = null;
                    if (item.color) {
                        itemColor = String(item.color);
                    }

                    return pool.query(
                        'INSERT INTO user_inventory (user_id, item_id, item_name, item_category, item_color) VALUES ($1, $2, $3, $4, $5)',
                        [existingProfile.id, itemId, String(item.name), itemCategory, itemColor]
                    );
                })
            );
        }

        const updatedProfile = await getUserProfileById(existingProfile.id);
        res.json(updatedProfile);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Could not update profile' });
    }
});

// READ STUDY SETS: GET /api/study-sets?userId=...
app.get('/api/study-sets', async (req, res) => {
    const userId = req.query.userId;

    if (typeof userId !== 'string' || !userId.trim()) {
        return res.status(400).json({ error: 'userId query parameter is required' });
    }

    try {
        const setsResult = await pool.query(
            'SELECT id, user_id, title, category, progress FROM study_sets WHERE user_id::text = $1 ORDER BY title',
            [userId.trim()]
        );

        const fullSets = await Promise.all(
            setsResult.rows.map(async row => {
                const questions = await getQuestionsForSet(row.id);
                return {
                    id: row.id,
                    userId: row.user_id,
                    title: row.title,
                    category: row.category,
                    progress: row.progress,
                    questions
                };
            })
        );

        res.json(fullSets);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Could not read study sets' });
    }
});

// CREATE STUDY SET: POST /api/study-sets
app.post('/api/study-sets', async (req, res) => {
    const userId = req.body?.userId;
    const title = req.body?.title;
    const category = req.body?.category;
    const questions = req.body?.questions;

    if (typeof userId !== 'string' || !userId.trim()) {
        return res.status(400).json({ error: 'userId is required' });
    }

    if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'Study set title is required' });
    }

    if (typeof category !== 'string' || !category.trim()) {
        return res.status(400).json({ error: 'Study set category is required' });
    }

    if (!Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ error: 'At least one question is required' });
    }

    try {
        const insertResult = await pool.query(
            'INSERT INTO study_sets (user_id, title, category, progress) VALUES ($1, $2, $3, 0) RETURNING id, user_id, title, category, progress',
            [userId.trim(), title.trim(), category.trim()]
        );

        const createdSet = insertResult.rows[0];
        await saveQuestionsForSet(createdSet.id, questions);
        const savedQuestions = await getQuestionsForSet(createdSet.id);

        res.status(201).json({
            id: createdSet.id,
            userId: createdSet.user_id,
            title: createdSet.title,
            category: createdSet.category,
            progress: createdSet.progress,
            questions: savedQuestions
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Could not create study set' });
    }
});

// UPDATE STUDY SET: PUT /api/study-sets/:id
app.put('/api/study-sets/:id', async (req, res) => {
    const title = req.body?.title;
    const category = req.body?.category;
    const questions = req.body?.questions;

    if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({ error: 'Study set title is required' });
    }

    if (typeof category !== 'string' || !category.trim()) {
        return res.status(400).json({ error: 'Study set category is required' });
    }

    if (!Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ error: 'At least one question is required' });
    }

    if (req.body?.progress !== undefined && typeof req.body.progress !== 'number') {
        return res.status(400).json({ error: 'progress must be a number' });
    }

    let nextProgress = 0;
    if (typeof req.body?.progress === 'number') {
        nextProgress = req.body.progress;
    }

    try {
        const updateResult = await pool.query(
            'UPDATE study_sets SET title = $1, category = $2, progress = $3 WHERE id::text = $4 RETURNING id, user_id, title, category, progress',
            [title.trim(), category.trim(), nextProgress, req.params.id]
        );

        if (updateResult.rowCount === 0) {
            return res.status(404).json({ error: 'Study set not found' });
        }

        const updatedSet = updateResult.rows[0];
        await pool.query('DELETE FROM questions WHERE study_set_id = $1', [updatedSet.id]);
        await saveQuestionsForSet(updatedSet.id, questions);
        const savedQuestions = await getQuestionsForSet(updatedSet.id);

        res.json({
            id: updatedSet.id,
            userId: updatedSet.user_id,
            title: updatedSet.title,
            category: updatedSet.category,
            progress: updatedSet.progress,
            questions: savedQuestions
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Could not update study set' });
    }
});

// DELETE STUDY SET: DELETE /api/study-sets/:id
app.delete('/api/study-sets/:id', async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM study_sets WHERE id::text = $1',
            [req.params.id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Study set not found' });
        }

        res.status(204).send();
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Could not delete study set' });
    }
});

// Check the connection before accepting requests.
try {
    await pool.query('SELECT 1');
    app.listen(PORT, () => {
        console.log(`API running at http://localhost:${PORT}`);
    });
} catch (error) {
    console.error('Database connection failed:', error.message);
    process.exitCode = 1;
    await pool.end();
}