const { pool } = require("../db");
const config = require("../config");
const { getJson, setJson } = require("./redisClient");

const CACHE_KEYS = {
    topics: "questions:topics",
    topicQuestions: (topic) => `questions:topic:${encodeURIComponent(topic)}`
};

async function updateUserQuestionState(userId, questionId, status = null) {
    const now = new Date();
    await pool.query(`
        INSERT INTO user_question_state (user_id, question_id, times_seen, last_seen_at, last_status, created_at, updated_at)
        VALUES ($1, $2, 1, $3, $4, $3, $3)
        ON CONFLICT (user_id, question_id) DO UPDATE SET
            times_seen = user_question_state.times_seen + 1,
            last_seen_at = $3,
            last_status = COALESCE($4, user_question_state.last_status),
            updated_at = $3
    `, [userId, questionId, now, status]);
}

function calculateWeight(times_seen, last_seen_at, last_status) {
    if (times_seen === 0) {
        return 100; // High weight for never seen questions
    }

    const baseWeight = 1 / (times_seen + 1);
    const daysSinceLastSeen = last_seen_at ? (Date.now() - new Date(last_seen_at).getTime()) / (1000 * 60 * 60 * 24) : 0;
    const timeFactor = daysSinceLastSeen * 0.1; // Bonus for time elapsed
    const statusPenalty = last_status === 'done' ? 0.5 : 1; // Penalty for completed questions

    return baseWeight * (1 + timeFactor) * statusPenalty;
}

function weightedRandomSelection(items) {
    const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
    if (totalWeight === 0) return items[0]; // Fallback

    let random = Math.random() * totalWeight;
    for (const item of items) {
        random -= item.weight;
        if (random <= 0) return item;
    }
    return items[0]; // Fallback
}

async function getWeightedRandomQuestion(userId) {
    const { rows } = await pool.query(`
        SELECT q.id, q.title, q.topic, q.source_url, q.difficulty, q.source,
               COALESCE(uqs.times_seen, 0) as times_seen,
               uqs.last_seen_at,
               uqs.last_status
        FROM questions q
        LEFT JOIN user_question_state uqs ON q.id = uqs.question_id AND uqs.user_id = $1
    `, [userId]);

    if (rows.length === 0) return null;

    const questionsWithWeights = rows.map(row => ({
        ...row,
        weight: calculateWeight(row.times_seen, row.last_seen_at, row.last_status)
    }));

    return weightedRandomSelection(questionsWithWeights);
}

module.exports.getCurrentQues = async (userId) => {
    let { rows } = await pool.query(
        `SELECT q.id, q.title, q.topic, q.source_url, q.difficulty, q.source 
         FROM questions q 
         JOIN current_question cq ON q.id = cq.question_id 
         WHERE cq.user_id = $1`,
        [userId]
    );

    if (rows.length > 0) {
        // Update the state for the current question (increment times_seen, update last_seen_at)
        await updateUserQuestionState(userId, rows[0].id);
        return rows[0];
    }

    // No current question, generate a weighted random one
    const randomQues = await getWeightedRandomQuestion(userId);
    if (!randomQues) {
        return null; // No questions available in DB
    }

    // Insert into current_question
    await pool.query(
        'INSERT INTO current_question (user_id, question_id, assigned_at) VALUES ($1, $2, NOW())',
        [userId, randomQues.id]
    );

    // Update state for the new question
    await updateUserQuestionState(userId, randomQues.id);

    return {
        id: randomQues.id,
        title: randomQues.title,
        topic: randomQues.topic,
        source_url: randomQues.source_url,
        difficulty: randomQues.difficulty,
        source: randomQues.source
    };
};

module.exports.updateQuestionStatus = async (userId, questionId, status) => {
    await updateUserQuestionState(userId, questionId, status);
    // Remove the current_question row for this user if it references the updated question
    await pool.query(
        'DELETE FROM current_question WHERE user_id = $1 AND question_id = $2',
        [userId, questionId]
    );
    console.log(`[quesService] removed current_question for user ${userId} question ${questionId}`);

    // Immediately assign a new weighted-random question (excluding the one just updated)
    const newQ = await selectWeightedRandomExcluding(userId, questionId);
    if (newQ && newQ.id) {
        await pool.query(
            'INSERT INTO current_question (user_id, question_id, assigned_at) VALUES ($1, $2, NOW()) ON CONFLICT (user_id) DO UPDATE SET question_id = EXCLUDED.question_id, assigned_at = EXCLUDED.assigned_at',
            [userId, newQ.id]
        );

        console.log(`[quesService] assigned new current_question ${newQ.id} for user ${userId}`);

        // Update user state for the newly assigned question (counts as seen)
        await updateUserQuestionState(userId, newQ.id);
    }
};

async function selectWeightedRandomExcluding(userId, excludeQuestionId) {
    const { rows } = await pool.query(`
        SELECT q.id, q.title, q.topic, q.source_url, q.difficulty, q.source,
               COALESCE(uqs.times_seen, 0) as times_seen,
               uqs.last_seen_at,
               uqs.last_status
        FROM questions q
        LEFT JOIN user_question_state uqs ON q.id = uqs.question_id AND uqs.user_id = $1
        WHERE q.id <> $2
    `, [userId, excludeQuestionId]);

    if (rows.length === 0) return null;

    const questionsWithWeights = rows.map(row => ({
        ...row,
        weight: calculateWeight(row.times_seen, row.last_seen_at, row.last_status)
    }));

    return weightedRandomSelection(questionsWithWeights);
}

// Exported for testing or external usage if needed
module.exports.selectWeightedRandomExcluding = selectWeightedRandomExcluding;


module.exports.getAllTopics = async () => {
    const cachedTopics = await getJson(CACHE_KEYS.topics);
    if (cachedTopics) return cachedTopics;

    const q = `
        SELECT DISTINCT topic
        FROM questions
        WHERE topic IS NOT NULL AND TRIM(topic) <> ''
        ORDER BY topic
    `;

    const { rows } = await pool.query(q);

    if (rows.length === 0) return null;

    await setJson(CACHE_KEYS.topics, rows, config.redisCacheTtlSeconds);

    return rows;
}

module.exports.getQuestionTopicWise = async (topic) => {
    const cacheKey = CACHE_KEYS.topicQuestions(topic);
    const cachedQuestions = await getJson(cacheKey);
    if (cachedQuestions) return cachedQuestions;

    const q = `
        SELECT id, title, topic, source_url, difficulty, source
        FROM questions
        WHERE topic = $1
        ORDER BY 
            CASE LOWER(difficulty)
                WHEN 'easy' THEN 1
                WHEN 'medium' THEN 2
                WHEN 'hard' THEN 3
                ELSE 4
            END,
            title
    `;
    const { rows } = await pool.query(q, [topic]);

    if (rows.length === 0) return null;

    await setJson(cacheKey, rows, config.redisCacheTtlSeconds);

    return rows;
}


module.exports.postQuestionsinDb = async (title, topic,difficulty, source, source_url) => {
    const q = `INSERT INTO questions (title, topic,difficulty, source, source_url)
                VALUES ($1, $2,$3, $4, $5);
    `

    const {rows} = await pool.query(q, [title, topic,difficulty, source, source_url]);
    return rows[0];
}