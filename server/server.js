import express from 'express';
import { readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const app = express();
const PORT = 3001;

// JSON file paths for persisting study sets and profile data
const studySetsFile = new URL('./studySets.json', import.meta.url);
const profileFile = new URL('./profile.json', import.meta.url);

// Parse incoming JSON request bodies into req.body
app.use(express.json());

// Read study sets from studySets.json
async function readStudySets() {
    const text = await readFile(studySetsFile, 'utf8');
    return JSON.parse(text);
}

// Write study sets to studySets.json
async function saveStudySets(sets) {
    await writeFile(studySetsFile, JSON.stringify(sets, null, 2));
}

// Read player profile from profile.json
async function readProfile() {
    const text = await readFile(profileFile, 'utf8');
    return JSON.parse(text);
}

// Write player profile to profile.json
async function saveProfile(profileData) {
    await writeFile(profileFile, JSON.stringify(profileData, null, 2));
}

// READ: return all study sets
app.get('/api/study-sets', async (req, res) => {
    try {
        res.json(await readStudySets());
    } catch (error) {
        res.status(500).json({ error: 'Could not read study sets' });
    }
});

// CREATE: add one study set
app.post('/api/study-sets', async (req, res) => {
    const title = req.body?.title;
    const category = req.body?.category;
    const questions = req.body?.questions;

    // Validate required fields and return 400 if invalid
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
        const sets = await readStudySets();
        const newSet = {
            id: randomUUID(),
            title: title.trim(),
            category: category.trim(),
            progress: 0,
            questions: questions.map((q, idx) => ({
                id: q.id || `q-${randomUUID()}-${idx}`,
                question: String(q.question || '').trim(),
                answer: String(q.answer || '').trim(),
                choices: Array.isArray(q.choices) ? q.choices : undefined
            }))
        };

        sets.push(newSet);
        await saveStudySets(sets);
        res.status(201).json(newSet);
    } catch (error) {
        res.status(500).json({ error: 'Could not create study set' });
    }
});

// UPDATE: replace an existing study set's fields and progress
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

    try {
        const sets = await readStudySets();
        const studySet = sets.find(item => String(item.id) === req.params.id);
        if (!studySet) {
            return res.status(404).json({ error: 'Study set not found' });
        }

        studySet.title = title.trim();
        studySet.category = category.trim();
        if (typeof req.body?.progress === 'number') {
            studySet.progress = req.body.progress;
        }
        studySet.questions = questions.map((q, idx) => ({
            id: q.id || `q-${randomUUID()}-${idx}`,
            question: String(q.question || '').trim(),
            answer: String(q.answer || '').trim(),
            choices: Array.isArray(q.choices) ? q.choices : undefined
        }));

        await saveStudySets(sets);
        res.json(studySet);
    } catch (error) {
        res.status(500).json({ error: 'Could not update study set' });
    }
});

// DELETE: remove one study set
app.delete('/api/study-sets/:id', async (req, res) => {
    try {
        const sets = await readStudySets();
        const remaining = sets.filter(item => String(item.id) !== req.params.id);
        if (remaining.length === sets.length) {
            return res.status(404).json({ error: 'Study set not found' });
        }

        await saveStudySets(remaining);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ error: 'Could not delete study set' });
    }
});

// READ: return player profile
app.get('/api/profile', async (req, res) => {
    try {
        res.json(await readProfile());
    } catch (error) {
        res.status(500).json({ error: 'Could not read profile' });
    }
});

// UPDATE: update profile fields (coins, username, equipped items, inventory)
app.patch('/api/profile', async (req, res) => {
    // Check coins type and value if included in the request body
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

    if (req.body?.inventory !== undefined && !Array.isArray(req.body.inventory)) {
        return res.status(400).json({ error: 'inventory must be an array' });
    }

    try {
        const profileData = await readProfile();

        if (typeof req.body?.coins === 'number') {
            profileData.coins = req.body.coins;
        }
        if (typeof req.body?.username === 'string') {
            profileData.username = req.body.username.trim();
        }
        if (typeof req.body?.equippedAvatar === 'string') {
            profileData.equippedAvatar = req.body.equippedAvatar;
        }
        if (typeof req.body?.equippedBorder === 'string') {
            profileData.equippedBorder = req.body.equippedBorder;
        }
        if (Array.isArray(req.body?.inventory)) {
            profileData.inventory = req.body.inventory;
        }

        await saveProfile(profileData);
        res.json(profileData);
    } catch (error) {
        res.status(500).json({ error: 'Could not update profile' });
    }
});

// Start Express server
app.listen(PORT, () => {
    console.log(`API running at http://localhost:${PORT}`);
});