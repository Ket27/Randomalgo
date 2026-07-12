const { getCurrentQues, updateQuestionStatus, getAllTopics, getQuestionTopicWise, postQuestionsinDb } = require("../services/quesService");

module.exports.getCurrentQuestion = async (req, res) => {
    try {
        const userId = req.user.id;

        const question = await getCurrentQues(userId);

        if (!question) {
            return res.status(404).json({ error: "No questions available in the database" });
        }

        return res.json({
            message: "Current question retrieved",
            data: question
        });
    } catch (error) {
        return res.status(500).json({ error: "Failed to retrieve current question" });
    }
};

module.exports.updateQuestionStatus = async (req, res) => {
    try {
        const userId = req.user.id;
        const { questionId, status } = req.body;

        if (!questionId || !status) {
            return res.status(400).json({ error: "questionId and status are required" });
        }

        if (!['done', 'skipped'].includes(status)) {
            return res.status(400).json({ error: "Status must be 'done' or 'skipped'" });
        }

        await updateQuestionStatus(userId, questionId, status);
        return res.json({ message: "Question status updated successfully" });
    } catch (error) {
        return res.status(500).json({ error: "Failed to update question status" });
    }
};


module.exports.getTopics = async (req, res) => {
    try {
        const topics = await getAllTopics();

        if (!topics) {
            return res.status(404).json({
                message: "No topics present in directory"
            });
        }

        return res.json({
            message: "Topics retrieved",
            data: topics
        });
    } catch (error) {
        return res.status(500).json({ error: "Failed to retrieve topics" });
    }
};

module.exports.getQuestions = async (req, res) => {
    try {
        const topicName = req.query.topic;

        if (!topicName || typeof topicName !== "string" || topicName.trim() === "") {
            return res.status(400).json({ error: "topic query parameter is required" });
        }

        const questions = await getQuestionTopicWise(topicName.trim());

        if (!questions) {
            return res.status(404).json({
                message: "No questions present under this topic"
            });
        }

        return res.json({
            message: "Questions retrieved",
            data: questions
        });
    } catch (error) {
        return res.status(500).json({ error: "Failed to retrieve questions" });
    }
};

module.exports.postQuestions = async (req, res) => {
    try {
        const {title, topic,difficulty, source, source_url} = req.body;

        if (!topic || !title || !difficulty || !source || !source_url) {
            return res.status(400).json({ error: "error in post ques" });
        }

        const rows = await postQuestionsinDb(title, topic,difficulty, source, source_url);

        return res.json({
            message: "Questions retrieved",
            data: rows
        });
    } catch (error) {
        return res.status(500).json({ error: "Failed to post questions", error });
    }
}