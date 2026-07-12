const express = require("express");
const { requireAuth } = require("../middleware/requireAuth");
const { getCurrentQuestion, updateQuestionStatus, getTopics, getQuestions, postQuestions } = require("../controllers/quesController");
const quesRouter = express.Router();

quesRouter
    .route("/current")
    .get(requireAuth, getCurrentQuestion);

quesRouter
    .route("/status")
    .post(requireAuth, updateQuestionStatus);

quesRouter
    .route("/getTopics")
    .get(getTopics)

quesRouter  
    .route("/getQuestions")
    .get(getQuestions)

quesRouter
    .route("/postQuestions")
    .post(postQuestions)

module.exports = quesRouter;