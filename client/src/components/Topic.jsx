import React from "react";

const Topic = ({ topic, isOpen = false, onToggle = () => {}, questions = [] }) => {
    return (
        <div className="topic">
            <button className="topic-button" onClick={() => onToggle(topic)}>
                <span className="topic-name">{topic}</span>
                <span className="topic-chevron">{isOpen ? "▲" : "▼"}</span>
            </button>

            {isOpen && (
                <div className="topic-questions">
                    {questions.length === 0 ? (
                        <div className="topic-empty">No questions in this topic</div>
                    ) : (
                        <ul>
                            {questions.map((q) => (
                                <li key={q.id} className="topic-question-item">
                                    <div className="question-left">
                                        <a
                                            className="question-title"
                                            href={q.source_url || `/questions/${q.id}`}
                                            target={q.source_url ? "_blank" : undefined}
                                            rel={q.source_url ? "noopener noreferrer" : undefined}
                                        >
                                            {q.title}
                                        </a>
                                    </div>

                                    <div className="question-meta">
                                        <span className={`meta-pill difficulty-${(q.difficulty||"").toLowerCase()}`}>{q.difficulty}</span>
                                        <a
                                            className="meta-source"
                                            href={q.source_url || undefined}
                                            target={q.source_url ? "_blank" : undefined}
                                            rel={q.source_url ? "noopener noreferrer" : undefined}
                                        >
                                            {q.source}
                                        </a>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
};

export default Topic;