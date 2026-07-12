import { useEffect, useState } from "react";
import axios from "axios";

const STATUS_OPTIONS = [
  { label: "Done", value: "done" },
  { label: "Skipped", value: "skipped" },
];

const Random = () => {
  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [lastAction, setLastAction] = useState(null);

  const fetchRandomQuestion = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await axios.get("http://localhost:8443/api/ques/current", {
        withCredentials: true,
      });

      setQuestion(response.data.data);
    } catch (err) {
      console.error("Error fetching question:", err);
      setError(err.response?.data?.error || "Failed to fetch question");
      setQuestion(null);
    } finally {
      setLoading(false);
    }
  };

  const updateQuestionStatus = async (status) => {
    if (!question?.id) {
      return;
    }

    try {
      setSaving(true);
      setLastAction(status);
      setError(null);
        console.log(question.id, status)
      await axios.post(
        "http://localhost:8443/api/ques/status",
        {
          questionId: question.id,
          status,
        },
        {
          withCredentials: true,
        }
      );

      await fetchRandomQuestion();
      setLastAction(null);
    } catch (err) {
      console.error("Error updating question status:", err);
      setError(err.response?.data?.error || "Failed to update question status");
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    fetchRandomQuestion();
  }, []);

  if (loading) {
    return (
      <div className="loading-state">
        <div className="spinner" />
        <div>Loading question...</div>
      </div>
    );
  }

  if (error) {
    return <div className="question-error">{error}</div>;
  }

  if (!question) {
    return <div className="question-error">No question available</div>;
  }

  return (
    <section className="question-card-shell">
      <article className="question-card">
        <div className="question-card__left">
          <div className="question-card__headline">
            <span className="question-card__badge">Random Question</span>
            <h2>{question.title}</h2>
          </div>

          <div className="question-card__body">
            <p className="question-card__description">
              Practice this question now and mark it as <strong>done</strong> or <strong>skipped</strong> when you finish.
            </p>

            <div className="question-card__meta-group">
              <span className="question-card__pill">{question.topic}</span>
              <span className={`question-card__pill difficulty-${(question.difficulty||"").toLowerCase()}`}>{question.difficulty}</span>
              <span className="question-card__pill">{question.source}</span>
            </div>

            {question.source_url && (
              <a
                className="question-card__link"
                href={question.source_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                View source link
              </a>
            )}
          </div>
        </div>

        <div className="question-card__right">
          <div className="question-card__summary">
            <div>
              <span className="summary-label">Topic</span>
              <p>{question.topic}</p>
            </div>
            <div>
              <span className="summary-label">Difficulty</span>
              <p className={`difficulty-text difficulty-${(question.difficulty||"").toLowerCase()}`}>{question.difficulty}</p>
            </div>
            <div>
              <span className="summary-label">Source</span>
              <p>{question.source}</p>
            </div>
          </div>

          <div className="question-card__actions">
            <p className="status-title">Mark question status</p>
            <div className="status-controls">
              {STATUS_OPTIONS.map((option) => (
                <label key={option.value} className="checkbox-button">
                  <input
                    type="checkbox"
                    readOnly
                    checked={saving && lastAction === option.value}
                    disabled={saving}
                    onClick={() => updateQuestionStatus(option.value)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          {saving && <div className="question-card__toast">Sending status update…</div>}
          {error && <div className="question-card__error">{error}</div>}
        </div>
      </article>
    </section>
  );
};

export default Random;